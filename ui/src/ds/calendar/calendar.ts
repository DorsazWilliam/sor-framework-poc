// The calendar's contract (SPEC §20 Calendrier): what a screen gives the design system's calendar, the same for every
// form of its parts, and the date arithmetic it lays out with.
import { isoDate } from "../format";

// A day shown: minutes due and done, its public holiday, whether it is locked; its activities to validate.
export type CalDay = {
  date: string;
  due: number;
  done: number;
  holiday?: string;
  locked: boolean;
  open: number; // activities to validate
  validated: number; // activities validated
  blocks: number; // activities shown
  inMonth?: boolean; // month view: the day belongs to the month shown
};

// An activity: a block at its time, of its length. `hue`: 1–6, its project's family; `person`: set when several people
// are shown, the block then takes their colour and initials. `state`: validated, to validate (open), or neither
// (settled: nothing to validate). `movable`: may be dragged and resized; `editable`: opens in the editor. `allDay`: it
// takes its whole day (a full day of absence): drawn as a bar over the day, with the same ones on the days next to it.
export type CalBlock = {
  key: string;
  date: string;
  start: number;
  dur: number;
  title: string;
  sub: string;
  hue: number;
  person?: { hue: number; initials: string };
  state: "validated" | "open" | "settled";
  status: "" | "saving" | "saved" | "refused";
  reasons: string[];
  saved: number;
  movable: boolean;
  editable: boolean;
  why: string; // why it is read only, when it is
  allDay?: boolean;
};

// All-day blocks of the same title, project and person on consecutive days of a row (a week, a month's line): one bar,
// opened by its first block.
export type CalSpan = { key: string; from: string; days: number; title: string; sub: string; hue: number; person?: CalBlock["person"]; state: CalBlock["state"] };
export function spans(blocks: CalBlock[], dates: string[]): CalSpan[] {
  const at = new Map(dates.map((d, i) => [d, i]));
  const same = (a: CalBlock, b: CalBlock) => a.title === b.title && a.sub === b.sub && a.hue === b.hue && a.person?.hue === b.person?.hue;
  const out: (CalSpan & { last: CalBlock; i: number })[] = [];
  for (const b of blocks.filter((x) => x.allDay && at.has(x.date)).sort((x, y) => x.date.localeCompare(y.date))) {
    const i = at.get(b.date)!;
    const run = out.find((s) => s.i === i - 1 && weekday(b.date) !== 0 && same(s.last, b));
    if (run) {
      run.days++;
      run.i = i;
      run.last = b;
      if (b.state === "open") run.state = "open";
    } else out.push({ key: b.key, from: b.date, days: 1, title: b.title, sub: b.sub, hue: b.hue, person: b.person, state: b.state, last: b, i });
  }
  return out.map(({ last: _, i: __, ...s }) => s);
}

// A person who can be shown: their colour (1–6), whether shown, whether the one entries are made for.
export type CalPerson = { id: number; name: string; initials: string; hue: number; shown: boolean; chosen: boolean; done: number };

// What the pane or margin sums up for the chosen person over the period: done / due, balance, hours by project,
// activities to validate and the days they are on.
export type CalSummary = {
  period: string;
  done: number;
  due: number;
  open: number;
  openDays: string;
  projects: { label: string; title: string; hue: number; min: number }[];
};

// A hue the legend explains: its short label (a project's name, a person's), the full one (client / project).
export type CalHue = { label: string; title?: string; hue: string };

export type CalLabels = {
  people: string;
  addPerson: string;
  doneDue: string;
  balance: string;
  byProject: string;
  toValidate: string;
  activities: (n: number) => string;
  validated: string;
  dayValidated: string;
  nToValidate: (n: number) => string;
  holiday: string;
  allDay: string;
  locked: string;
  noon: string;
  more: (n: number) => string;
  days: (n: number) => string;
  validateWeek: string;
};

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  return isoDate(new Date(y, m - 1, d + n));
}
export const weekday = (iso: string) => (new Date(`${iso}T12:00`).getDay() + 6) % 7; // 0 = Monday
export const mondayOf = (iso: string) => addDays(iso, -weekday(iso));
export const firstOfMonth = (iso: string) => `${iso.slice(0, 7)}-01`;
export const addMonths = (iso: string, n: number) => {
  const [y, m] = iso.split("-").map(Number);
  return isoDate(new Date(y, m - 1 + n, 1));
};
// The weeks of a month's grid: Monday before its first day to the Sunday after its last.
export function monthGrid(iso: string) {
  const first = firstOfMonth(iso);
  const start = mondayOf(first);
  const last = addDays(addMonths(first, 1), -1);
  const days: string[] = [];
  for (let d = start; d <= last || weekday(d) !== 0; d = addDays(d, 1)) days.push(d);
  return days;
}
export function isoWeek(iso: string) {
  const d = new Date(`${iso}T12:00`);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  return 1 + Math.floor((+d - +new Date(d.getFullYear(), 0, 1)) / 864e5 / 7);
}

// Overlap lanes: a cluster of overlapping blocks shares its column's width, side by side.
export function lanes<T extends { start: number; dur: number }>(list: T[]) {
  const s = [...list].sort((a, b) => a.start - b.start || b.dur - a.dur);
  const out: { b: T; col: number; n: number }[] = [];
  let cluster: T[] = [];
  let end = -1;
  const flush = () => {
    const cols: number[] = [];
    const placed = cluster.map((b) => {
      let c = cols.findIndex((e) => e <= b.start);
      if (c < 0) c = cols.push(0) - 1;
      cols[c] = b.start + b.dur;
      return { b, col: c, n: 0 };
    });
    for (const p of placed) p.n = cols.length;
    out.push(...placed);
    cluster = [];
  };
  for (const b of s) {
    if (b.start >= end && cluster.length) flush();
    cluster.push(b);
    end = Math.max(end, b.start + b.dur);
  }
  if (cluster.length) flush();
  return out;
}
