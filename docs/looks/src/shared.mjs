// Shared fictional data, icons and chart helpers for the look takes.
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const FONT_DIR = pathToFileURL(path.resolve('node_modules/@fontsource/inter/files')).href;
export const fontFace = [300, 400, 500, 600, 700, 800].map(w =>
  `@font-face{font-family:'Inter';font-style:normal;font-weight:${w};src:url('${FONT_DIR}/inter-latin-${w}-normal.woff2') format('woff2');}
@font-face{font-family:'Inter';font-style:normal;font-weight:${w};src:url('${FONT_DIR}/inter-latin-ext-${w}-normal.woff2') format('woff2');unicode-range:U+0100-024F,U+2000-206F,U+20AC;}`).join('\n');

export const baseCss = `${fontFace}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1440px;height:900px;overflow:hidden}
body{font-family:'Inter',sans-serif;-webkit-font-smoothing:antialiased;font-feature-settings:'cv11','ss01'}
.num{font-variant-numeric:tabular-nums}
svg{display:block}
`;

export const me = 'Nicolas Lambert';
export const range = { from: '01.11.2026', to: '30.11.2026' };

// ---------- activities ----------
const R = [
  ['Anne Muller', '25.11.2026', '16:00', '2:15', 'Révision – Infrastructure / Développement', 'Revue de code', 'Contrôle qualité', 'Prestation'],
  ['Anne Muller', '25.11.2026', '11:30', '3:45', 'Accompagnement – Comptes / Migration', 'Veille technique', 'Travail selon planning', 'Prestation'],
  ['Anne Muller', '25.11.2026', '08:15', '3:00', 'Mandat annuel – Annexe / Tests', 'Réunion client', 'Suivi des tickets', 'Prestation'],
  ['Martin Weber', '25.11.2026', '12:30', '2:45', 'Avant-projet – Infrastructure / Tests', 'Paramétrage', 'Corrections', 'Prestation'],
  ['Martin Weber', '25.11.2026', '08:30', '4:00', 'Étude de faisabilité – Siège / Gestion', 'Astreinte', 'Rapport', 'Prestation'],
  ['Claire Vogel', '25.11.2026', '15:15', '2:45', 'Mise en service – Comptes / Migration', 'Gestion de projet', 'Préparation', 'Prestation'],
  ['Claire Vogel', '25.11.2026', '10:30', '4:00', 'Avant-projet – Toiture / Migration', 'Tests', 'Contrôle qualité', 'Prestation'],
  ['Hugo Muller', '25.11.2026', '13:00', '2:30', "Projet d'exécution – Pont / Développement", 'Revue de code', 'Corrections', 'Prestation'],
  ['Hugo Muller', '25.11.2026', '10:30', '1:45', 'Mandat annuel – Réseau / Exploitation', 'Rédaction', 'Séance avec le client', 'Prestation'],
  ['Sarah Rochat', '25.11.2026', '14:15', '3:00', 'Direction des travaux – Siège / Études', 'Revue de code', 'Analyse des besoins', 'Prestation'],
  ['Sarah Rochat', '25.11.2026', '08:30', '5:45', 'Mise en service – Comptes / Tests', 'Documentation', 'Contrôle qualité', 'Prestation'],
  ['Pierre Perret', '25.11.2026', '14:30', '2:00', 'Avant-projet – Infrastructure / Exploitation', 'Conception', 'Échanges par courriel', 'Prestation'],
  ['Pierre Perret', '24.11.2026', '10:00', '3:15', 'Avant-projet – Infrastructure / Exploitation', 'Conception', 'Travail selon planning', 'Prestation'],
  ['Carla Rossi', '24.11.2026', '20:00', '3:30', 'Audit – Système qualité / Support', 'Documentation', 'Intervention hors horaire', 'Prestation'],
  ['Carla Rossi', '24.11.2026', '14:45', '3:45', 'Expertise – Entrepôt / Gestion de projet', 'Support', 'Travail selon planning', 'Prestation'],
  ['Sophie Bianchi', '24.11.2026', '08:00', '8:24', 'Interne / Absences', 'Maladie', '', 'Absence'],
  ['Yves Meyer', '24.11.2026', '13:15', '2:45', 'Étude de faisabilité – Comptes / Tests', 'Revue de code', 'Rapport', 'Prestation'],
  ['Yves Meyer', '24.11.2026', '10:15', '2:00', 'Mise en service – Entrepôt / Migration', 'Conception', 'Analyse des besoins', 'Prestation'],
  ['Elena Gerber', '24.11.2026', '08:00', '8:24', 'Interne / Vacances', 'Vacances', '', 'Vacances'],
  ['Luc Frey', '24.11.2026', '14:15', '3:45', 'Mandat annuel – Pont / Migration', 'Veille technique', 'Suivi des tickets', 'Prestation'],
];
export const rows = R.map(([user, date, start, dur, folder, task, desc, kind], i) => ({ i, user, date, start, dur, folder, task, desc, kind }));
export const selected = 2; // index of selected row
export const sel = rows[selected];
const mins = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const totalMin = rows.reduce((a, r) => a + mins(r.dur), 0);
export const total = `${Math.floor(totalMin / 60)}:${String(totalMin % 60).padStart(2, '0')}`;
export const commands = ['Créer', 'Modifier', 'Supprimer', 'Valider'];
export const columns = ['Utilisateur', 'Date', 'Début', 'Durée', 'Dossier', 'Tâche', 'Description'];
export const detailTabs = ['Détails', 'Frais', "Classes d'heures", 'Historique'];
export const dayLabel = { '25.11.2026': 'Mercredi 25 novembre', '24.11.2026': 'Mardi 24 novembre' };
export const initials = n => n.split(' ').map(s => s[0]).join('');
export const durMin = r => mins(r.dur);

export const nav = [
  { group: 'Temps', icon: 'clock', items: [['Saisie', 'edit'], ['Validation', 'check'], ['Activités', 'list'], ['Soldes', 'scale'], ['Périodes verrouillées', 'lock']] },
  { group: 'Analyse', icon: 'chart', items: [['Rentabilité', 'trend'], ['Tableau de bord', 'grid']] },
  { group: 'Facturation', icon: 'doc', items: [['Facturation', 'doc']] },
  { group: 'Système', icon: 'gear', items: [['Comptabilité', 'sync']] },
  { group: 'Données de base', icon: 'db', items: [] },
];

// ---------- dashboard ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const tiles = [
  { label: 'À valider', value: '486', sub: 'activités', icon: 'check' },
  { label: 'Factures en cours', value: '1', sub: "Total 1'827.50", icon: 'doc' },
  { label: 'Exports en échec', value: '0', sub: 'Dernier export 25.11.2026', icon: 'sync' },
];
// 48 weeks, Dec 2025 .. Nov 2026
export const weeks = Array.from({ length: 48 }, (_, i) => {
  const hol = [3, 4, 30, 31, 32].includes(i) ? 0.25 : 1;
  const done = Math.round((34 + rnd() * 12) * hol * 4) / 4;
  return { done: i === 47 ? 22 : done, due: hol < 1 ? 16.8 : 33.6 };
});
export const weekLabels = ['29.12', '26.01', '23.02', '23.03', '20.04', '18.05', '15.06', '13.07', '10.08', '07.09', '05.10', '02.11'];
export const kinds = [
  { name: 'Prestation', pct: 91 },
  { name: 'Vacances', pct: 7 },
  { name: 'Absence', pct: 2 },
];
export const kindsTotal = "1'568:50";
seed = 11;
export const heat = Array.from({ length: 52 }, (_, w) => Array.from({ length: 7 }, (_, d) => {
  if (d >= 5) return rnd() < 0.06 ? 1 : 0;
  if (w < 4) return 0;
  if ([30, 31, 32].includes(w)) return rnd() < 0.3 ? 2 : 0;
  const r = rnd();
  return r < 0.05 ? 0 : r < 0.2 ? 2 : r < 0.6 ? 3 : r < 0.9 ? 4 : 5;
}));
export const months = [['déc.', 0], ['janv.', 4], ['févr.', 9], ['mars', 13], ['avr.', 17], ['mai', 22], ['juin', 26], ['juil.', 30], ['août', 35], ['sept.', 39], ['oct.', 43], ['nov.', 48]];
export const notInvoiced = [
  ['Atelier Morel SA', 'Révision', 48250],
  ['Bureau Lenoir Sàrl', 'Mandat annuel', 39800],
  ['Coopérative Les Vergers', 'Audit', 36400],
  ['Studio Arche SA', 'Avant-projet', 34900],
  ['Fondation Belair', 'Expertise', 31200],
  ['Cabinet Rive SA', 'Mise en service', 27650],
  ['Groupe Halden', 'Direction des travaux', 24100],
  ['Ateliers du Lac', 'Accompagnement', 18750],
];
export const chf = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "'");

// ---------- icons (own line drawings, 24 grid) ----------
const P = {
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
  list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="5" cy="7" r=".9"/><circle cx="5" cy="12" r=".9"/><circle cx="5" cy="17" r=".9"/>',
  scale: '<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-2.5 6a3 3 0 005 0zM19 8l-2.5 6a3 3 0 005 0z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  trend: '<path d="M4 18l5-5 4 3 7-8"/><path d="M15 8h5v5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  doc: '<path d="M7 3.5h7l4 4V20a.5.5 0 01-.5.5h-10.5A.5.5 0 016.5 20V4z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  sync: '<path d="M19 12a7 7 0 01-12 5M5 12a7 7 0 0112-5"/><path d="M17 3.5V7h-3.5M7 20.5V17h3.5"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="M5 19h3.5L18.5 9 15 5.5 5 15.5z"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>',
  bolt: '<path d="M13 3L6 13.5h5.5L10.5 21 18 10.5h-5.5z"/>',
  seal: '<path d="M12 3l2.2 1.6 2.7-.1.8 2.6 2.2 1.6-.9 2.6.9 2.6-2.2 1.6-.8 2.6-2.7-.1L12 21l-2.2-1.6-2.7.1-.8-2.6-2.2-1.6.9-2.6-.9-2.6 2.2-1.6.8-2.6 2.7.1z"/><path d="M9 12l2 2 4-4"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  down: '<path d="M7 10l5 5 5-5"/>',
  right: '<path d="M10 7l5 5-5 5"/>',
  left: '<path d="M14 7l-5 5 5 5"/>',
  updown: '<path d="M8.5 9.5L12 6l3.5 3.5M8.5 14.5L12 18l3.5-3.5"/>',
  person: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0114 0"/>',
  sidebar: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M9.5 5v14"/>',
  inspector: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M14.5 5v14"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  more: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 11v8.5h12V11"/>',
  folder: '<path d="M3.5 7.5V18a1.5 1.5 0 001.5 1.5h14a1.5 1.5 0 001.5-1.5V9a1.5 1.5 0 00-1.5-1.5h-7l-2-2.5H5A1.5 1.5 0 003.5 6.5z"/>',
  tag: '<path d="M4 12V5h7l9 9-7 7z"/><circle cx="8" cy="8.5" r="1.2"/>',
  text: '<path d="M5 7h14M5 12h14M5 17h9"/>',
  hour: '<path d="M7 3.5h10M7 20.5h10M8 3.5c0 4 8 5 8 8.5s-8 4.5-8 8.5M16 3.5c0 4-8 5-8 8.5s8 4.5 8 8.5"/>',
  undo: '<path d="M9 8L5 12l4 4"/><path d="M5 12h9a5 5 0 010 10h-2"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
  star: '<path d="M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.8z"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  euro: '<path d="M16.5 7a6 6 0 100 10M5 10.5h8M5 13.5h8"/>',
};
export function icon(name, size = 16, color = 'currentColor', sw = 1.6, extra = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}>${P[name]}</svg>`;
}
export function iconFill(name, size = 16, color = 'currentColor') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="${color}" stroke-width="1.2" stroke-linejoin="round">${P[name]}</svg>`;
}

// ---------- charts ----------
// Weekly bars: done bars + due as bars or target line.
export function weeklyBars(o) {
  const { w, h, done, due, grid = '#e5e5e5', label = '#888', font = 11, radius = 1.5, mode = 'pair', pad = { l: 34, r: 6, t: 8, b: 20 }, gradient = null, max = 50, gridDash = '', yTicks = [0, 10, 20, 30, 40, 50], lineW = 1.5, highlightLast = null } = o;
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b, n = weeks.length, step = iw / n;
  const y = v => pad.t + ih - (v / max) * ih;
  let s = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="font-family:Inter;font-size:${font}px">`;
  if (gradient) s += `<defs><linearGradient id="wbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gradient[0]}"/><stop offset="1" stop-color="${gradient[1]}"/></linearGradient></defs>`;
  for (const t of yTicks) s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}" stroke-width="1" ${gridDash ? `stroke-dasharray="${gridDash}"` : ''}/><text x="${pad.l - 6}" y="${y(t) + 3.5}" text-anchor="end" fill="${label}">${t}</text>`;
  weeks.forEach((wk, i) => {
    const x0 = pad.l + i * step;
    const fillDone = gradient ? 'url(#wbg)' : (highlightLast && i === n - 1 ? highlightLast : done);
    if (mode === 'pair') {
      const bw = step * 0.36;
      s += `<rect x="${x0 + step * 0.12}" y="${y(wk.done)}" width="${bw}" height="${y(0) - y(wk.done)}" rx="${radius}" fill="${fillDone}"/>`;
      s += `<rect x="${x0 + step * 0.12 + bw + 1}" y="${y(wk.due)}" width="${bw}" height="${y(0) - y(wk.due)}" rx="${radius}" fill="${due}"/>`;
    } else {
      const bw = step * (mode === 'thin' ? 0.5 : 0.66);
      s += `<rect x="${x0 + (step - bw) / 2}" y="${y(wk.done)}" width="${bw}" height="${y(0) - y(wk.done)}" rx="${radius}" fill="${fillDone}"/>`;
    }
  });
  if (mode !== 'pair') {
    let d = '';
    weeks.forEach((wk, i) => { const x0 = pad.l + i * step; d += `${i ? 'L' : 'M'}${x0} ${y(wk.due)}H${x0 + step}`; });
    s += `<path d="${d}" fill="none" stroke="${due}" stroke-width="${lineW}" stroke-linejoin="round"/>`;
  }
  weekLabels.forEach((l, k) => { s += `<text x="${pad.l + (k * 4 + 0.5) * step}" y="${h - 5}" text-anchor="middle" fill="${label}">${l}</text>`; });
  return s + '</svg>';
}

export function donut(o) {
  const { size, thick, colors, track = 'none', gapDeg = 0, round = false, center = '', centerSub = '', centerColor = '#111', subColor = '#888', centerSize = 20, centerWeight = 600 } = o;
  const r = (size - thick) / 2, c = size / 2, C = 2 * Math.PI * r;
  let s = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="font-family:Inter">`;
  if (track !== 'none') s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${track}" stroke-width="${thick}"/>`;
  let acc = 0;
  kinds.forEach((k, i) => {
    const gap = (gapDeg / 360) * C;
    const len = Math.max((k.pct / 100) * C - gap, 0.5);
    s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="${thick}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-acc + C / 4}" ${round ? 'stroke-linecap="round"' : ''} transform="scale(1,-1) translate(0,-${size})"/>`;
    acc += (k.pct / 100) * C;
  });
  if (center) s += `<text x="${c}" y="${c + (centerSub ? 2 : centerSize * 0.35)}" text-anchor="middle" fill="${centerColor}" font-size="${centerSize}" font-weight="${centerWeight}" style="font-variant-numeric:tabular-nums">${center}</text>`;
  if (centerSub) s += `<text x="${c}" y="${c + 20}" text-anchor="middle" fill="${subColor}" font-size="11.5">${centerSub}</text>`;
  return s + '</svg>';
}

export function heatmap(o) {
  const { cell = 12, gap = 3, radius = 2, scale, label = '#888', font = 10.5, weeksN = 52, left = 30, top = 16, dayLabels = ['lun.', '', 'mer.', '', 'ven.', '', ''] } = o;
  const w = left + weeksN * (cell + gap), h = top + 7 * (cell + gap);
  let s = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="font-family:Inter;font-size:${font}px">`;
  months.forEach(([m, wk]) => { if (wk < weeksN) s += `<text x="${left + wk * (cell + gap)}" y="${font}" fill="${label}">${m}</text>`; });
  dayLabels.forEach((d, i) => { if (d) s += `<text x="0" y="${top + i * (cell + gap) + cell - 2}" fill="${label}">${d}</text>`; });
  heat.slice(52 - weeksN).forEach((col, wi) => col.forEach((v, di) => {
    s += `<rect x="${left + wi * (cell + gap)}" y="${top + di * (cell + gap)}" width="${cell}" height="${cell}" rx="${radius}" fill="${scale[v]}"/>`;
  }));
  return s + '</svg>';
}

export function hbars(o) {
  const { w, rowH = 26, barH = 10, radius = 2, color, track = null, label = '#555', sub = '#999', value = '#333', labelW = 200, font = 12, twoLine = false, valueInside = false, colors = null, max = 50000 } = o;
  const h = notInvoiced.length * rowH;
  const bw = w - labelW - (track ? 62 : 70);
  let s = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="font-family:Inter;font-size:${font}px">`;
  notInvoiced.forEach(([c, p, v], i) => {
    const y0 = i * rowH, cy = y0 + rowH / 2;
    if (twoLine) {
      s += `<text x="0" y="${cy - 2}" fill="${label}" font-weight="500">${c}</text><text x="0" y="${cy + font + 1}" fill="${sub}" font-size="${font - 1.5}">${p}</text>`;
    } else s += `<text x="${labelW - 12}" y="${cy + 4}" text-anchor="end" fill="${label}">${c} <tspan fill="${sub}">· ${p}</tspan></text>`;
    if (track) s += `<rect x="${labelW}" y="${cy - barH / 2}" width="${bw}" height="${barH}" rx="${radius}" fill="${track}"/>`;
    s += `<rect x="${labelW}" y="${cy - barH / 2}" width="${(v / max) * bw}" height="${barH}" rx="${radius}" fill="${colors ? colors[i % colors.length] : color}"/>`;
    s += track ? `<text x="${w}" y="${cy + 4}" text-anchor="end" fill="${value}" style="font-variant-numeric:tabular-nums" font-weight="500">${chf(v)}</text>`
      : `<text x="${labelW + (v / max) * bw + 8}" y="${cy + 4}" fill="${value}" style="font-variant-numeric:tabular-nums" font-weight="500">${chf(v)}</text>`;
  });
  return s + '</svg>';
}

export const page = (css, body) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${baseCss}${css}</style></head><body>${body}</body></html>`;
