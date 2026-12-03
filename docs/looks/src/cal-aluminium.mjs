// Calendrier — aluminium (macOS). Values from ui/src/ds/looks/aluminium.ts and fm.mjs; Tabler icons (MIT), stroke 1.5.
// Conventions of the macOS desktop calendar: Jour / Semaine / Mois / Année segmented control centred in the toolbar,
// light day columns with shaded weekends, translucent tinted blocks with a coloured left edge, today in a red circle.
import * as C from './cal-data.mjs';
import { T } from './icons.mjs';
import { fontFace } from './shared.mjs';

const FONT = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';
const RED = '#ff3b30';
const TH = {
  light: { bg: '#ffffff', side: '#f0f0f2', pane: '#f7f7f8', line: '#dcdce0', line2: '#ececee', text: '#1d1d1f', mut: '#6e6e73', mut2: '#8e8e93', ac: '#0a6cf0', ctl: '#ffffff', ctlb: 'rgba(0,0,0,.2)', hov: 'rgba(0,0,0,.06)', sidesel: 'rgba(0,0,0,.08)', wkend: '#f6f6f7', tb: '#fafafa', menu: '#fbfbfd', shadow: '0 10px 30px rgba(0,0,0,.18),0 0 0 .5px rgba(0,0,0,.18)', hues: ['#007aff', '#30b0c7', '#af52de', '#ff9500', '#34c759', '#8e8e93'], ppl: ['#007aff', '#ff9500', '#ff2d55'], ink: 'black', a: 18, ik: 62, green: '#28a745', warn: '#e8a200' },
  dark: { bg: '#1e1e1f', side: '#28282a', pane: '#242426', line: '#3a3a3d', line2: '#2f2f32', text: '#f2f2f4', mut: '#a1a1a6', mut2: '#8e8e93', ac: '#0a84ff', ctl: '#3a3a3d', ctlb: 'rgba(255,255,255,.24)', hov: 'rgba(255,255,255,.08)', sidesel: 'rgba(255,255,255,.1)', wkend: '#232325', tb: '#2a2a2c', menu: '#2c2c2e', shadow: '0 10px 30px rgba(0,0,0,.5),0 0 0 .5px rgba(255,255,255,.14)', hues: ['#0a84ff', '#40c8e0', '#bf5af2', '#ff9f0a', '#30d158', '#98989d'], ppl: ['#0a84ff', '#ff9f0a', '#ff375f'], ink: 'white', a: 30, ik: 70, green: '#30d158', warn: '#ffcc00' },
};
const NAVI = { Saisie: 'edit', Calendrier: 'calendar-week', Validation: 'square-check', Activités: 'list-details', Soldes: 'scale', 'Périodes verrouillées': 'lock', Rentabilité: 'chart-line', 'Tableau de bord': 'layout-dashboard', Facturation: 'file-invoice', Comptabilité: 'refresh' };

const css = t => `${fontFace}
:root{--bg:${t.bg};--side:${t.side};--pane:${t.pane};--line:${t.line};--line2:${t.line2};--text:${t.text};--mut:${t.mut};--mut2:${t.mut2};--ac:${t.ac};--ctl:${t.ctl};--ctlb:${t.ctlb};--hov:${t.hov};--sidesel:${t.sidesel};--wkend:${t.wkend};--tb:${t.tb};--menu:${t.menu};--shadow:${t.shadow};--red:${RED}}
body{font-family:${FONT}!important;font-feature-settings:normal!important;font-size:13px;color:var(--text);background:var(--bg)}
.app{display:flex;height:900px}
.num{font-variant-numeric:tabular-nums}
.side{width:220px;flex:none;background:var(--side);border-right:1px solid var(--line);padding:0 10px;display:flex;flex-direction:column}
.brand{display:flex;gap:9px;height:52px;align-items:center;padding:0 4px 0 8px;font-size:13px;font-weight:600}
.brand .lg{width:22px;height:22px;border-radius:6px;background:var(--text);display:grid;place-items:center;color:var(--bg)}
.sh{font-size:11px;font-weight:600;color:var(--mut2);padding:12px 8px 4px;display:flex;justify-content:space-between;align-items:center}
.si{display:flex;align-items:center;gap:8px;height:28px;padding:0 8px;border-radius:6px}
.si.on{background:var(--sidesel);font-weight:600}
.sfoot{margin-top:auto;display:flex;align-items:center;gap:9px;padding:12px 8px 14px;border-top:1px solid var(--line)}
.av{width:24px;height:24px;border-radius:50%;background:#8e8e93;color:#fff;font-size:10px;font-weight:600;display:grid;place-items:center}
.main{flex:1;min-width:0;display:flex;flex-direction:column;position:relative}
.tb{height:52px;flex:none;display:flex;align-items:center;padding:0 12px 0 16px;gap:6px;border-bottom:1px solid var(--line);background:var(--tb);position:relative}
.ttl{display:flex;flex-direction:column;line-height:1.2}
.ttl b{font-size:15px;font-weight:700}.ttl span{font-size:11px;color:var(--mut)}
.tbtn{height:28px;padding:0 8px;display:flex;align-items:center;gap:5px;border-radius:6px;white-space:nowrap}
.seg{display:inline-flex;background:var(--hov);border-radius:7px;padding:2px}
.seg span{padding:0 14px;height:22px;display:flex;align-items:center;border-radius:5px;font-size:12.5px}
.seg span.on{background:var(--ctl);box-shadow:0 1px 2px rgba(0,0,0,.2),0 0 0 .5px var(--ctlb);font-weight:600}
.search{width:200px;height:28px;border-radius:7px;background:var(--hov);display:flex;align-items:center;gap:6px;padding:0 8px;color:var(--mut);margin-left:auto}
.pb{height:22px;padding:0 10px;border-radius:5px;background:var(--ctl);box-shadow:0 0 0 .5px var(--ctlb),0 .5px 1.5px rgba(0,0,0,.12);display:inline-flex;align-items:center;gap:6px;font-size:12.5px;white-space:nowrap}
.pb.def{background:var(--ac);color:#fff;box-shadow:0 .5px 1.5px rgba(0,0,0,.25)}
.ctl{height:22px;display:inline-flex;align-items:center;gap:6px;border-radius:5px;background:var(--ctl);box-shadow:0 0 0 .5px var(--ctlb),0 .5px 1.5px rgba(0,0,0,.12);padding:0 4px 0 8px;font-size:12.5px;white-space:nowrap}
.ctl .ar{width:16px;height:16px;border-radius:4px;background:var(--ac);display:grid;place-items:center}
.body{flex:1;display:flex;min-height:0}
.pane{width:200px;flex:none;border-right:1px solid var(--line);background:var(--pane);padding:14px 12px;display:flex;flex-direction:column}
.ph{font-size:11px;font-weight:600;color:var(--mut2);padding:2px 4px 6px}
.pp{display:flex;align-items:center;gap:8px;height:24px;padding:0 4px;border-radius:5px}
.cbx{width:14px;height:14px;border-radius:4px;display:grid;place-items:center;flex:none}
.mmg{display:grid;grid-template-columns:repeat(7,24px);row-gap:2px;font-size:11px;text-align:center}
.mmg span{height:20px;display:grid;place-items:center;border-radius:50%;width:20px;margin:0 2px}
.cal{flex:1;min-width:0;display:flex;flex-direction:column;position:relative;background:var(--bg)}
.chead{height:58px;flex:none;display:flex;align-items:center;padding:0 16px 0 18px;gap:10px}
.chead h2{font-size:26px;font-weight:700;letter-spacing:-.01em}
.chead h2 span{font-weight:400}
.status{height:24px;flex:none;border-top:1px solid var(--line);background:var(--pane);display:flex;align-items:center;padding:0 14px;font-size:11px;color:var(--mut);gap:14px}
.status i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.ev{position:absolute;border-radius:5px;overflow:hidden;padding:3px 6px 2px 8px;font-size:11.5px;line-height:14.5px}
.ev .edge{position:absolute;left:0;top:0;bottom:0;width:3px}
.ev b{font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev .l{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pop{position:absolute;width:300px;background:var(--menu);border-radius:10px;box-shadow:var(--shadow);z-index:20;padding:14px 16px 12px;font-size:12.5px}
.pop .r{display:grid;grid-template-columns:96px 1fr;gap:4px 10px;margin-top:2px}
.pop .r span:nth-child(odd){color:var(--mut);text-align:right}
.tip{position:absolute;background:var(--menu);border-radius:5px;padding:3px 7px;font-size:11.5px;font-weight:600;box-shadow:0 2px 8px rgba(0,0,0,.18),0 0 0 .5px var(--ctlb);z-index:21;white-space:nowrap}
`;
const cursor = (x, y, kind = 'arrow') => kind === 'arrow'
  ? `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="18" height="24" viewBox="0 0 18 24"><path d="M1 1v18l5-4.5 3.5 7.5 3-1.4-3.4-7.3H16z" fill="#000" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  : `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="22" height="22" viewBox="0 0 24 24"><path d="M8 11V5.5a1.5 1.5 0 013 0V10V4a1.5 1.5 0 013 0v6-4.5a1.5 1.5 0 013 0V11v-2.5a1.5 1.5 0 013 0V15a7 7 0 01-7 7h-1a6 6 0 01-5-2.7L4.2 15a1.6 1.6 0 012.6-1.9L8 14.5z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

const tint = (t, h, k = t.a) => `color-mix(in srgb,${h} ${k}%,transparent)`;
const ink = (t, h) => `color-mix(in srgb,${h} ${t.ik}%,${t.ink})`;
const hatch = (t, h) => `repeating-linear-gradient(135deg,${tint(t, h, t.a)} 0 4px,${tint(t, h, t.a / 2.6)} 4px 8px)`;

function sidebar() {
  let h = `<div class="side"><div class="brand"><span class="lg">${T('clock', 14, 'currentColor', 2)}</span>Temps &amp; activités<span style="margin-left:auto">${T('layout-sidebar', 17, 'var(--mut)')}</span></div>`;
  for (const g of C.nav) {
    h += `<div class="sh"><span>${g.group}</span>${g.items.length ? '' : T('chevron-right', 12, 'var(--mut2)', 2)}</div>`;
    for (const n of g.items) h += `<div class="si ${n === 'Calendrier' ? 'on' : ''}">${T(NAVI[n], 16, 'var(--ac)')}${n}</div>`;
  }
  return h + `<div class="sfoot"><div class="av">NL</div><span style="font-weight:500">${C.me}</span></div></div>`;
}
function pane(t, multi) {
  const ppl = C.people.map((p, i) => { const on = multi ? i < 3 : i === 0; const col = i < 3 ? t.ppl[i] : t.mut2; return `<div class="pp"><span class="cbx" style="${on ? `background:${col}` : `box-shadow:inset 0 0 0 1.5px ${col}`}">${on ? T('check', 11, '#fff', 3) : ''}</span>${p.name}</div>`; }).join('');
  const mm = `<div style="margin-top:auto"><div style="display:flex;align-items:center;justify-content:space-between;padding:0 4px 6px;font-weight:600;font-size:12px">${C.mini.title}<span style="display:flex;gap:4px">${T('chevron-left', 13, 'var(--mut)', 2)}${T('chevron-right', 13, 'var(--mut)', 2)}</span></div>
   <div class="mmg">${C.mini.cols.map(c => `<span style="color:var(--mut2);font-weight:600">${c.toUpperCase()}</span>`).join('')}${C.mini.weeks.map((r, wi) => r.map(c => `<span style="${c.today ? `background:${RED};color:#fff;font-weight:700` : c.out ? 'color:var(--mut2)' : ''}${wi === C.mini.selWeek && !c.today ? ';background:var(--hov);border-radius:4px;width:24px;margin:0' : ''}">${c.d}</span>`).join('')).join('')}</div></div>`;
  return `<div class="pane"><div class="ph">Personnes</div>${ppl}<div class="pp" style="color:var(--mut)">${T('plus', 13, 'var(--mut)', 2)}Ajouter…</div>
   <div class="ph" style="margin-top:16px">Semaine 52</div><div style="padding:0 4px;line-height:1.75;font-size:12px"><div style="display:flex;justify-content:space-between"><span style="color:var(--mut)">Fait / dû</span><b class="num">${C.weekDone} / ${C.weekDue}</b></div><div style="display:flex;justify-content:space-between"><span style="color:var(--mut)">À valider</span><b class="num">${C.toValidate}</b></div></div>${mm}</div>`;
}

function block(t, a, x, y, w, h, { hue, state = '', who = '' } = {}) {
  const hv = hue || t.hues[a.p], ok = a.ok;
  const bg = state === 'hover' ? tint(t, hv, t.a + 14) : ok ? tint(t, hv) : hatch(t, hv);
  const extra = state === 'origin' ? 'opacity:.35;' : state === 'ghost' ? `box-shadow:${t.shadow};z-index:9;background:color-mix(in srgb,${hv} ${t.a + 8}%,var(--bg));` : state === 'hover' ? `box-shadow:0 0 0 .5px ${hv};` : '';
  const lines = h >= 44 ? 3 : h >= 30 ? 2 : 1;
  const time = `<span class="l num" style="color:${ink(t, hv)};opacity:.85">${C.hhmm(a.start)}${ok ? '' : ' · à valider'}</span>`;
  return `<div class="ev" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};color:${ink(t, hv)};${extra}">
   <span class="edge" style="background:${ok ? hv : `repeating-linear-gradient(180deg,${hv} 0 4px,transparent 4px 7px)`}"></span>
   ${who ? `<b>${who}</b><span class="l">${a.task}</span>${time}` : `${lines >= 2 ? time : ''}<b>${a.task}${ok ? ` <span style="font-weight:400">✓</span>` : ''}</b>${lines >= 3 ? `<span class="l" style="opacity:.8">${a.folder}</span>` : ''}`}</div>`;
}

function weekView(t, { multi = false, states = false } = {}) {
  const W = 1440 - 221 - 201, G = 52, wk = 0.55, unit = (W - G - 6) / (5 + 2 * wk), PH = 56, HEAD = 46, AD = 24, top = HEAD + AD;
  const xs = [], ws = []; let xx = G; C.week.days.forEach(d => { xs.push(xx); const w = d.weekend ? unit * wk : unit; ws.push(w); xx += w; });
  let head = '', grid = '';
  C.week.days.forEach((day, d) => {
    const x = xs[d], w = ws[d], today = d === C.week.today;
    const dn = C.done(d);
    head += `<div style="position:absolute;left:${x}px;top:0;width:${w}px;height:${HEAD}px;padding:4px 8px 0;${day.weekend ? 'background:var(--wkend)' : ''}">
      <div style="display:flex;align-items:center;gap:5px;height:24px;justify-content:${day.weekend ? 'center' : 'flex-start'};font-size:14px"><span style="color:${today ? RED : 'var(--text)'}">${day.short}</span><span style="${today ? `background:${RED};color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font-weight:700` : 'font-weight:600'}">${day.n}</span></div>
      ${day.weekend ? '' : `<div class="num" style="font-size:11px;color:var(--mut);margin-top:2px;display:flex;gap:5px;align-items:center">${C.hm(dn)} / ${C.hm(day.due)}${day.state === 'validated' ? `<span style="color:${t.green}">● validé</span>` : day.state === 'holiday' ? '' : `<span style="color:${t.warn}">● ${C.dayActs(d).filter(a => !a.ok).length} à valider</span>`}</div>`}</div>`;
    if (day.holiday) head += `<div style="position:absolute;left:${x + 2}px;top:${HEAD + 2}px;width:${w - 4}px;height:${AD - 4}px;border-radius:4px;background:${tint(t, t.hues[5])};color:${ink(t, t.hues[5])};font-size:11.5px;font-weight:600;display:flex;align-items:center;padding:0 7px">${day.holiday}</div>`;
    grid += `<div style="position:absolute;left:${x}px;top:0;width:${w}px;height:${12 * PH}px;border-left:1px solid var(--line2);${day.weekend || day.holiday ? 'background:var(--wkend)' : ''}"></div>`;
  });
  head += `<div style="position:absolute;left:0;top:${HEAD}px;width:${G - 6}px;height:${AD}px;font-size:10.5px;color:var(--mut2);text-align:right;line-height:${AD}px">journée</div><div style="position:absolute;left:0;right:0;top:${top - 1}px;border-bottom:1px solid var(--line)"></div><div style="position:absolute;left:${G}px;right:0;top:${HEAD}px;border-top:1px solid var(--line2)"></div>`;
  let lines = '';
  C.hours.forEach((h, i) => {
    if (i) lines += `<div class="num" style="position:absolute;left:0;width:${G - 8}px;top:${i * PH - 7}px;text-align:right;font-size:11px;color:var(--mut2)">${h}:00</div><div style="position:absolute;left:${G}px;right:0;top:${i * PH}px;border-top:1px solid var(--line2)"></div>`;
  });
  let evs = '';
  const list = multi ? [...C.acts, ...C.others] : C.acts;
  for (let d = 0; d < 4; d++) C.lanes(C.dayActs(d, list)).forEach(({ a, col, n }) => {
    const w0 = ws[d] - 6, x = xs[d] + 2 + col * (w0 / n), w = w0 / n - (n > 1 ? 2 : 0), y = C.yOf(a.start, PH) + 1, h = a.dur / 60 * PH - 2;
    const pi = C.overlay.indexOf(a.user);
    evs += block(t, a, x, y, w, h, multi ? { hue: t.ppl[pi], who: a.user.split(' ')[0] } : { state: states && a === C.hover ? 'hover' : states && a === C.drag ? 'origin' : '' });
  });
  const ny = C.yOf(C.week.now, PH);
  evs += `<div style="position:absolute;left:${G}px;right:0;top:${ny}px;border-top:1px solid ${tint(t, RED, 45)};z-index:3"></div><div style="position:absolute;left:${xs[3]}px;width:${ws[3]}px;top:${ny - .5}px;border-top:2px solid ${RED};z-index:4"></div><div style="position:absolute;left:${xs[3] - 4}px;top:${ny - 4}px;width:8px;height:8px;border-radius:50%;background:${RED};z-index:4"></div><div class="num" style="position:absolute;left:0;width:${G - 6}px;top:${ny - 8}px;text-align:right;font-size:11px;font-weight:700;color:${RED};background:var(--bg);z-index:4">15:40</div>`;
  let over = '';
  if (states) {
    const a = C.drag, x = xs[3] + 2, y = top + C.yOf(C.dragTo, PH) + 1, h = a.dur / 60 * PH - 2;
    over += block(t, C.moved(a), x + 5, y + 3, ws[3] - 6, h, { state: 'ghost' }) + `<div class="tip num" style="left:${x + ws[3] - 98}px;top:${y + h + 8}px">16:00 – 17:15</div>${cursor(x + ws[3] / 2, y + 26, 'grab')}`;
    over += cursor(xs[0] + ws[0] * 0.6, top + C.yOf(C.hover.start, PH) + 30);
    const p = C.pop, hv = t.hues[p.p], bx = xs[2] + 2, by = top + C.yOf(p.start, PH);
    over += `<div style="position:absolute;left:${bx}px;top:${by + 1}px;width:${ws[2] - 6}px;height:${p.dur / 60 * PH - 2}px;border-radius:5px;background:${hv};z-index:8;padding:3px 8px;color:#fff;font-size:11.5px;line-height:14.5px"><span class="num" style="display:block;opacity:.9">${C.hhmm(p.start)} · à valider</span><b>${p.task}</b><span style="display:block;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.folder}</span></div>
     <svg style="position:absolute;left:${bx - 12}px;top:${by + 30}px;z-index:21" width="13" height="24" viewBox="0 0 13 24"><path d="M0 0 L12 12 L0 24 Z" fill="${t.menu}"/></svg>
     <div class="pop" style="left:${bx - 311}px;top:${by - 120}px"><div style="display:flex;align-items:flex-start;gap:8px"><span style="width:10px;height:10px;border-radius:3px;margin-top:5px;background:${hv}"></span><div style="flex:1"><div style="font-size:15px;font-weight:700">${p.task}</div><div class="num" style="color:var(--mut);margin-top:2px">${C.dayName(p)}<br>de ${C.hhmm(p.start)} à ${C.hhmm(p.end)} · ${C.hm(p.dur)}</div></div></div>
      <div style="border-top:1px solid var(--line);margin:10px 0 8px"></div>
      <div class="r"><span>Dossier</span><span>${p.folder}</span><span>Utilisateur</span><span>${p.user}</span><span>Durée facturée</span><span class="num">${C.hm(p.billed)}</span><span>Description</span><span>${p.desc}</span><span>État</span><span style="display:flex;align-items:center;gap:5px"><span style="width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.5px ${t.warn}"></span>Non validée</span></div>
      <div style="display:flex;gap:8px;margin-top:14px;justify-content:flex-end"><span class="pb" style="padding:0 6px">${T('trash', 14)}</span><span class="pb">Modifier…</span><span class="pb def">Valider</span></div></div>`;
  }
  return `<div class="cal">${chead('week', multi)}<div style="position:relative;flex:1;min-height:0;border-top:1px solid var(--line)">${head}<div style="position:absolute;left:0;right:0;top:${top}px;bottom:0;overflow:hidden">${grid}${lines}${evs}</div>${over}</div></div>`;
}

function chead(view, multi) {
  return `<div class="chead"><h2>Décembre <span>2026</span></h2>${view === 'week' ? '<span style="color:var(--mut);font-size:13px;margin-left:4px;margin-top:8px">Semaine 52</span>' : ''}
   <span style="flex:1"></span><span style="color:var(--mut)">Utilisateur</span><span class="ctl">${multi ? '3 personnes' : C.person}<span class="ar">${T('selector', 12, '#fff', 2)}</span></span>
   <span style="width:14px"></span><span class="pb" style="padding:0 5px">${T('chevron-left', 13, 'currentColor', 2)}</span><span class="pb">Aujourd’hui</span><span class="pb" style="padding:0 5px">${T('chevron-right', 13, 'currentColor', 2)}</span></div>`;
}

function monthView(t) {
  const W = 1440 - 221 - 201, HH = 22, H = 900 - 52 - 24 - 58 - HH, wk = 0.7, unit = W / (5 + 2 * wk), ch = H / 5;
  const xs = [], ws = []; let xx = 0; for (let k = 0; k < 7; k++) { xs.push(xx); const w = k >= 5 ? unit * wk : unit; ws.push(w); xx += w; }
  let h = C.month.cols.map((c, k) => `<div style="position:absolute;left:${xs[k]}px;top:0;width:${ws[k]}px;height:${HH}px;text-align:right;padding:3px 8px;font-size:11.5px;color:var(--mut)">${c}</div>`).join('');
  C.month.weeks.forEach((r, w) => r.forEach((c, k) => {
    const x = xs[k], y = HH + w * ch;
    const num = c.today ? `<span style="background:${RED};color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font-weight:700">${c.d}</span>` : `<span style="${c.inMonth ? '' : 'color:var(--mut2)'};font-weight:${c.d === 1 ? 700 : 400}">${c.d === 1 ? (c.m === 12 ? '1 déc.' : '1 janv.') : c.d}</span>`;
    let items = '';
    if (c.holiday) items += `<div style="font-size:11.5px;color:var(--mut);padding:1px 6px">${c.holiday}</div>`;
    const max = 4; const shown = c.items.length > max ? c.items.slice(0, max - 1) : c.items;
    shown.forEach(a => { const hv = t.hues[a.p]; items += `<div style="display:flex;align-items:center;gap:5px;height:17px;padding:0 6px;font-size:11.5px;white-space:nowrap;overflow:hidden"><span style="width:7px;height:7px;border-radius:50%;flex:none;${a.ok ? `background:${hv}` : `box-shadow:inset 0 0 0 1.5px ${hv}`}"></span><span style="overflow:hidden;text-overflow:ellipsis;flex:1">${a.task}</span><span class="num" style="color:var(--mut2)">${C.hhmm(a.start)}</span></div>`; });
    if (c.items.length > max) items += `<div style="font-size:11.5px;color:var(--mut);padding:0 6px">${c.items.length - max + 1} de plus…</div>`;
    const tot = C.cellTotals(c);
    h += `<div style="position:absolute;left:${x}px;top:${y}px;width:${ws[k]}px;height:${ch}px;border-left:${k ? '1px solid var(--line2)' : '0'};border-top:1px solid var(--line2);background:${c.weekend || !c.inMonth || c.holiday ? 'var(--wkend)' : 'var(--bg)'};padding-top:4px">
      <div style="display:flex;align-items:center;gap:6px;height:24px;padding:0 6px 0 8px;white-space:nowrap">${c.state === 'locked' ? T('lock', 12, 'var(--mut2)', 1.8) : ''}<span class="num" style="font-size:11px;color:${c.doneMin < c.due ? t.warn : 'var(--mut2)'}">${tot}</span><span style="margin-left:auto"></span>${num}</div>${items}</div>`;
  }));
  const y = HH + 4 * ch + 30;
  h += `<div style="position:absolute;left:3px;top:${y}px;width:${4 * unit - 6}px;height:18px;border-radius:4px;background:${tint(t, t.hues[5])};color:${ink(t, t.hues[5])};font-size:11.5px;font-weight:600;display:flex;align-items:center;padding:0 8px">Vacances</div>`;
  return `<div class="cal">${chead('month', false)}<div style="position:relative;flex:1;border-top:1px solid var(--line)">${h}</div></div>`;
}

function screen(theme, view, opts = {}) {
  const t = TH[theme], multi = !!opts.multi;
  const tb = `<div class="tb"><div class="ttl"><b>Calendrier</b><span>Anne Muller · 21.–27.12.2026</span></div><div class="tbtn" style="margin-left:14px">${T('plus', 16)}</div><div class="tbtn">${T('rosette-discount-check', 16)}Valider la semaine</div>
   <div class="seg" style="position:absolute;left:50%;transform:translateX(-50%)">${['Jour', 'Semaine', 'Mois', 'Année'].map(v => `<span class="${(view === 'month' ? 'Mois' : 'Semaine') === v ? 'on' : ''}">${v}</span>`).join('')}</div>
   <div class="search">${T('search', 14, 'var(--mut)')}Rechercher<span style="margin-left:auto;font-size:11px;color:var(--mut2)">Ctrl K</span></div></div>`;
  const legend = multi ? C.overlay.map((n, i) => `<span><i style="background:${t.ppl[i]}"></i>${n}</span>`).join('')
    : `<span><i style="background:${tint(t, t.hues[0])};box-shadow:inset 3px 0 0 ${t.hues[0]}"></i>Validée</span><span><i style="background:${hatch(t, t.hues[0])}"></i>À valider</span>${C.PROJECTS.map((p, i) => `<span><i style="background:${t.hues[i]};border-radius:50%"></i>${p}</span>`).join('')}`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:1440px;height:900px;overflow:hidden}svg{display:block}${css(t)}</style></head><body>
  <div class="app">${sidebar()}<div class="main">${tb}<div class="body">${pane(t, multi)}${view === 'month' ? monthView(t) : weekView(t, opts)}</div><div class="status">${legend}<span style="flex:1"></span><span style="color:${t.green}">●</span>En direct</div></div></div></body></html>`;
}

export default {
  'week-light': () => screen('light', 'week'),
  'week-dark': () => screen('dark', 'week', { multi: true }),
  'month-light': () => screen('light', 'month'),
  'states-light': () => screen('light', 'week', { states: true }),
};
