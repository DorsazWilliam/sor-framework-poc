import { SvelteMap } from "svelte/reactivity";
import type { Commands, Row } from "../api/contract";
import type { Item } from "../ds/types";
import { ApiError } from "../api/client";
import { load } from "../app/cache.svelte";
import { all, lookup } from "../app/lookups.svelte";
import { command, session } from "../app/session.svelte";
import { call, report } from "../screen/commands";
import { isoDate } from "../ds/format";
import { addDays, monthGrid, mondayOf, weekday } from "../ds/calendar/calendar";
import { t } from "../labels/i18n.svelte";

// Activity fields edited in a block, as named in activity.create / activity.update; the date moves with the block.
export const FIELDS = ["date", "start_tod", "duration_min", "folder_id", "task_id", "billed_min", "description"] as const;
type Field = (typeof FIELDS)[number];
export type Draft = {
  date: string;
  start_tod: number | null;
  duration_min: number | null;
  folder_id: number | null;
  task_id: number | null;
  billed_min: number | null;
  description: string | null;
};
type Patch = Omit<Commands["activity.update"]["input"], "ids">;

const blank = (date: string): Draft => ({ date, start_tod: null, duration_min: null, folder_id: null, task_id: null, billed_min: null, description: null });
const fromRow = (r: Row) => Object.fromEntries(FIELDS.map((f) => [f, r[f] ?? null])) as Draft;
const same = (a: unknown, b: unknown) => (a ?? "") === (b ?? "");

// The folder lookup is loaded once and filtered in memory (folders open to entry), with each folder's project; the
// tasks allowed in a folder are fetched once per folder. A task's billing comes from those rows and the timesheet's.
let folders = $state.raw<Item[]>([]);
let loadingPicks: Promise<void> | null = null;
const projectOf = new SvelteMap<number, number>();
const projectNames = new SvelteMap<number, string>();
const allowed = new SvelteMap<number, Item[]>();
const billings = new SvelteMap<number, unknown>();
const asking = new Set<number>();

export function loadPicks() {
  return (loadingPicks ??= Promise.all([all("folder"), all("project")]).then(([f, p]) => {
    for (const r of f) projectOf.set(r.id as number, r.project_id as number);
    for (const r of p) projectNames.set(r.id as number, String(r.name));
    folders = f.filter((r) => r.entry_open !== false).map((r) => ({ value: String(r.id), label: String(r.label) }));
  }));
}
// A project's own name (its lookup label is "client / project").
export const projectName = (id: number) => projectNames.get(id);
export const folderItems = () => folders;
export const folderProject = (folder: number | null) => (folder == null ? undefined : projectOf.get(folder));
export const taskLabel = (id: number | null) => (id == null ? "" : (lookup("task", id) ?? ""));
export const billing = (task: number | null) => (task == null ? undefined : billings.get(task));

export function allowedTasks(folder: number | null): Item[] {
  if (folder == null) return [];
  const items = allowed.get(folder);
  if (!items && !asking.has(folder)) {
    asking.add(folder);
    queueMicrotask(() =>
      load([["folder_task_allowed", { params: { folder_id: folder }, limit: 5000 }]], ([rows]) => {
        for (const r of rows) billings.set(r.id as number, r.billing);
        allowed.set(folder, rows.map((r) => ({ value: String(r.id), label: String(r.name) })));
      }).finally(() => asking.delete(folder)),
    );
  }
  return items ?? [];
}
export const forgetAllowed = () => allowed.clear();

let seq = 0;

// One activity of the person entries are made for: the server row (projection) and the user's draft over it.
export class Act {
  uid = ++seq;
  id = $state<number | null>(null);
  row = $state.raw<Row | null>(null);
  draft = $state<Draft>(blank(""));
  status = $state<"" | "saving" | "saved" | "refused">("");
  reasons = $state<string[]>([]);
  saved = $state(0);
  rev = $state(0); // remount key: reverting also resets what is being typed
  saving: Promise<boolean> = Promise.resolve(true); // the last save, settled once its row is known

  constructor(date: string, row?: Row) {
    this.draft = blank(date);
    if (row) this.load(row);
  }

  // Server values replace the fields the user has not changed since the previous row.
  load(r: Row) {
    const old = this.row;
    for (const f of FIELDS) if (!old || same(this.draft[f], old[f])) (this.draft as Record<Field, unknown>)[f] = r[f] ?? null;
    this.id = r.id as number;
    this.row = r;
  }

  get changed(): Field[] {
    const base = this.row ?? {};
    return FIELDS.filter((f) => !same(this.draft[f], base[f]) && (f !== "billed_min" || billing(this.draft.task_id) === "sometimes"));
  }

  get complete() {
    return this.draft.duration_min != null && this.draft.folder_id != null && this.draft.task_id != null;
  }

  revert() {
    this.draft = this.row ? fromRow(this.row) : blank(this.draft.date);
    this.reasons = [];
    this.rev++;
  }
}

export type View = "week" | "month";

// The calendar's state: the person entries are made for (chosen), the people shown over them, the period, the
// chosen person's activities (drafts over rows), the others' rows, and each shown person's days.
export class Cal {
  chosen = $state(session.me.self);
  shown = $state<number[]>([session.me.self]);
  listed = $state<number[]>([session.me.self]);
  view = $state<View>("week");
  day = $state(isoDate(new Date()));
  acts = $state<Act[]>([]);
  others = $state.raw<Row[]>([]);
  days = $state.raw<Map<number, Row[]>>(new Map());
  ready = $state(false);
  dates = $derived(this.view === "week" ? Array.from({ length: 7 }, (_, i) => addDays(mondayOf(this.day), i)) : monthGrid(this.day));
  #shown = "";
  #gen = 0;

  refresh() {
    const gen = ++this.#gen;
    const [from, to] = [this.dates[0], this.dates[this.dates.length - 1]];
    const people = [this.chosen, ...this.shown.filter((u) => u !== this.chosen)];
    const key = `${this.chosen}:${from}:${to}`;
    loadPicks();
    return load(
      people.flatMap((u) => [
        ["timesheet", { params: { user_id: u, date_from: from, date_to: to }, limit: 5000 }],
        ["timesheet_day", { params: { user_id: u, date_from: from, date_to: to } }],
      ]),
      (res) => {
        if (gen !== this.#gen) return;
        for (const r of res[0]) billings.set(r.task_id as number, r.billing);
        this.#merge(res[0], key !== this.#shown);
        this.others = people.slice(1).flatMap((_, i) => res[2 * (i + 1)]);
        this.days = new Map(people.map((u, i) => [u, res[2 * i + 1]]));
        this.#shown = key;
        this.ready = true;
      },
    );
  }

  // Blocks keep their drafts; new rows are added, removed rows dropped; a block not yet saved stays.
  #merge(rows: Row[], reset: boolean) {
    const ids = new Set(rows.map((r) => r.id));
    const next = reset ? this.acts.filter((a) => a.id == null && this.dates.includes(a.draft.date)) : this.acts.filter((a) => a.id == null || ids.has(a.id));
    const byId = new Map(next.map((a) => [a.id, a]));
    for (const r of rows) {
      const a = byId.get(r.id as number);
      if (a) a.load(r);
      else next.push(new Act(r.date as string, r));
    }
    this.acts = next;
  }

  dayRow(date: string, user = this.chosen) {
    return this.days.get(user)?.find((d) => d.date === date);
  }
  // No block is created in, nor moved into, a locked day or a public holiday (a holiday that leaves no time due).
  open(date: string) {
    const d = this.dayRow(date);
    return !d || (!d.locked && !(d.holiday && !d.due_min));
  }

  // The start a block takes when none is typed: the end of the previous activity of its day, else 08:00.
  startOf(a: Act) {
    if (a.draft.start_tod != null) return a.draft.start_tod;
    const before = this.acts.filter((x) => x !== a && x.draft.date === a.draft.date && x.draft.start_tod != null && x.draft.duration_min != null);
    return before.reduce((m, x) => Math.max(m, x.draft.start_tod! + x.draft.duration_min!), 0) || 480;
  }

  create(date: string, start: number | null, dur: number | null) {
    const a = new Act(date);
    a.draft.start_tod = start;
    a.draft.duration_min = dur;
    this.acts = [...this.acts, a];
    return a;
  }

  discard(a: Act) {
    if (a.id == null) this.acts = this.acts.filter((x) => x !== a);
    else a.revert();
  }

  #refuse(a: Act, e: ApiError, cmd: string) {
    a.status = "refused";
    a.reasons = e.problem.rejected?.[0]?.conditions.map((k) => t(`cond.${k}`)) ?? [];
    if (e.code !== "rejected") report(command(cmd)!, e);
  }

  // One command per save: create with every field, update with the changed fields only. A refused gesture puts the
  // block back where it was.
  save(a: Act, gesture = false): Promise<boolean> {
    if (a.status === "saving") return Promise.resolve(false);
    return (a.saving = this.#save(a, gesture));
  }

  async #save(a: Act, gesture: boolean) {
    const d = { ...a.draft, start_tod: this.startOf(a) };
    if (d.duration_min == null || d.folder_id == null || d.task_id == null) return false;
    const fields = a.id == null ? FIELDS.filter((f) => d[f] != null && (f !== "billed_min" || billing(d.task_id) === "sometimes")) : a.changed;
    if (!fields.length) return true;
    const input: Patch = Object.fromEntries(fields.map((f) => [f, f === "description" ? (d.description ?? "") : d[f]]));
    const name = a.id == null ? "activity.create" : "activity.update";
    a.draft.start_tod = d.start_tod;
    a.status = "saving";
    const res =
      a.id == null
        ? await call("activity.create", { ...input, user_id: this.chosen, date: d.date, start_tod: d.start_tod, duration_min: d.duration_min, folder_id: d.folder_id, task_id: d.task_id })
        : await call("activity.update", { ...input, ids: [a.id] });
    if (res instanceof ApiError) {
      if (gesture) a.revert();
      this.#refuse(a, res, name);
      return false;
    }
    if (a.id == null) {
      a.id = res.ids[0];
      this.acts = this.acts.filter((x) => x === a || x.id !== a.id);
    }
    a.row = { ...a.row, ...input, id: a.id };
    a.status = "saved";
    a.reasons = [];
    a.saved++;
    return true;
  }

  move(a: Act, date: string, start: number) {
    a.draft.date = date;
    a.draft.start_tod = start;
    return this.save(a, true);
  }

  resize(a: Act, dur: number) {
    a.draft.duration_min = dur;
    return this.save(a, true);
  }

  // A copy at the same time on the next day that is open and free at that time (a weekday for a weekday's), saved at once.
  duplicate(a: Act) {
    const start = this.startOf(a);
    const dur = a.draft.duration_min ?? 0;
    let date = addDays(a.draft.date, 1);
    for (let i = 0; i < 31; i++, date = addDays(date, 1)) {
      const free = !this.acts.some((x) => x.draft.date === date && x.draft.start_tod != null && x.draft.start_tod < start + dur && x.draft.start_tod + (x.draft.duration_min ?? 0) > start);
      if (free && this.open(date) && (weekday(date) < 5 || weekday(a.draft.date) >= 5)) break;
    }
    const c = this.create(date, start, dur);
    c.draft = { ...a.draft, date, start_tod: start };
    this.save(c);
    return c;
  }

  // A block removed while its create is in flight is deleted once created.
  async remove(a: Act) {
    await a.saving;
    if (a.id == null) return this.discard(a);
    const res = await call("activity.delete", { ids: [a.id] });
    if (res instanceof ApiError) return this.#refuse(a, res, "activity.delete");
    this.acts = this.acts.filter((x) => x !== a);
  }

  async validate(ids: number[]) {
    if (!ids.length) return;
    const res = await call("activity.validate", { ids });
    if (res instanceof ApiError) report(command("activity.validate")!, res);
  }
}
