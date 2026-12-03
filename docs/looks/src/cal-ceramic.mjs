// Calendrier — ceramic (Material 3). Tonal scheme m3b.json (seed #3567a8), Roboto, Material Symbols (Apache-2.0).
// Conventions of the Material web calendar: big date header, Aujourd'hui outlined button, chevrons, view dropdown,
// rounded tonal event chips, current-time red line with a dot, mini month in the left drawer, a FAB-like Créer.
import * as C from './cal-data.mjs';
import { M } from './icons.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const SC = JSON.parse(fs.readFileSync('m3b.json', 'utf8'));
const FD = pathToFileURL(path.resolve('node_modules/@fontsource/roboto/files')).href;
const roboto = [400, 500, 700].map(w => `@font-face{font-family:'Roboto';font-weight:${w};src:url('${FD}/roboto-latin-${w}-normal.woff2') format('woff2')}@font-face{font-family:'Roboto';font-weight:${w};src:url('${FD}/roboto-latin-ext-${w}-normal.woff2') format('woff2');unicode-range:U+0100-024F,U+2000-206F}`).join('');
const kebab = k => k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
const varsOf = o => Object.entries(o).map(([k, v]) => `--${kebab(k)}:${v}`).join(';');
const v = n => `var(--${n})`;
const NAV = [['Temps', 'schedule'], ['Analyse', 'monitoring'], ['Facturation', 'receipt_long'], ['Système', 'settings'], ['Données d…', 'database']];
// Event families: tonal container + its on-colour, per theme (hues of the scheme family).
const HUES = ['#3d5f90', '#00696e', '#6e5676', '#8b5000', '#3b6939', '#5d5e66'];
const PPL = ['#3d5f90', '#8b5000', '#904a4f'];
const TONE = {
  light: { c: h => `color-mix(in srgb,${h} 26%,#fff)`, on: h => `color-mix(in srgb,${h} 72%,#000)`, line: h => h, red: '#ba1a1a' },
  dark: { c: h => `color-mix(in srgb,${h} 55%,#191c20)`, on: h => `color-mix(in srgb,${h} 22%,#fff)`, line: h => `color-mix(in srgb,${h} 45%,#fff)`, red: '#ffb4ab' },
};

const css = th => `${roboto}
:root{${varsOf(SC[th])};--shadow:${th === 'light' ? '0 1px 3px rgba(0,0,0,.3),0 4px 8px 3px rgba(0,0,0,.15)' : '0 1px 3px rgba(0,0,0,.6),0 4px 8px 3px rgba(0,0,0,.3)'}}
body{font-family:Roboto,sans-serif;font-size:14px;letter-spacing:.016em;color:${v('on-surface')}}
.app{position:relative;width:1440px;height:900px;background:${v('surface-container-low')}}
.num{font-variant-numeric:tabular-nums}
.rail{position:absolute;left:0;top:0;bottom:0;width:80px;display:flex;flex-direction:column;align-items:center;padding-top:8px}
.dest{display:flex;flex-direction:column;align-items:center;gap:4px;width:80px;margin-bottom:12px;font-size:12px;font-weight:500;letter-spacing:.04em;color:${v('on-surface-variant')}}
.dest .ind{width:56px;height:32px;border-radius:16px;display:grid;place-items:center}
.dest.on .ind{background:${v('secondary-container')}}.dest.on{color:${v('on-surface')};font-weight:700}
.top{position:absolute;left:0;right:0;top:0;height:64px;display:flex;align-items:center;gap:12px;padding:0 16px 0 88px}
.search{height:48px;width:720px;border-radius:28px;background:${v('surface-container-high')};display:flex;align-items:center;gap:14px;padding:0 16px;color:${v('on-surface-variant')};font-size:16px;margin-left:48px}
.ib{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none}
.av{width:32px;height:32px;border-radius:50%;background:${v('tertiary-container')};color:${v('on-tertiary-container')};display:grid;place-items:center;font-weight:500;font-size:14px;flex:none}
.card{position:absolute;left:88px;top:64px;right:16px;bottom:16px;background:${v('surface-container-lowest')};border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.tabs{display:flex;height:48px;border-bottom:1px solid ${v('surface-container-highest')};padding:0 16px;flex:none}
.tab{padding:0 16px;display:flex;align-items:center;font-size:14px;font-weight:500;color:${v('on-surface-variant')};position:relative}
.tab.on{color:${v('primary')}}.tab.on:after{content:'';position:absolute;left:12px;right:12px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:${v('primary')}}
.body{flex:1;display:flex;min-height:0}
.drawer{width:256px;flex:none;padding:16px 12px 12px 16px;display:flex;flex-direction:column}
.fab{height:56px;align-self:flex-start;border-radius:16px;background:${v('primary-container')};color:${v('on-primary-container')};display:flex;align-items:center;gap:12px;padding:0 20px 0 16px;font-size:14px;font-weight:500;box-shadow:var(--shadow)}
.mm{margin-top:20px;font-size:12px}
.mmg{display:grid;grid-template-columns:repeat(7,32px);text-align:center;row-gap:2px}
.mmg span{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;margin:0 2px}
.sec{font-size:14px;font-weight:500;margin:22px 0 6px 6px;display:flex;align-items:center;justify-content:space-between}
.pp{display:flex;align-items:center;gap:14px;height:40px;padding-left:6px;border-radius:20px}
.box{width:18px;height:18px;border-radius:2px;display:grid;place-items:center;flex:none}
.cal{flex:1;min-width:0;display:flex;flex-direction:column;position:relative}
.hrow{height:64px;flex:none;display:flex;align-items:center;gap:6px;padding:0 16px 0 8px}
.btn{height:40px;border-radius:20px;padding:0 24px;display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:500;white-space:nowrap;flex:none}
.btn.out{border:1px solid ${v('outline')};color:${v('on-surface')}}
.btn.fill{background:${v('primary')};color:${v('on-primary')}}
.btn.txt{color:${v('primary')};padding:0 12px}
.ev{position:absolute;border-radius:8px;overflow:hidden;padding:4px 8px;font-size:12px;line-height:15px;letter-spacing:.02em}
.ev b{font-weight:500;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev .l{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pop{position:absolute;width:400px;background:${v('surface-container-high')};border-radius:16px;box-shadow:var(--shadow);z-index:20;padding:8px 8px 16px}
.prow{display:flex;gap:16px;align-items:center;padding:6px 16px 6px 20px;font-size:14px}
.tip{position:absolute;background:${v('inverse-surface')};color:${v('inverse-on-surface')};border-radius:4px;padding:4px 8px;font-size:12px;z-index:21;white-space:nowrap}
.leg{position:absolute;right:16px;bottom:10px;display:flex;gap:16px;font-size:12px;color:${v('on-surface-variant')};font-weight:500;background:${v('surface-container-lowest')};padding:2px 0 2px 12px}
.leg i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:6px;vertical-align:-2px}
`;
const cursor = (x, y, kind = 'arrow') => kind === 'arrow'
  ? `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="18" height="24" viewBox="0 0 18 24"><path d="M1 1v18l5-4.5 3.5 7.5 3-1.4-3.4-7.3H16z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  : `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="22" height="22" viewBox="0 0 24 24"><path d="M8 11V5.5a1.5 1.5 0 013 0V10V4a1.5 1.5 0 013 0v6-4.5a1.5 1.5 0 013 0V11v-2.5a1.5 1.5 0 013 0V15a7 7 0 01-7 7h-1a6 6 0 01-5-2.7L4.2 15a1.6 1.6 0 012.6-1.9L8 14.5z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

function chrome(th) {
  const rail = `<div class="rail"><div class="ib" style="margin-bottom:36px">${M('menu', 24, v('on-surface-variant'))}</div>${NAV.map(([n, ic]) => `<div class="dest ${n === 'Temps' ? 'on' : ''}"><span class="ind">${M(ic, 24, n === 'Temps' ? v('on-secondary-container') : v('on-surface-variant'), n === 'Temps')}</span>${n}</div>`).join('')}</div>`;
  const top = `<div class="top"><span style="width:28px;height:28px;border-radius:8px;background:${v('primary')};display:grid;place-items:center">${M('schedule', 20, v('on-primary'))}</span><span style="font-size:22px">Temps &amp; activités</span>
   <div class="search">${M('search', 24, v('on-surface-variant'))}Rechercher</div><span style="flex:1"></span><span class="ib">${M('settings', 24, v('primary'))}</span><span class="av">NL</span></div>`;
  return rail + top;
}
const tabs = `<div class="tabs">${['Saisie', 'Calendrier', 'Validation', 'Activités', 'Soldes', 'Périodes verrouillées'].map(t => `<div class="tab ${t === 'Calendrier' ? 'on' : ''}">${t}</div>`).join('')}</div>`;

function drawer(th, multi) {
  const red = TONE[th].red;
  const mm = `<div class="mm"><div style="display:flex;align-items:center;padding:0 4px 8px 10px;font-size:14px;font-weight:500">${C.mini.title}<span style="flex:1"></span>${M('chevron_left', 20, v('on-surface-variant'))}<span style="width:12px"></span>${M('chevron_right', 20, v('on-surface-variant'))}</div>
   <div class="mmg">${C.mini.cols.map(c => `<span style="font-size:11px;color:${v('on-surface-variant')};font-weight:500">${c.toUpperCase()}</span>`).join('')}${C.mini.weeks.map((r, wi) => r.map(c => `<span class="num" style="${c.today ? `background:${v('primary')};color:${v('on-primary')};font-weight:500` : wi === C.mini.selWeek ? `background:${v('secondary-container')};color:${v('on-secondary-container')}` : c.out ? `color:${v('outline')}` : ''}">${c.d}</span>`).join('')).join('')}</div></div>`;
  const ppl = C.people.map((p, i) => { const on = multi ? i < 3 : i === 0; const col = i < 3 ? TONE[th].line(PPL[i]) : v('on-surface-variant'); return `<div class="pp">${on ? `<span class="box" style="background:${col}">${M('check', 16, th === 'light' ? '#fff' : '#191c20')}</span>` : `<span class="box" style="border:2px solid ${col}"></span>`}${p.name}</div>`; }).join('');
  return `<div class="drawer"><div class="fab">${M('add', 24, v('on-primary-container'))}Créer</div>${mm}
   <div class="sec">Personnes${M('add', 20, v('on-surface-variant'))}</div>${ppl}
   <div style="margin-top:auto;border-radius:12px;background:${v('surface-container')};padding:12px 14px;font-size:13px;line-height:1.7">
    <div style="display:flex;justify-content:space-between"><span style="color:${v('on-surface-variant')}">Semaine 52</span><b class="num" style="font-weight:500">${C.weekDone} / ${C.weekDue}</b></div>
    <div style="display:flex;justify-content:space-between;align-items:center"><span style="color:${v('on-surface-variant')}">À valider</span><span style="color:${red};font-weight:500">${C.toValidate} activités</span></div></div></div>`;
}

function hrow(view, multi) {
  return `<div class="hrow"><div class="btn out">Aujourd’hui</div><span class="ib" style="margin-left:6px">${M('chevron_left', 24, v('on-surface-variant'))}</span><span class="ib">${M('chevron_right', 24, v('on-surface-variant'))}</span>
   <span style="font-size:24px;line-height:32px;margin-left:8px">Décembre 2026</span>${view === 'week' ? `<span style="font-size:14px;color:${v('on-surface-variant')};margin:6px 0 0 6px">Semaine 52</span>` : ''}<span style="flex:1"></span>
   <div class="btn out" style="padding:0 12px 0 8px;gap:8px">${multi ? `<span style="display:flex">${['AM', 'MW', 'CV'].map((x, i) => `<span class="av" style="width:24px;height:24px;font-size:10px;margin-left:${i ? -6 : 0}px;box-shadow:0 0 0 2px ${v('surface-container-lowest')}">${x}</span>`).join('')}</span>3 personnes` : `<span class="av" style="width:24px;height:24px;font-size:10px">AM</span>${C.person}`}${M('arrow_drop_down', 20, v('on-surface-variant'))}</div>
   <div class="btn out" style="padding:0 12px 0 20px;margin-left:8px">${view === 'month' ? 'Mois' : 'Semaine'}${M('arrow_drop_down', 20, v('on-surface-variant'))}</div></div>`;
}

function block(th, a, x, y, w, h, { hue, state = '', who = '' } = {}) {
  const T = TONE[th], hv = hue || HUES[a.p], ok = a.ok;
  const bg = ok ? T.c(hv) : v('surface-container-lowest');
  const fg = ok ? T.on(hv) : T.line(hv);
  const extra = state === 'origin' ? 'opacity:.38;' : state === 'ghost' ? 'box-shadow:var(--shadow);z-index:9;' : '';
  const layer = state === 'hover' ? `<span style="position:absolute;inset:0;background:${v('on-surface')};opacity:.08"></span>` : '';
  const lines = h >= 48 ? 3 : h >= 32 ? 2 : 1;
  const tm = `<span class="l num" style="opacity:.85">${C.hhmm(a.start)} – ${C.hhmm(a.end)}</span>`;
  return `<div class="ev" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};color:${fg};${ok ? '' : `box-shadow:inset 0 0 0 1.5px ${T.line(hv)};`}${extra}${state === 'hover' ? `box-shadow:${v('shadow')};` : ''}">${layer}
   ${who ? `<b>${who}</b><span class="l">${a.task}</span>` : `<b style="display:flex;align-items:center;gap:4px">${ok ? '' : M('pending', 14, fg)}<span style="overflow:hidden;text-overflow:ellipsis">${a.task}</span></b>${lines >= 2 ? tm : ''}${lines >= 3 ? `<span class="l" style="opacity:.85">${a.folder}</span>` : ''}`}</div>`;
}

function weekView(th, { multi = false, states = false } = {}) {
  const T = TONE[th], W = 1440 - 88 - 16 - 256, G = 60, cw = (W - G - 12) / 7, PH = 47, HEAD = 84, top = HEAD + 22;
  let head = '', grid = '';
  C.week.days.forEach((day, d) => {
    const x = G + d * cw, today = d === C.week.today, dn = C.done(d);
    head += `<div style="position:absolute;left:${x}px;top:0;width:${cw}px;height:${HEAD}px;display:flex;flex-direction:column;align-items:center;padding-top:6px">
      <span style="font-size:11px;font-weight:500;letter-spacing:.08em;color:${today ? v('primary') : v('on-surface-variant')}">${day.short.toUpperCase()}</span>
      <span class="num" style="width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:26px;margin-top:2px;${today ? `background:${v('primary')};color:${v('on-primary')}` : ''}">${day.n}</span>
      <span class="num" style="font-size:12px;margin-top:2px;color:${day.state === 'validated' ? v('on-surface-variant') : day.weekend || day.holiday ? v('outline') : T.red}">${day.weekend ? '' : `${C.hm(dn)} / ${C.hm(day.due)}`}${day.state === 'validated' ? ' ✓' : ''}</span></div>`;
    if (day.holiday) head += `<div style="position:absolute;left:${x + 2}px;top:${HEAD}px;width:${cw - 6}px;height:22px;border-radius:6px;background:${v('tertiary-container')};color:${v('on-tertiary-container')};font-size:12px;font-weight:500;display:flex;align-items:center;gap:4px;padding:0 8px">${M('celebration', 14, v('on-tertiary-container'))}${day.holiday}</div>`;
    grid += `<div style="position:absolute;left:${x}px;top:0;width:${cw}px;height:${12 * PH}px;border-left:1px solid ${v('surface-container-highest')};${day.weekend || day.holiday ? `background:${v('surface-container-low')}` : ''}"></div>`;
  });
  head += `<div style="position:absolute;left:0;right:0;top:${top}px;border-top:1px solid ${v('outline-variant')}"></div>`;
  let lines = '';
  C.hours.forEach((h, i) => { if (i) lines += `<div class="num" style="position:absolute;left:0;width:${G - 12}px;top:${i * PH - 7}px;text-align:right;font-size:11px;color:${v('on-surface-variant')}">${String(h).padStart(2, '0')}:00</div><div style="position:absolute;left:${G - 6}px;right:12px;top:${i * PH}px;border-top:1px solid ${v('surface-container-highest')}"></div>`; });
  let evs = '';
  const list = multi ? [...C.acts, ...C.others] : C.acts;
  for (let d = 0; d < 4; d++) C.lanes(C.dayActs(d, list)).forEach(({ a, col, n }) => {
    const w0 = cw - 10, x = G + d * cw + 2 + col * (w0 / n), w = w0 / n - (n > 1 ? 2 : 0), y = C.yOf(a.start, PH) + 1, h = a.dur / 60 * PH - 2;
    const pi = C.overlay.indexOf(a.user);
    evs += block(th, a, x, y, w, h, multi ? { hue: PPL[pi], who: C.people[pi].ini } : { state: states && a === C.hover ? 'hover' : states && a === C.drag ? 'origin' : '' });
  });
  const ny = C.yOf(C.week.now, PH), nx = G + 3 * cw;
  evs += `<div style="position:absolute;left:${nx}px;width:${cw}px;top:${ny - 1}px;border-top:2px solid ${T.red};z-index:4"></div><div style="position:absolute;left:${nx - 6}px;top:${ny - 6}px;width:12px;height:12px;border-radius:50%;background:${T.red};z-index:4"></div>`;
  let over = '';
  if (states) {
    const a = C.drag, x = G + 3 * cw + 2, y = top + C.yOf(C.dragTo, PH) + 1, h = a.dur / 60 * PH - 2;
    over += block(th, C.moved(a), x, y, cw - 10, h, { state: 'ghost' }) + `<div class="tip num" style="left:${x + 4}px;top:${y + h + 6}px">16:00 – 17:15</div>${cursor(x + cw / 2, y + 22, 'grab')}`;
    over += cursor(G + 0.6 * cw, top + C.yOf(C.hover.start, PH) + 30);
    const p = C.pop, hv = HUES[p.p], bx = G + 2 * cw + 2, by = top + C.yOf(p.start, PH);
    over += block(th, p, bx, by + 1, cw - 10, p.dur / 60 * PH - 2, { state: 'hover' }).replace('class="ev" style="', 'class="ev" style="z-index:8;outline:2px solid ' + v('primary') + ';outline-offset:1px;') + `
     <div class="pop" style="left:${bx + cw - 2}px;top:${by - 300}px"><div style="display:flex;justify-content:flex-end;gap:0">${['edit', 'delete', 'more_vert', 'close'].map(i => `<span class="ib">${M(i, 20, v('on-surface-variant'))}</span>`).join('')}</div>
      <div style="display:flex;gap:16px;padding:0 16px 8px 22px"><span style="width:14px;height:14px;border-radius:4px;background:${T.line(hv)};margin-top:8px;flex:none"></span><div><div style="font-size:22px;line-height:28px">${p.task}</div><div class="num" style="color:${v('on-surface-variant')};margin-top:2px">${C.dayName(p)} · ${C.hhmm(p.start)} – ${C.hhmm(p.end)}</div></div></div>
      <div class="prow">${M('folder', 20, v('on-surface-variant'))}${p.folder}</div>
      <div class="prow">${M('person', 20, v('on-surface-variant'))}${p.user}</div>
      <div class="prow">${M('receipt_long', 20, v('on-surface-variant'))}<span class="num">Durée facturée ${C.hm(p.billed)} · durée ${C.hm(p.dur)}</span></div>
      <div class="prow">${M('notes', 20, v('on-surface-variant'))}${p.desc}</div>
      <div class="prow">${M('pending', 20, T.red)}<span style="color:${T.red};font-weight:500">Non validée</span></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;padding:12px 16px 0"><div class="btn txt">Modifier</div><div class="btn fill">${M('task_alt', 18, v('on-primary'))}Valider</div></div></div>`;
  }
  const leg = multi ? C.overlay.map((n, i) => `<span><i style="background:${T.line(PPL[i])}"></i>${n}</span>`).join('') : `<span><i style="background:${T.c(HUES[0])}"></i>Validée</span><span><i style="box-shadow:inset 0 0 0 1.5px ${T.line(HUES[0])}"></i>Non validée</span>${C.PROJECTS.map((p, i) => `<span><i style="background:${T.line(HUES[i])};border-radius:50%;width:8px;height:8px;vertical-align:0"></i>${p}</span>`).join('')}`;
  return `<div class="cal">${hrow('week', multi)}<div style="position:relative;flex:1;min-height:0">${head}<div style="position:absolute;left:0;right:0;top:${top}px;bottom:34px;overflow:hidden">${grid}${lines}${evs}</div>${over}<div class="leg">${leg}</div></div></div>`;
}

function monthView(th) {
  const T = TONE[th], W = 1440 - 88 - 16 - 256 - 16, HH = 24, H = 900 - 64 - 16 - 48 - 64 - HH - 16, cw = W / 7, ch = H / 5;
  let h = C.month.cols.map((c, k) => `<div style="position:absolute;left:${k * cw}px;top:0;width:${cw}px;text-align:center;font-size:11px;font-weight:500;letter-spacing:.08em;color:${v('on-surface-variant')};border-left:1px solid ${v('surface-container-highest')};padding-top:4px">${c.toUpperCase()}</div>`).join('');
  C.month.weeks.forEach((r, w) => r.forEach((c, k) => {
    const x = k * cw, y = HH + w * ch;
    let items = '';
    if (c.holiday) items += `<div style="height:20px;margin:1px 4px;border-radius:6px;background:${v('tertiary-container')};color:${v('on-tertiary-container')};font-size:12px;font-weight:500;padding:0 8px;line-height:20px">${c.holiday}</div>`;
    const max = 4, shown = c.items.length > max ? c.items.slice(0, max - 1) : c.items;
    shown.forEach(a => { const hv = T.line(HUES[a.p]); items += `<div style="display:flex;align-items:center;gap:6px;height:19px;margin:0 4px;padding:0 6px;border-radius:6px;font-size:12px;white-space:nowrap;overflow:hidden"><span style="width:8px;height:8px;border-radius:50%;flex:none;${a.ok ? `background:${hv}` : `box-shadow:inset 0 0 0 2px ${hv}`}"></span><span class="num" style="color:${v('on-surface-variant')}">${C.hhmm(a.start)}</span><span style="overflow:hidden;text-overflow:ellipsis">${a.task}</span></div>`; });
    if (c.items.length > max) items += `<div style="font-size:12px;font-weight:500;padding:0 10px;color:${v('on-surface-variant')}">${c.items.length - max + 1} de plus</div>`;
    const tot = C.cellTotals(c);
    h += `<div style="position:absolute;left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;border-left:1px solid ${v('surface-container-highest')};border-top:1px solid ${v('surface-container-highest')};${c.state === 'locked' ? `background:${v('surface-container')}` : ''}">
      <div style="display:flex;justify-content:center;align-items:center;gap:4px;padding-top:4px"><span class="num" style="min-width:24px;height:24px;border-radius:12px;padding:0 6px;display:grid;place-items:center;font-size:12px;font-weight:500;${c.today ? `background:${v('primary')};color:${v('on-primary')}` : c.inMonth ? '' : `color:${v('outline')}`}">${c.d === 1 ? (c.m === 12 ? '1 déc.' : '1 janv.') : c.d}</span>${c.state === 'locked' ? M('lock', 14, v('on-surface-variant')) : ''}</div>
      <div class="num" style="text-align:center;font-size:11px;height:15px;color:${c.doneMin < c.due ? T.red : v('on-surface-variant')}">${tot}</div>${items}</div>`;
  }));
  h += `<div style="position:absolute;left:4px;top:${HH + 4 * ch + 46}px;width:${4 * cw - 8}px;height:20px;border-radius:6px;background:${T.c(HUES[5])};color:${T.on(HUES[5])};font-size:12px;font-weight:500;display:flex;align-items:center;gap:6px;padding:0 8px">${M('beach_access', 14, T.on(HUES[5]))}Vacances · Interne / Vacances</div>`;
  return `<div class="cal">${hrow('month', false)}<div style="position:relative;flex:1;margin-right:16px">${h}</div></div>`;
}

function screen(th, view, opts = {}) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:1440px;height:900px;overflow:hidden}svg{display:block}${css(th)}</style></head><body>
  <div class="app">${chrome(th)}<div class="card">${tabs}<div class="body">${drawer(th, !!opts.multi)}${view === 'month' ? monthView(th) : weekView(th, opts)}</div></div></div></body></html>`;
}

export default {
  'week-light': () => screen('light', 'week'),
  'week-dark': () => screen('dark', 'week', { multi: true }),
  'month-light': () => screen('light', 'month'),
  'states-light': () => screen('light', 'week', { states: true }),
};
