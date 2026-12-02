import type { Col, Table } from "../api/contract";

// The columns form `reading` (SPEC §20 Looks): a list's columns in reading order, from registry facts only. The
// person first (a reference to `user`), the row's subject, the other references, the free text, then flags, dates,
// the other measures, times of day, and the main measure (the first summed one) last: its total, wider than its
// column, reaches over the empty total cell of the time before it. A column the screen's table does not have (the
// view derives it) or that no one types in (guarded: who and when validated, invoiced) is hidden by default. The
// list's free space goes to the first reference after the subject, else to the free text.
export function reading(cols: Col[], tbl: Table | undefined, main: string | undefined) {
  const own = new Map(tbl?.columns.map((c) => [c.name, c]));
  const shown = (c: Col) => !tbl || (own.has(c.name) && !own.get(c.name)!.guarded);
  const person = cols.find((c) => c.ref === "user" && shown(c));
  const rank = (c: Col) =>
    c === person ? 0
    : c.name === tbl?.subject ? 1
    : c.ref || c.enum ? 2
    : c.type === "text" ? 3
    : c.type === "bool" ? 4
    : c.type === "date" || c.type === "timestamptz" ? 5
    : c.name !== main && c.format !== "tod" ? 6
    : c.name !== main ? 7
    : 8;
  const ordered = [...cols].sort((a, b) => rank(a) - rank(b));
  const columns = ordered.filter(shown);
  return {
    columns,
    hidden: ordered.filter((c) => !shown(c)),
    fill: (columns.find((c) => rank(c) === 2) ?? columns.find((c) => rank(c) === 3))?.name,
  };
}
