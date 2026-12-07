package kernel

import (
	"context"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Schema is the concatenated schema of all modules, kernel first.
func (s *Static) Schema() string {
	var b strings.Builder
	for _, m := range s.Modules {
		b.WriteString(m.Schema)
		b.WriteString("\n")
	}
	return b.String()
}

// DomainEmpty reports whether every table declared outside the kernel is empty.
func (s *Static) DomainEmpty(ctx context.Context, pool *pgxpool.Pool) (bool, error) {
	core := newRegistry()
	Core.Register(core)
	var parts []string
	for _, t := range s.tableSeq {
		if core.Tables[t] == nil {
			parts = append(parts, "not exists (select from "+ident(t)+")")
		}
	}
	if len(parts) == 0 {
		return true, nil
	}
	var empty bool
	return empty, pool.QueryRow(ctx, "select "+strings.Join(parts, " and ")).Scan(&empty)
}

// EnsurePartitions gives event one partition per ISO week (Monday 00:00 UTC), in schema event_parts, from the current
// week −1 to +4. Partitions of another period (the months before D58) are replaced by weeks in the same transaction:
// detached, their rows moved into the weeks that cover them, dropped; an error leaves them as they were.
func EnsurePartitions(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `do $$
declare
  r record;
  w timestamp; -- weeks are counted in UTC: a day of a week is 24 hours whatever the time zone
  lo timestamp;
  hi timestamp;
begin
  create schema if not exists event_parts;
  create temp table other on commit drop as
    select p.part, p.lo at time zone 'UTC' lo, p.hi at time zone 'UTC' hi from sor_partitions('public.event') p;
  delete from other o where o.lo = date_trunc('week', o.lo) and o.hi = o.lo + interval '7 days';
  select date_trunc('week', min(o.lo)), max(o.hi) into lo, hi from other o;
  for r in select o.part from other o loop
    execute format('alter table public.event detach partition %s', r.part);
  end loop;
  w := date_trunc('week', sor_now() at time zone 'UTC');
  hi := greatest(hi, w + interval '5 weeks');
  w := least(lo, w - interval '1 week');
  while w < hi loop
    execute format('create table if not exists event_parts.%I partition of public.event for values from (%L) to (%L)',
                   'event_' || to_char(w, 'IYYY"w"IW'), w at time zone 'UTC', (w + interval '1 week') at time zone 'UTC');
    w := w + interval '1 week';
  end loop;
  for r in select o.part from other o loop
    execute format('insert into public.event overriding system value select * from %s', r.part);
    execute format('drop table %s', r.part);
  end loop;
end $$`)
	return err
}
