package test

import (
	"context"
	"os"
	"strings"
	"testing"

	sor "github.com/DorsazWilliam/sor-framework-poc"
)

// caseHelpers are defined for every cases.sql: eq raises the failure of the case it names; exec runs a statement
// built from values, what a parameter of EXECUTE cannot hold (a subquery).
const caseHelpers = `
create function pg_temp.eq(label text, got anycompatible, want anycompatible) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception '%: got %, want %', label, got, want; end if;
end $$;
create function pg_temp.exec(statement text) returns void language plpgsql as $$ begin execute statement; end $$;
`

// TestCases runs the cases.sql of every module of the build on a fresh database with the schema of the build and
// an empty domain: in one transaction, rolled back, with the queries of the manifest prepared under their lowercase
// names and caseHelpers defined. A case fails by raising an exception.
func TestCases(t *testing.T) {
	pool, s := buildDB(t, "cases")
	for _, m := range sor.Modules {
		t.Run(m.Name, func(t *testing.T) {
			cases, err := os.ReadFile("../modules/" + m.Name + "/cases.sql")
			if err != nil {
				t.Fatal(err)
			}
			ctx := context.Background()
			c, err := pool.Acquire(ctx)
			if err != nil {
				t.Fatal(err)
			}
			defer c.Release()
			conn := c.Conn().PgConn()
			defer func() { conn.Exec(ctx, "rollback; deallocate all").ReadAll() }()
			var prepare strings.Builder
			for _, q := range s.Queries {
				prepare.WriteString("prepare " + strings.ToLower(q.Name) + " as " + q.Text + ";\n")
			}
			if _, err := conn.Exec(ctx, prepare.String()+"begin;\n"+caseHelpers).ReadAll(); err != nil {
				t.Fatal(err)
			}
			if _, err := conn.Exec(ctx, string(cases)).ReadAll(); err != nil {
				t.Fatalf("modules/%s/cases.sql: %v", m.Name, err)
			}
		})
	}
}
