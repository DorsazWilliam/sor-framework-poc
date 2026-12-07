package kernel

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"time"

	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/jackc/pgx/v5"
	"github.com/parquet-go/parquet-go"
	"github.com/parquet-go/parquet-go/format"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
)

const (
	eventTable   = "event" // the table history reads, partitions then archive
	parquetType  = "application/vnd.apache.parquet"
	rowGroupRows = 8192      // rows of a row group: the unit history skips by its statistics
	fileBytes    = 256 << 20 // an archive file rolls to the next past this size
)

// archiveJob archives, for every declared archive, each partition wholly older than its hot interval, then deletes the
// archive rows older than its retention; file.gc collects their files.
func archiveJob(ctx context.Context, k *Kernel, _ Job) error {
	if k.store == nil {
		return nil
	}
	for _, a := range k.Archives {
		rows, err := k.Pool.Query(ctx, `select p.part::text, (p.lo at time zone 'UTC')::date::text, (p.hi at time zone 'UTC')::date::text
from sor_partitions($1::regclass) p
where p.hi <= sor_now() - coalesce(nullif(current_setting('sor.' || $1 || '_hot', true), ''), $2)::interval
order by p.lo`, a.Table, a.Hot)
		if err != nil {
			return err
		}
		parts, err := pgx.CollectRows(rows, func(r pgx.CollectableRow) (partition, error) {
			var p partition
			return p, r.Scan(&p.name, &p.from, &p.to)
		})
		if err != nil {
			return err
		}
		for _, p := range parts {
			if err := k.archivePartition(ctx, a, p); err != nil {
				return fmt.Errorf("archive %s: %w", p.name, err)
			}
		}
		if _, err := k.Pool.Exec(ctx, `delete from archive where tbl = $1
and upper(period) <= (sor_now() at time zone 'UTC')::date - coalesce(nullif(current_setting('sor.' || $1 || '_retain', true), ''), $2)::interval`,
			a.Table, a.Retain); err != nil {
			return err
		}
	}
	return nil
}

// partition is a partition of an archived table and its period, in UTC dates.
type partition struct{ name, from, to string }

// archived is a file of a partition, as its archive row says.
type archived struct {
	fileID      int64
	rows        int64
	first, last [2]any // root_table, root_id
	hash        string
	size        int64
}

// archivePartition writes p as Parquet files, verifies each, then in one transaction inserts their archive rows and
// detaches and drops p. A partition whose archive rows exist (made again after its archive) is checked against them
// and dropped.
func (k *Kernel) archivePartition(ctx context.Context, a *ArchiveDecl, p partition) error {
	period := "[" + p.from + "," + p.to + ")"
	var done, total int64
	if err := k.Pool.QueryRow(ctx, "select count(*), coalesce(sum(rows), 0) from archive where tbl = $1 and period = $2::daterange",
		a.Table, period).Scan(&done, &total); err != nil {
		return err
	}
	var files []archived
	if done == 0 {
		var err error
		if files, err = k.writeArchive(ctx, a, p); err != nil {
			return err
		}
		for _, f := range files {
			total += f.rows
		}
	}
	tx, err := k.Pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var n int64
	if _, err := tx.Exec(ctx, "lock table "+p.name+" in share mode"); err != nil {
		return err
	}
	if err := tx.QueryRow(ctx, "select count(*) from "+p.name).Scan(&n); err != nil {
		return err
	}
	if n != total {
		return fmt.Errorf("%d rows in the partition, %d archived", n, total)
	}
	for i, f := range files {
		if _, err := tx.Exec(ctx, `insert into archive (tbl, period, part, file_id, rows, first_root, last_root)
values ($1, $2::daterange, $3, $4, $5, row($6::text, $7::bigint), row($8::text, $9::bigint))`,
			a.Table, period, i+1, f.fileID, f.rows, f.first[0], f.first[1], f.last[0], f.last[1]); err != nil {
			return err
		}
	}
	for _, ddl := range []string{"alter table " + ident(a.Table) + " detach partition " + p.name, "drop table " + p.name} {
		if _, err := tx.Exec(ctx, ddl); err != nil {
			return err
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	archiveRows.Add(ctx, total, metric.WithAttributes(attribute.String("sor.name", a.Table)))
	return nil
}

// archiveCol is a column of an archived table and how Parquet carries it: i int64, f double, b boolean, t timestamp
// (µs, UTC), d date, j JSON, s string (the text form of any other type).
type archiveCol struct {
	name string
	kind byte
}

var kinds = map[string]byte{"int2": 'i', "int4": 'i', "int8": 'i', "float4": 'f', "float8": 'f', "bool": 'b',
	"timestamptz": 't', "date": 'd', "json": 'j', "jsonb": 'j'}

var casts = map[byte]string{'i': "::int8", 'f': "::float8", 'j': "::text", 's': "::text"}

func (c archiveCol) node() parquet.Node {
	return map[byte]parquet.Node{'i': parquet.Int(64), 'f': parquet.Leaf(parquet.DoubleType), 'b': parquet.Leaf(parquet.BooleanType),
		't': parquet.Timestamp(parquet.Microsecond), 'd': parquet.Date(), 'j': parquet.JSON(), 's': parquet.String()}[c.kind]
}

// kindOf is the carrier of a column of a file, read from its schema.
func kindOf(n parquet.Node) byte {
	if lt := n.Type().LogicalType(); lt != nil {
		switch lt.Value.(type) {
		case *format.TimestampType:
			return 't'
		case *format.DateType:
			return 'd'
		case *format.JsonType:
			return 'j'
		}
	}
	switch n.Type().Kind() {
	case parquet.Int64:
		return 'i'
	case parquet.Double:
		return 'f'
	case parquet.Boolean:
		return 'b'
	}
	return 's'
}

// value is x, as pgx scans the column cast for its kind, as a Parquet value.
func (c archiveCol) value(x any) parquet.Value {
	if x == nil {
		return parquet.NullValue()
	}
	switch c.kind {
	case 'i':
		return parquet.Int64Value(x.(int64))
	case 'f':
		return parquet.DoubleValue(x.(float64))
	case 'b':
		return parquet.BooleanValue(x.(bool))
	case 't':
		return parquet.Int64Value(x.(time.Time).UnixMicro())
	case 'd':
		return parquet.Int32Value(int32(x.(time.Time).Unix() / 86400))
	}
	return parquet.ByteArrayValue([]byte(x.(string)))
}

// jsonValue is the JSON value of v that jsonb_populate_recordset reads back into the column.
func jsonValue(kind byte, v parquet.Value) any {
	if v.IsNull() {
		return nil
	}
	switch kind {
	case 'i':
		return v.Int64()
	case 'f':
		return v.Double()
	case 'b':
		return v.Boolean()
	case 't':
		return time.UnixMicro(v.Int64()).UTC().Format(time.RFC3339Nano)
	case 'd':
		return time.Unix(int64(v.Int32())*86400, 0).UTC().Format(time.DateOnly)
	case 'j':
		return json.RawMessage(bytes.Clone(v.ByteArray()))
	}
	return string(v.ByteArray())
}

// writeArchive writes the rows of partition p, sorted by root then by the order of a, as Parquet files of row
// groups of rowGroupRows rows, rolling to the next file past fileBytes; each is stored as a file and its footer read
// back. The same rows give the same bytes: a file already stored is not written again.
func (k *Kernel) writeArchive(ctx context.Context, a *ArchiveDecl, p partition) ([]archived, error) {
	rows, err := k.Pool.Query(ctx, `select a.attname, t.typname from pg_attribute a join pg_type t on t.oid = a.atttypid
where a.attrelid = $1::regclass and a.attnum > 0 and not a.attisdropped order by a.attnum`, p.name)
	if err != nil {
		return nil, err
	}
	cols, err := pgx.CollectRows(rows, func(r pgx.CollectableRow) (archiveCol, error) {
		var c archiveCol
		var typ string
		err := r.Scan(&c.name, &typ)
		c.kind = kinds[typ]
		if c.kind == 0 {
			c.kind = 's'
		}
		return c, err
	})
	if err != nil {
		return nil, err
	}
	group := parquet.Group{}
	sel := ""
	for _, c := range cols {
		// every column is optional: a file reads back whatever the nullability of the table when it is read
		group[c.name] = parquet.Optional(c.node())
		sel += ", " + ident(c.name) + casts[c.kind]
	}
	schema := parquet.NewSchema(a.Table, group)
	leaf := make([]int, len(cols)) // column of the table → leaf of the schema
	for i, c := range cols {
		l, _ := schema.Lookup(c.name)
		leaf[i] = l.ColumnIndex
	}
	root := func(vals []any) [2]any { return [2]any{vals[0], vals[1]} }
	order := "root_table, root_id"
	for _, o := range a.Order {
		order += ", " + ident(o)
	}
	rows, err = k.Pool.Query(ctx, "select root_table, root_id"+sel+" from "+p.name+" order by "+order)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var files []archived
	var buf bytes.Buffer
	var w *parquet.Writer
	var cur archived
	closeFile := func() error {
		if err := w.Close(); err != nil {
			return err
		}
		name := fmt.Sprintf("%s-%s-%d.parquet", a.Table, p.from, len(files)+1)
		id, err := k.PutFile(ctx, buf.Bytes(), name, parquetType)
		if err != nil {
			return err
		}
		cur.fileID = id
		if err := k.Pool.QueryRow(ctx, "select hash, size from file where id = $1", id).Scan(&cur.hash, &cur.size); err != nil {
			return err
		}
		f, err := k.openArchive(ctx, cur.hash, cur.size)
		if err != nil {
			return err
		}
		if f.NumRows() != cur.rows {
			return fmt.Errorf("file %s: %d rows read back, %d written", name, f.NumRows(), cur.rows)
		}
		files, w = append(files, cur), nil
		return nil
	}
	row := make(parquet.Row, len(cols))
	for rows.Next() {
		vals, err := rows.Values()
		if err != nil {
			return nil, err
		}
		if w == nil {
			buf.Reset()
			w = parquet.NewWriter(&buf, schema, parquet.Compression(&parquet.Zstd), parquet.CreatedBy("sor", "1", ""))
			cur = archived{first: root(vals)}
		}
		for i, c := range cols {
			v := c.value(vals[i+2])
			def := 1
			if v.IsNull() {
				def = 0
			}
			row[leaf[i]] = v.Level(0, def, leaf[i])
		}
		if _, err := w.WriteRows([]parquet.Row{row}); err != nil {
			return nil, err
		}
		cur.rows++
		cur.last = root(vals)
		if cur.rows%rowGroupRows == 0 {
			if err := w.Flush(); err != nil {
				return nil, err
			}
			if buf.Len() >= fileBytes {
				if err := closeFile(); err != nil {
					return nil, err
				}
			}
		}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if w != nil {
		if err := closeFile(); err != nil {
			return nil, err
		}
	}
	return files, nil
}

// openArchive opens the footer of a stored Parquet file.
func (k *Kernel) openArchive(ctx context.Context, hash string, size int64) (*parquet.File, error) {
	return parquet.OpenFile(&blobAt{ctx: ctx, st: k.store, key: hash, size: size}, size, parquet.SkipPageIndex(true),
		parquet.SkipBloomFilters(true), parquet.OptimisticRead(true), parquet.ReadBufferSize(64<<10))
}

// blobAt reads a blob by ranges; a row group read is fetched whole beforehand (load).
type blobAt struct {
	ctx  context.Context
	st   *store
	key  string
	size int64
	off  int64
	buf  []byte
}

func (b *blobAt) ReadAt(p []byte, off int64) (int, error) {
	if off >= b.off && off+int64(len(p)) <= b.off+int64(len(b.buf)) {
		return copy(p, b.buf[off-b.off:]), nil
	}
	data, err := b.get(off, int64(len(p)))
	n := copy(p, data)
	if err == nil && n < len(p) {
		err = io.EOF
	}
	return n, err
}

func (b *blobAt) load(off, n int64) error {
	data, err := b.get(off, n)
	b.off, b.buf = off, data
	return err
}

func (b *blobAt) get(off, n int64) ([]byte, error) {
	n = min(n, b.size-off)
	if n <= 0 {
		return nil, io.EOF
	}
	rng := fmt.Sprintf("bytes=%d-%d", off, off+n-1)
	out, err := b.st.s3.GetObject(b.ctx, &s3.GetObjectInput{Bucket: &b.st.bucket, Key: &b.key, Range: &rng})
	if err != nil {
		return nil, err
	}
	defer out.Body.Close()
	return io.ReadAll(out.Body)
}

// archiveFile is a file of the archive that may hold rows of a root: its blob and the period of its partition.
type archiveFile struct {
	Hash   string `json:"hash"`
	Size   int64  `json:"size"`
	Period string `json:"period"`
}

// archivedRows reads from files, newest period first, the rows of one root as JSON objects; it stops after the
// period that brings the rows to need (need < 0: all). In a file it reads only the row groups whose statistics admit
// the root.
func (k *Kernel) archivedRows(ctx context.Context, files []archiveFile, rootTable string, rootID int64, need int) ([]map[string]any, error) {
	if k.store == nil {
		return nil, errors.New("archive: no storage")
	}
	out := []map[string]any{}
	for i, af := range files {
		if need >= 0 && len(out) >= need && af.Period != files[i-1].Period {
			break
		}
		ra := &blobAt{ctx: ctx, st: k.store, key: af.Hash, size: af.Size}
		f, err := parquet.OpenFile(ra, af.Size, parquet.SkipPageIndex(true), parquet.SkipBloomFilters(true),
			parquet.OptimisticRead(true), parquet.ReadBufferSize(64<<10))
		if err != nil {
			return nil, err
		}
		schema := f.Schema()
		paths := schema.Columns()
		names, kinds := make([]string, len(paths)), make([]byte, len(paths))
		for j, path := range paths {
			l, _ := schema.Lookup(path...)
			names[j], kinds[j] = path[0], kindOf(l.Node)
		}
		eq := map[int]parquet.Value{}
		for j, n := range names {
			switch n {
			case "root_table":
				eq[j] = parquet.ByteArrayValue([]byte(rootTable))
			case "root_id":
				eq[j] = parquet.Int64Value(rootID)
			}
		}
		md := f.Metadata()
		for g, rg := range f.RowGroups() {
			cc := md.RowGroups[g].Columns
			if !admits(schema, cc, eq) {
				continue
			}
			start, end := int64(-1), int64(0)
			for _, c := range cc {
				off := c.MetaData.DataPageOffset
				if d := c.MetaData.DictionaryPageOffset; d > 0 && d < off {
					off = d
				}
				if start < 0 || off < start {
					start = off
				}
				end = max(end, off+c.MetaData.TotalCompressedSize)
			}
			if err := ra.load(start, end-start); err != nil {
				return nil, err
			}
			rows := rg.Rows()
			batch := make([]parquet.Row, 256)
			for {
				n, err := rows.ReadRows(batch)
				for _, r := range batch[:n] {
					m := make(map[string]any, len(r))
					for _, v := range r {
						m[names[v.Column()]] = jsonValue(kinds[v.Column()], v)
					}
					if m["root_table"] == rootTable && m["root_id"] == rootID {
						out = append(out, m)
					}
				}
				if errors.Is(err, io.EOF) {
					break
				}
				if err != nil {
					rows.Close()
					return nil, err
				}
			}
			rows.Close()
		}
	}
	return out, nil
}

// admits says whether the statistics of a row group allow a row whose columns equal eq.
func admits(schema *parquet.Schema, cc []format.ColumnChunk, eq map[int]parquet.Value) bool {
	paths := schema.Columns()
	for j, want := range eq {
		st := cc[j].MetaData.Statistics
		if st.MinValue == nil || st.MaxValue == nil {
			continue
		}
		l, _ := schema.Lookup(paths[j]...)
		typ := l.Node.Type()
		if typ.Compare(want, typ.Kind().Value(st.MinValue)) < 0 || typ.Compare(want, typ.Kind().Value(st.MaxValue)) > 0 {
			return false
		}
	}
	return true
}
