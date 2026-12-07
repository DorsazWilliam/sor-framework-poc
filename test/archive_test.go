package test

import (
	"context"
	"testing"
	"time"

	"github.com/DorsazWilliam/sor-framework-poc/kernel"
)

// coldEvents gives event two partitions of the weeks 10 and 9 weeks ago, with three events of entry 1 in each and
// filler events of other roots (20000 of org roots, more than a row group).
const coldEvents = `
do $$
declare w timestamp := date_trunc('week', now() at time zone 'UTC') - interval '10 weeks';
begin
  for i in 0..1 loop
    execute format('create table event_parts.%I partition of public.event for values from (%L) to (%L)',
                   'event_cold' || i, (w + i * interval '1 week') at time zone 'UTC', (w + (i + 1) * interval '1 week') at time zone 'UTC');
  end loop;
  insert into event (at, call, command, principal_id, tbl, row_id, root_table, root_id, changes)
  select (w + (g / 3) * interval '1 week' + interval '1 day' + g * interval '1 hour') at time zone 'UTC', gen_random_uuid(), 'entry.update', 2,
         'entry', 1, 'entry', 1, jsonb_build_object('note', jsonb_build_array('n' || g, 'n' || (g + 1)))
  from generate_series(0, 5) g;
  insert into event (at, call, command, principal_id, tbl, row_id, root_table, root_id, changes)
  select (w + interval '8 days' + g * interval '1 second') at time zone 'UTC', gen_random_uuid(), 'org.update', 1, 'org', g, 'org', g,
         jsonb_build_object('name', jsonb_build_array('a', md5(random()::text)))
  from generate_series(1, 20000) g;
end $$`

func runJob(t *testing.T, k *kernel.Kernel, kind string) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	if err := k.RunJob(ctx, kind); err != nil {
		t.Fatal(err)
	}
}

// cold counts the events and partitions older than the 4 hot weeks.
func cold(t *testing.T, k *kernel.Kernel) (events, parts int) {
	return count(t, k, "select count(*) from event where at < now() - interval '4 weeks'"),
		count(t, k, "select count(*) from sor_partitions('event') where hi <= now() - interval '4 weeks'")
}

// TestArchive: the cold partitions become files and go; a rerun changes nothing; history reads on into the files;
// retention removes the rows, then file.gc the blobs.
func TestArchive(t *testing.T) {
	k := setup(t)
	storage(t, k)
	ctx := context.Background()
	execSQL(t, k.Pool, coldEvents)
	alice := principal(t, k, "user")
	call(t, k, alice, "entry.update", `{"ids":[1],"note":"hot1"}`)
	call(t, k, alice, "entry.update", `{"ids":[1],"note":"hot2"}`)
	start(t, k)
	runJob(t, k, "archive")

	if e, p := cold(t, k); e != 0 || p != 0 {
		t.Fatalf("cold events %d, partitions %d after archive", e, p)
	}
	if n := count(t, k, "select count(*) from archive where tbl = 'event' and part = 1"); n != 2 {
		t.Fatalf("archive rows: %d", n)
	}
	if n := count(t, k, "select sum(rows) from archive"); n != 20006 {
		t.Fatalf("archived rows: %d", n)
	}
	if n := count(t, k, `select count(*) from archive where lower(period) = (date_trunc('week', now() at time zone 'UTC') - interval '9 weeks')::date
and first_root = row('entry', 1)::root_ref and last_root = row('org', 20000)::root_ref`); n != 1 {
		t.Fatal("root range of the second week")
	}
	var hash string
	if err := k.Pool.QueryRow(ctx, "select f.hash from archive a join file f on f.id = a.file_id order by a.period limit 1").Scan(&hash); err != nil {
		t.Fatal(err)
	}
	if r, err := k.Blob(ctx, hash); err != nil {
		t.Fatal(err)
	} else {
		r.Close()
	}

	files := count(t, k, "select count(*) from file")
	runJob(t, k, "archive")
	if n := count(t, k, "select count(*) from archive"); n != 2 || count(t, k, "select count(*) from file") != files {
		t.Fatalf("rerun: %d archive rows, %d files (was %d)", n, count(t, k, "select count(*) from file"), files)
	}

	all := view(t, k, alice, "history", `{"params":{"root_table":"entry","root_id":1},"sort":[{"col":"at","dir":"desc"}]}`)
	if len(all) != 8 {
		t.Fatalf("history: %d events: %v", len(all), all)
	}
	notes := []string{"hot2", "hot1", "n6", "n5", "n4", "n3", "n2", "n1"}
	var prev time.Time
	for i, e := range all {
		at, err := time.Parse(time.RFC3339Nano, e["at"].(string))
		if err != nil {
			t.Fatal(err)
		}
		if i > 0 && !at.Before(prev) {
			t.Fatalf("history not newest first at %d: %v", i, all)
		}
		prev = at
		if got := e["changes"].(map[string]any)["note"].([]any)[1]; got != notes[i] {
			t.Fatalf("event %d: note %v, want %s", i, got, notes[i])
		}
	}
	page := view(t, k, alice, "history", `{"params":{"root_table":"entry","root_id":1},"sort":[{"col":"at","dir":"desc"}],"limit":3,"offset":1}`)
	if len(page) != 3 || page[0]["at"] != all[1]["at"] || page[2]["at"] != all[3]["at"] {
		t.Fatalf("page 2..4: %v", page)
	}
	first := view(t, k, alice, "history", `{"params":{"root_table":"entry","root_id":1},"limit":2}`)
	if len(first) != 2 || first[1]["at"] != all[1]["at"] {
		t.Fatalf("first page: %v", first)
	}
	if rows := view(t, k, alice, "history", `{"params":{"root_table":"entry","root_id":1},"filter":[{"col":"command","op":"eq","value":"entry.update"}],"sort":[{"col":"at","dir":"asc"}]}`); len(rows) != 8 || rows[0]["at"] != all[7]["at"] {
		t.Fatalf("history filtered, oldest first: %v", rows)
	}

	var db string
	k.Pool.QueryRow(ctx, "select current_database()").Scan(&db)
	execSQL(t, k.Pool, "alter database "+db+" set sor.event_retain = '5 weeks'")
	k.Pool.Reset()
	runJob(t, k, "archive")
	if n := count(t, k, "select count(*) from archive"); n != 0 {
		t.Fatalf("retention left %d archive rows", n)
	}
	execSQL(t, k.Pool, "update file set created_at = created_at - interval '2 days'")
	runJob(t, k, "file.gc")
	if n := count(t, k, "select count(*) from file where type = 'application/vnd.apache.parquet'"); n != 0 {
		t.Fatalf("file.gc left %d archive files", n)
	}
	if _, err := k.Blob(ctx, hash); err == nil {
		t.Fatal("blob of a retired archive file is still there")
	}
}

// TestArchiveReplay: a failure between the stored file and the transaction leaves the partition and the file; the next
// run completes with the same file.
func TestArchiveReplay(t *testing.T) {
	k := setup(t)
	storage(t, k)
	execSQL(t, k.Pool, coldEvents+`;
create function fail() returns trigger language plpgsql as $$ begin raise exception 'crash'; end $$;
create trigger fail before insert on archive for each row execute function fail();`)
	start(t, k)
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	if err := k.RunJob(ctx, "archive"); err == nil {
		t.Fatal("archive passed the failing transaction")
	}
	// the job stops at the first partition: its file is stored, its transaction failed
	files := count(t, k, "select count(*) from file where type = 'application/vnd.apache.parquet'")
	stored := count(t, k, "select max(id) from file")
	if e, p := cold(t, k); files != 1 || e != 20006 || p != 2 || count(t, k, "select count(*) from archive") != 0 {
		t.Fatalf("after the failure: %d files, %d cold events, %d cold partitions", files, e, p)
	}
	execSQL(t, k.Pool, "drop trigger fail on archive")
	runJob(t, k, "archive")
	if e, p := cold(t, k); e != 0 || p != 0 || count(t, k, "select count(*) from archive") != 2 {
		t.Fatalf("replay: %d cold events, %d cold partitions", e, p)
	}
	if n := count(t, k, "select count(*) from file where type = 'application/vnd.apache.parquet'"); n != 2 ||
		count(t, k, "select file_id from archive order by period limit 1") != stored {
		t.Fatalf("replay: %d files; the first partition is not archived in the file stored before the failure", n)
	}
}

// TestWeeks: monthly partitions holding rows become weekly ones, the rows kept.
func TestWeeks(t *testing.T) {
	k := setup(t)
	execSQL(t, k.Pool, `
do $$
declare r record; m timestamptz;
begin
  for r in select part from sor_partitions('event') loop
    execute format('drop table %s', r.part);
  end loop;
  for i in -1..2 loop
    m := date_trunc('month', now()) + make_interval(months => i);
    execute format('create table event_parts.%I partition of public.event for values from (%L) to (%L)',
                   'event_' || to_char(m, 'YYYYMM'), m, m + interval '1 month');
  end loop;
end $$;
insert into event (at, call, command, principal_id, tbl, row_id, root_table, root_id, changes)
select date_trunc('month', now()) - interval '1 month' + g * interval '1 hour', gen_random_uuid(), 'x', 1, 'entry', 1, 'entry', 1, '{}'
from generate_series(0, 1000) g`)
	if err := kernel.EnsurePartitions(context.Background(), k.Pool); err != nil {
		t.Fatal(err)
	}
	if n := count(t, k, `select count(*) from sor_partitions('event')
where lo at time zone 'UTC' <> date_trunc('week', lo at time zone 'UTC') or hi at time zone 'UTC' <> lo at time zone 'UTC' + interval '1 week'`); n != 0 {
		t.Fatalf("%d partitions are not weeks", n)
	}
	if n := count(t, k, "select count(*) from event"); n != 1001 {
		t.Fatalf("events after the move: %d", n)
	}
	if err := kernel.EnsurePartitions(context.Background(), k.Pool); err != nil {
		t.Fatal(err)
	}
}
