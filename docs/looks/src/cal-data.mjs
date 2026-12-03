// Calendar ("Calendrier") mockups: one person's week 52 (21.–27.12.2026), the month of December 2026,
// two more people for the overlay, and the geometry every look shares (time grid, overlap lanes, month grid).
// Invented generic names, as in the seed. Today: Thursday 24.12.2026, 15:40.
export const me = 'Nicolas Lambert';
export const person = 'Anne Muller';
export const people = [
  { name: 'Anne Muller', ini: 'AM' },
  { name: 'Martin Weber', ini: 'MW' },
  { name: 'Claire Vogel', ini: 'CV' },
  { name: 'Hugo Muller', ini: 'HM' },
  { name: 'Sarah Rochat', ini: 'SR' },
];
export const overlay = ['Anne Muller', 'Martin Weber', 'Claire Vogel'];

export const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Projects: the first part of "project – place / folder". Each look maps the index to its own hues.
export const PROJECTS = ['Avant-projet', 'Mandat annuel', 'Révision', 'Accompagnement', 'Étude de faisabilité', 'Interne'];
export const proj = folder => Math.max(0, PROJECTS.findIndex(p => folder.startsWith(p)));

const F = {
  toit: 'Avant-projet – Toiture / Migration',
  annexe: 'Mandat annuel – Annexe / Tests',
  infra: 'Révision – Infrastructure / Développement',
  comptes: 'Accompagnement – Comptes / Migration',
  siege: 'Étude de faisabilité – Siège / Gestion',
  admin: 'Interne / Administration',
  pont: 'Mandat annuel – Pont / Migration',
  reseau: 'Avant-projet – Réseau / Exploitation',
  entrepot: 'Accompagnement – Entrepôt / Support',
};
const DESC = { 'Réunion client': 'Séance avec le client', Tests: 'Suivi des tickets', 'Revue de code': 'Contrôle qualité', Conception: 'Travail selon planning', 'Veille technique': 'Analyse des besoins', Rédaction: 'Rapport', Documentation: 'Rapport', 'Séance interne': 'Point d’équipe', Support: 'Corrections', Coordination: 'Échanges par courriel', 'Gestion de projet': 'Préparation', 'Analyse des besoins': 'Analyse des besoins', Paramétrage: 'Corrections', Astreinte: 'Intervention' };

// A day as a chain of [duration, folder key, task, validated?]; 'L' inserts the lunch break (to 13:00).
function chain(user, day, start, parts, billedCut = {}) {
  let t = toMin(start); const out = [];
  parts.forEach((p, i) => {
    if (p === 'L') { t = Math.max(t, 13 * 60) + 0; return; }
    if (typeof p === 'string' && p.startsWith('@')) { t = toMin(p.slice(1)); return; }
    const [d, f, task, ok = true] = p; const dur = toMin(d);
    const folder = F[f] || f;
    const billed = folder.startsWith('Interne') ? 0 : dur - (billedCut[i] || 0);
    out.push({ user, day, start: t, dur, end: t + dur, folder, task, desc: DESC[task] || '', ok, billed, p: proj(folder) });
    t += dur;
  });
  return out;
}

// ---------- week 52 ----------
export const week = {
  no: 52, label: 'Semaine 52', span: '21.12. – 27.12.2026', month: 'Décembre 2026', range: '21 – 27 décembre 2026',
  today: 3, now: toMin('15:40'),
  days: [
    { short: 'lun.', long: 'Lundi', n: 21, date: '21.12.2026', due: 480, state: 'validated' },
    { short: 'mar.', long: 'Mardi', n: 22, date: '22.12.2026', due: 480, state: 'validated' },
    { short: 'mer.', long: 'Mercredi', n: 23, date: '23.12.2026', due: 480, state: 'mixed' },
    { short: 'jeu.', long: 'Jeudi', n: 24, date: '24.12.2026', due: 480, state: 'open' },
    { short: 'ven.', long: 'Vendredi', n: 25, date: '25.12.2026', due: 0, state: 'holiday', holiday: 'Noël' },
    { short: 'sam.', long: 'Samedi', n: 26, date: '26.12.2026', due: 0, state: 'weekend', weekend: true },
    { short: 'dim.', long: 'Dimanche', n: 27, date: '27.12.2026', due: 0, state: 'weekend', weekend: true },
  ],
};
export const acts = [
  ...chain(person, 0, '08:00', [['1:30', 'toit', 'Analyse des besoins'], ['2:00', 'annexe', 'Tests'], ['0:30', 'admin', 'Séance interne'], 'L', ['2:15', 'infra', 'Revue de code'], ['1:45', 'comptes', 'Veille technique']], { 5: 15 }),
  ...chain(person, 1, '08:15', [['3:00', 'annexe', 'Réunion client'], ['0:45', 'toit', 'Coordination'], 'L', ['1:30', 'siege', 'Rédaction'], ['2:30', 'infra', 'Revue de code']]),
  ...chain(person, 2, '07:45', [['1:15', 'comptes', 'Support'], ['2:30', 'toit', 'Conception'], ['0:45', 'admin', 'Séance interne'], '@13:15', ['1:45', 'annexe', 'Tests', false], ['1:30', 'infra', 'Documentation', false], ['0:45', 'toit', 'Gestion de projet', false]]),
  ...chain(person, 3, '08:00', [['2:00', 'annexe', 'Réunion client', false], ['1:45', 'toit', 'Conception', false], 'L', ['1:15', 'comptes', 'Veille technique', false], '@14:15', ['1:15', 'infra', 'Revue de code', false]]),
];
export const others = [
  ...chain('Martin Weber', 0, '07:30', [['2:30', 'reseau', 'Paramétrage'], ['2:00', 'siege', 'Rédaction'], 'L', ['3:30', 'reseau', 'Paramétrage']]),
  ...chain('Martin Weber', 1, '08:30', [['4:00', 'siege', 'Astreinte'], '@13:30', ['2:45', 'reseau', 'Tests'], ['1:00', 'admin', 'Séance interne']]),
  ...chain('Martin Weber', 2, '08:00', [['3:00', 'reseau', 'Conception'], ['1:00', 'admin', 'Séance interne'], 'L', ['4:00', 'siege', 'Rédaction', false]]),
  ...chain('Martin Weber', 3, '07:30', [['3:15', 'reseau', 'Paramétrage', false], 'L', ['2:30', 'siege', 'Rédaction', false]]),
  ...chain('Claire Vogel', 0, '08:30', [['3:30', 'entrepot', 'Support'], '@13:30', ['2:00', 'pont', 'Tests'], ['2:00', 'toit', 'Coordination']]),
  ...chain('Claire Vogel', 1, '09:00', [['2:45', 'pont', 'Réunion client'], 'L', ['2:30', 'entrepot', 'Support'], ['1:30', 'toit', 'Documentation']]),
  ...chain('Claire Vogel', 2, '08:15', [['2:15', 'entrepot', 'Support'], ['1:30', 'pont', 'Tests'], '@13:00', ['2:00', 'pont', 'Tests', false], ['2:15', 'toit', 'Coordination', false]]),
  ...chain('Claire Vogel', 3, '08:45', [['3:00', 'pont', 'Réunion client', false], '@13:15', ['2:00', 'entrepot', 'Support', false]]),
];
export const dayActs = (d, list = acts) => list.filter(a => a.day === d).sort((a, b) => a.start - b.start);
export const done = (d, list = acts) => dayActs(d, list).reduce((s, a) => s + a.dur, 0);
export const dayTotals = d => `${hm(done(d))} / ${hm(week.days[d].due)}`;
export const weekDone = hm([0, 1, 2, 3, 4].reduce((s, d) => s + done(d), 0));
export const weekDue = hm(week.days.reduce((s, d) => s + d.due, 0));
export const toValidate = acts.filter(a => !a.ok).length;

// Interaction states: hover, drag ghost, detail popover.
export const dragTo = toMin('16:00');
export const hover = acts.find(a => a.day === 0 && a.task === 'Veille technique');
export const moved = a => ({ ...a, start: dragTo, end: dragTo + a.dur });
export const drag = acts.find(a => a.day === 3 && a.task === 'Revue de code');
export const pop = acts.find(a => a.day === 2 && a.task === 'Tests');
export const dayName = a => `${week.days[a.day].long} ${week.days[a.day].n} décembre`;

// ---------- time grid ----------
export const H0 = 7, H1 = 19; // visible hours
export const hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i);
export const yOf = (min, ph) => (min / 60 - H0) * ph;
// Overlap lanes: a cluster of overlapping blocks shares the column width.
export function lanes(list) {
  const s = [...list].sort((a, b) => a.start - b.start || b.dur - a.dur);
  const out = []; let cluster = [], cEnd = -1;
  const flush = () => { const cols = []; cluster.forEach(a => { let c = cols.findIndex(e => e <= a.start); if (c < 0) { c = cols.length; cols.push(0); } cols[c] = a.end; out.push({ a, col: c, n: 0 }); }); out.slice(out.length - cluster.length).forEach(o => (o.n = cols.length)); cluster = []; };
  s.forEach(a => { if (a.start >= cEnd && cluster.length) flush(); cluster.push(a); cEnd = Math.max(cEnd, a.end); });
  if (cluster.length) flush();
  return out;
}

// ---------- month ----------
// December 2026: Mon 30.11 – Sun 03.01. 30.11 is in the locked period (November), 25.12 and 01.01 are holidays,
// 28.–31.12 holidays taken (Interne / Vacances), the week of today is the week above.
const POOL = [['toit', 'Conception'], ['annexe', 'Tests'], ['infra', 'Revue de code'], ['comptes', 'Veille technique'], ['annexe', 'Réunion client'], ['siege', 'Rédaction'], ['toit', 'Coordination'], ['infra', 'Documentation'], ['comptes', 'Support'], ['admin', 'Séance interne']];
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const start = D(2026, 11, 30);
export const month = { title: 'Décembre 2026', short: 'déc. 2026', weekNos: [49, 50, 51, 52, 53], cols: ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'], weeks: [] };
for (let w = 0; w < 5; w++) {
  const row = [];
  for (let k = 0; k < 7; k++) {
    const dt = new Date(start.getTime() + (w * 7 + k) * 864e5);
    const d = dt.getUTCDate(), m = dt.getUTCMonth() + 1;
    const cell = { d, m, inMonth: m === 12, weekend: k >= 5, today: m === 12 && d === 24, due: k >= 5 ? 0 : 480, items: [], state: 'validated' };
    if (m === 12 && d >= 21 && d <= 27) {
      const wd = d - 21; cell.items = dayActs(wd).map(a => ({ start: a.start, task: a.task, folder: a.folder, p: a.p, ok: a.ok }));
      cell.state = week.days[wd].state; if (week.days[wd].holiday) { cell.holiday = week.days[wd].holiday; cell.due = 0; }
    } else if (k < 5 && ((m === 12 && d < 21) || m === 11)) {
      let t = toMin(['07:45', '08:00', '08:15', '08:00', '08:30'][Math.floor(rnd() * 5)]); const n = 4 + Math.floor(rnd() * 3);
      let left = [450, 465, 480, 480, 480, 495, 510][Math.floor(rnd() * 7)];
      for (let i = 0; i < n; i++) {
        const [f, task] = POOL[Math.floor(rnd() * POOL.length)];
        const dur = i === n - 1 ? left : Math.min(left - 30 * (n - 1 - i), [45, 60, 75, 90, 105, 120][Math.floor(rnd() * 6)]);
        if (t >= 11 * 60 + 45 && t < 13 * 60) t = 13 * 60;
        cell.items.push({ start: t, task, folder: F[f], p: proj(F[f]), ok: true, dur }); t += dur; left -= dur;
      }
      const sum = cell.items.reduce((s, x) => s + x.dur, 0); cell.doneMin = Math.min(sum, 540);
      if (m === 11) cell.state = 'locked';
    } else if (m === 12 && d >= 28 && d <= 31) {
      cell.allday = 'Vacances'; cell.items = []; cell.state = 'planned'; cell.doneMin = 480;
    } else if (m === 1 && d === 1) { cell.holiday = 'Nouvel An'; cell.due = 0; }
    if (cell.doneMin === undefined) cell.doneMin = cell.items.reduce((s, x) => s + (x.dur || 0), 0) || (m === 12 && d >= 21 && d <= 24 ? done(d - 21) : 0);
    if (m === 12 && d === 21) cell.doneMin = done(0);
    if (cell.holiday) cell.due = 0;
    row.push(cell);
  }
  month.weeks.push(row);
}
// pin the doneMin of the current week to the activities above
month.weeks[3].forEach((c, k) => { if (k < 5) c.doneMin = done(k); });
export const cellTotals = c => (c.due || c.doneMin) ? `${hm(c.doneMin)} / ${hm(c.due)}` : '';

// Mini month (navigation): same grid, the selected week is the 4th row.
export const mini = { title: 'décembre 2026', cols: ['l', 'm', 'm', 'j', 'v', 's', 'd'], weeks: month.weeks.map(r => r.map(c => ({ d: c.d, out: !c.inMonth, today: c.today }))), selWeek: 3 };

// The app shell's navigation with the new screen between Saisie and Validation.
export const nav = [
  { group: 'Temps', items: ['Saisie', 'Calendrier', 'Validation', 'Activités', 'Soldes', 'Périodes verrouillées'] },
  { group: 'Analyse', items: ['Rentabilité', 'Tableau de bord'] },
  { group: 'Facturation', items: ['Facturation'] },
  { group: 'Système', items: ['Comptabilité'] },
  { group: 'Données de base', items: [] },
];
