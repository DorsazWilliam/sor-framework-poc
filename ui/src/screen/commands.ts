import type { Changed, Command, Rejected, Row } from "../api/contract";
import { api, ApiError } from "../api/client";
import { own } from "../app/live.svelte";
import { table } from "../app/session.svelte";
import { notify } from "../ds/feedback.svelte";
import { t } from "../labels/i18n.svelte";

// Enabled = action true (the meta holds the permitted commands only); otherwise the reasons, as labels. The action is the root's:
// read on the rows for a root table, on the parent row for a child table (SPEC §7).
export function evaluate(c: Command, rows: Row[], parent?: Row): { enabled: boolean; reasons: string[] } {
  if (c.ids && !rows.length) return { enabled: false, reasons: [t("ui.select_rows")] };
  const tbl = table(c.table);
  const conds = (c.when && tbl && table(tbl.root)?.actions[c.when]) || [];
  const on = tbl && tbl.root !== tbl.name ? (parent ? [parent] : []) : rows;
  const failed = conds.filter((k) => on.some((r) => r[k] === false));
  return { enabled: !failed.length, reasons: failed.length ? [t("ui.unmet", { list: failed.map((k) => t(`cond.${k}`)).join(", ") })] : [] };
}

// The command and its own refresh through the live store; an ApiError is returned, not thrown.
export async function call<K extends string>(name: K, input: Parameters<typeof api.call<K>>[1]): Promise<Changed | ApiError> {
  try {
    return await own(() => api.call(name, input));
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    return e;
  }
}

// Runs a command; a failure is reported as feedback of `region`, the part of the screen the command left from.
export async function execute(
  c: Command,
  input: Record<string, unknown>,
  onRejected?: (r: Rejected[]) => void,
  region?: number,
): Promise<Changed | ApiError> {
  const res = await call(c.name, input);
  if (res instanceof ApiError) {
    report(c, res, region);
    if (res.problem.rejected) onRejected?.(res.problem.rejected);
  }
  return res;
}

export function report(c: Command, e: ApiError, region?: number) {
  const p = e.problem;
  const name = t(`cmd.${c.name}`);
  const error = (title: string, lines?: string[]) => notify("error", title, lines, region);
  if (p.code === "rejected") {
    const conds = [...new Set(p.rejected?.flatMap((r) => r.conditions))];
    error(t("ui.rejected", { cmd: name, n: p.rejected?.length ?? 0 }), conds.map((k) => t(`cond.${k}`)));
  } else if (p.code === "constraint") error(t(`constraint.${p.constraint}`));
  else if (p.code === "forbidden") error(t("ui.forbidden"), p.permission ? [t(`permission.${p.permission}`)] : undefined);
  else if (p.code === "not_found") error(t("ui.not_found"));
  else error(p.detail ?? p.title, (p.errors as { message?: string }[] | undefined)?.map((x) => x.message ?? ""));
}
