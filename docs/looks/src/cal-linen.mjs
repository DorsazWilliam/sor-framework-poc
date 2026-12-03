// Calendrier — linen. Values from ui/src/ds/looks/linen.ts and fi.mjs; Inter, Lucide icons (ISC).
// Own design: a typographic week. Big light day numerals over a hairline that fills to the day's hours,
// neutral cards (validated: filled grey with a check; to validate: open card with the one accent dot),
// the weekend folded into one slim column, a week summary in the right margin. Colour only as small project dots.
import * as C from './cal-data.mjs';
import { L } from './icons.mjs';
import { baseCss } from './shared.mjs';

const TH = {
  light: { bg: '#ffffff', side: '#fbfbfa', sub: '#fafaf9', fill: '#f5f4f2', header: '#f3f2f0', line: '#ebeae7', strong: '#d6d5d2', hair: '#f3f2f0', ink: '#1b1b1d', mut: '#6b6b6b', mut2: '#a6a6a6', ac: '#c93b26', acsoft: 'rgba(201,59,38,.10)', hov: '#f4f3f1', inv: '#1b1b1d', invt: '#ffffff', shadow: '0 12px 32px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.06)', pos: '#2f8a5a', dots: ['#3d7be5', '#3aa76d', '#8a63d2', '#d4932f', '#2fa3b5', '#a6a6a6'], ppl: [['#e8effc', '#2f5fb3'], ['#fdf3e1', '#a46b12'], ['#fbe9f1', '#a8436f']] },
  dark: { bg: '#141414', side: '#181818', sub: '#181818', fill: '#1f1f1f', header: '#222222', line: '#2a2a2a', strong: '#3d3d3d', hair: '#1f1f1f', ink: '#ececec', mut: '#8f8f8f', mut2: '#6a6a6a', ac: '#f06b55', acsoft: 'rgba(240,107,85,.16)', hov: '#202020', inv: '#ececec', invt: '#141414', shadow: '0 12px 32px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08)', pos: '#4cc38a', dots: ['#6b9cf0', '#4cc38a', '#a98be6', '#e0a84a', '#4fc0d0', '#6a6a6a'], ppl: [['#1c2638', '#8fb3f5'], ['#2e2516', '#e7b765'], ['#33202a', '#ee8fb8']] },
};
const NAVI = { Saisie: 'pencil-line', Calendrier: 'calendar-days', Validation: 'list-checks', Activités: 'list', Soldes: 'scale', 'Périodes verrouillées': 'lock', Rentabilité: 'chart-line', 'Tableau de bord': 'layout-grid', Facturation: 'receipt', Comptabilité: 'refresh-cw' };
const TINT = { Saisie: '#e5533d', Calendrier: '#4f6bd8', Validation: '#3aa76d', Activités: '#3d7be5', Soldes: '#8a63d2', 'Périodes verrouillées': '#9a9a9a', Rentabilité: '#d4932f', 'Tableau de bord': '#2fa3b5', Facturation: '#d2628f', Comptabilité: '#7a8a5a' };

const css = t => `
:root{--bg:${t.bg};--side:${t.side};--sub:${t.sub};--fill:${t.fill};--header:${t.header};--line:${t.line};--strong:${t.strong};--hair:${t.hair};--ink:${t.ink};--mut:${t.mut};--mut2:${t.mut2};--ac:${t.ac};--acsoft:${t.acsoft};--hov:${t.hov};--inv:${t.inv};--invt:${t.invt};--shadow:${t.shadow};--pos:${t.pos}}
body{font-size:13.5px;letter-spacing:-.003em;color:var(--ink);background:var(--bg)}
.app{display:flex;height:900px;background:var(--bg)}
.side{width:232px;flex:none;padding:22px 14px;display:flex;flex-direction:column;background:var(--side);border-right:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:9px;padding:0 8px 22px;font-weight:600;font-size:14px}
.brand i{width:22px;height:22px;border-radius:6px;background:var(--ink);display:grid;place-items:center;color:var(--bg)}
.sh{font-size:12px;color:var(--mut2);padding:16px 8px 6px;font-weight:500}
.si{display:flex;align-items:center;gap:10px;height:30px;padding:0 8px;border-radius:7px}
.si.on{background:var(--hov);font-weight:600}
.si .cnt{margin-left:auto;font-size:12px;color:var(--mut2);font-weight:400}
.main{flex:1;min-width:0;display:flex;flex-direction:column;padding:26px 36px 0 40px;position:relative}
.head{display:flex;align-items:flex-start;justify-content:space-between}
.head h1{font-size:30px;font-weight:700;letter-spacing:-.03em;line-height:1.1}
.head p{color:var(--mut);margin-top:6px}
.acts{display:flex;gap:8px;align-items:center}
.ib{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--mut)}
.btn{height:32px;padding:0 12px;border-radius:8px;display:inline-flex;align-items:center;gap:7px;font-weight:500;border:1px solid var(--line);font-size:13px;white-space:nowrap}
.btn.pri{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.seg{display:flex;border:1px solid var(--line);border-radius:9px;padding:2px;background:var(--sub)}
.seg span{height:26px;padding:0 12px;display:flex;align-items:center;border-radius:7px;color:var(--mut)}
.seg span.on{background:var(--bg);color:var(--ink);font-weight:500;box-shadow:0 0 0 1px var(--line)}
.kbd{font-size:11px;color:var(--mut2);border:1px solid var(--line);border-radius:4px;padding:0 4px;line-height:16px}
.dash{border-bottom:1px dashed var(--mut2);font-weight:500;color:var(--ink)}
.wrap{flex:1;display:flex;gap:32px;min-height:0;margin-top:20px}
.cal{flex:1;min-width:0;position:relative}
.ev{position:absolute;border-radius:7px;overflow:hidden;padding:5px 8px;font-size:12px;line-height:15px}
.ev b{font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px}
.ev .l{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dot{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:6px;vertical-align:1px}
.rail{width:236px;flex:none;padding-top:4px;display:flex;flex-direction:column}
.rail h3{font-size:12px;color:var(--mut2);font-weight:500;margin:22px 0 10px}
.prj{display:flex;align-items:center;height:28px;font-size:13px;border-bottom:1px solid var(--hair)}
.prj span:last-child{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--mut)}
.pop{position:absolute;width:330px;background:var(--bg);border-radius:12px;box-shadow:var(--shadow);z-index:20;padding:16px 18px 14px}
.prop{display:flex;align-items:center;min-height:30px;font-size:13px}
.prop .k{width:118px;color:var(--mut);display:flex;align-items:center;gap:8px;flex:none}
.tip{position:absolute;background:var(--inv);color:var(--invt);border-radius:7px;padding:4px 9px;font-size:12px;font-weight:600;z-index:21;white-space:nowrap}
`;
const cursor = (x, y, kind = 'arrow') => kind === 'arrow'
  ? `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="18" height="24" viewBox="0 0 18 24"><path d="M1 1v18l5-4.5 3.5 7.5 3-1.4-3.4-7.3H16z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  : `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="22" height="22" viewBox="0 0 24 24"><path d="M8 11V5.5a1.5 1.5 0 013 0V10V4a1.5 1.5 0 013 0v6-4.5a1.5 1.5 0 013 0V11v-2.5a1.5 1.5 0 013 0V15a7 7 0 01-7 7h-1a6 6 0 01-5-2.7L4.2 15a1.6 1.6 0 012.6-1.9L8 14.5z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

function sidebar() {
  const cnt = { Validation: '28', Activités: '159' };
  let h = `<div class="side"><div class="brand"><i>${L('clock', 14, 'currentColor', 2)}</i>Temps &amp; activités</div>`;
  for (const g of C.nav) {
    if (g.group !== 'Temps' && g.items.length) h += `<div class="sh">${g.group}</div>`;
    for (const n of g.items) h += `<div class="si ${n === 'Calendrier' ? 'on' : ''}">${L(NAVI[n], 16, TINT[n], 1.8)}${n}${cnt[n] ? `<span class="cnt">${cnt[n]}</span>` : ''}</div>`;
    if (!g.items.length) h += `<div class="si" style="margin-top:14px">${L('database', 16, '#9a9a9a', 1.8)}Données de base</div>`;
  }
  return h + `<div style="margin-top:auto;display:flex;align-items:center;gap:10px;padding:0 8px"><div style="width:26px;height:26px;border-radius:50%;background:var(--hov);color:var(--mut);display:grid;place-items:center;font-size:10px;font-weight:700">NL</div><span style="font-weight:500">${C.me}</span><span style="margin-left:auto">${L('settings', 16, 'var(--mut2)', 1.7)}</span></div></div>`;
}
const header = (view, multi) => `<div class="head"><div><h1>${view === 'month' ? 'Décembre' : 'Calendrier'}</h1><p>${view === 'month' ? '2026 · 5 semaines · 23 jours ouvrés' : `Semaine 52 · ${C.week.range}`}</p></div>
 <div class="acts"><span class="ib">${L('chevron-left', 17, 'currentColor', 1.8)}</span><span class="ib" style="margin-left:-6px">${L('chevron-right', 17, 'currentColor', 1.8)}</span><span class="btn">Aujourd’hui</span>
  <span style="margin-left:8px;color:var(--mut)">Pour</span><span class="dash">${multi ? 'Anne, Martin et Claire' : C.person}</span>
  <div class="seg" style="margin-left:12px">${['Semaine', 'Mois'].map(v => `<span class="${(view === 'month' ? 'Mois' : 'Semaine') === v ? 'on' : ''}">${v}</span>`).join('')}</div>
  <span class="ib">${L('search', 17, 'currentColor', 1.8)}</span><span class="kbd">Ctrl K</span><span class="btn pri" style="margin-left:4px">${L('plus', 15, 'currentColor', 2.2)}Créer<span style="opacity:.5;font-size:11.5px;font-weight:400">Ctrl N</span></span></div></div>`;

function block(t, a, x, y, w, h, { pp = null, state = '', who = '' } = {}) {
  const ok = a.ok;
  let bg = ok ? 'var(--fill)' : 'var(--bg)', bd = ok ? 'none' : '1px solid var(--line)', fg = 'var(--ink)';
  if (pp) { bg = pp[0]; fg = pp[1]; bd = ok ? 'none' : `1px dashed ${pp[1]}`; }
  const extra = state === 'origin' ? 'opacity:.3;border:1px dashed var(--strong);' : state === 'ghost' ? 'box-shadow:var(--shadow);z-index:9;border:none;' : state === 'hover' ? 'box-shadow:0 0 0 1px var(--ink);' : state === 'sel' ? 'box-shadow:0 0 0 1.5px var(--ac),0 0 0 4px var(--acsoft);z-index:8;' : '';
  const lines = h >= 50 ? 3 : h >= 34 ? 2 : 1;
  const mark = ok ? `<span style="position:absolute;right:7px;top:6px;color:var(--mut2)">${L('check', 12, 'currentColor', 2.2)}</span>` : `<span style="position:absolute;right:8px;top:9px;width:6px;height:6px;border-radius:50%;background:var(--ac)"></span>`;
  const time = `<span class="l" style="color:${pp ? fg : 'var(--mut)'};font-variant-numeric:tabular-nums;font-size:11.5px;opacity:${pp ? .8 : 1}">${C.hhmm(a.start)}–${C.hhmm(a.end)}</span>`;
  return `<div class="ev" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};border:${bd};color:${fg};${extra}">${mark}
   ${who ? `<b>${who}</b><span class="l">${a.task}</span>` : `${lines >= 2 ? time : ''}<b style="padding-right:12px">${a.task}</b>${lines >= 3 ? `<span class="l" style="color:var(--mut)"><i class="dot" style="background:${t.dots[a.p]}"></i>${a.folder}</span>` : ''}`}</div>`;
}

function weekView(t, { multi = false, states = false } = {}) {
  const W = 1440 - 233 - 76 - 236 - 32, G = 36, WE = 54, cw = (W - G - WE) / 5, PH = 56, HEAD = 74, top = HEAD + 12;
  const xs = [0, 1, 2, 3, 4].map(d => G + d * cw);
  let head = '', grid = '';
  for (let d = 0; d < 5; d++) {
    const day = C.week.days[d], x = xs[d], today = d === C.week.today, dn = C.done(d), pct = day.due ? Math.min(dn / day.due, 1) : 0;
    const open = C.dayActs(d).filter(a => !a.ok).length;
    head += `<div style="position:absolute;left:${x}px;top:0;width:${cw}px;height:${HEAD}px;padding:0 10px 0 10px">
      <div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:36px;font-weight:300;letter-spacing:-.04em;line-height:44px;color:${today ? 'var(--ac)' : day.holiday ? 'var(--mut2)' : 'var(--ink)'}">${day.n}</span><span style="color:${today ? 'var(--ac)' : 'var(--mut)'};font-weight:${today ? 600 : 400}">${day.short}</span>
      ${open ? `<span style="margin-left:auto;font-size:11.5px;color:var(--ac);display:flex;align-items:center;gap:5px"><i style="width:6px;height:6px;border-radius:50%;background:var(--ac)"></i>${open}</span>` : day.state === 'validated' ? `<span style="margin-left:auto;color:var(--mut2)">${L('check', 13, 'currentColor', 2.2)}</span>` : ''}</div>
      <div class="num" style="font-size:12px;color:var(--mut);margin-top:2px">${day.holiday ? day.holiday : `<b style="color:var(--ink);font-weight:600">${C.hm(dn)}</b> / ${C.hm(day.due)}`}</div>
      <div style="position:absolute;left:10px;right:10px;bottom:4px;height:1px;background:var(--line)"><i style="position:absolute;left:0;top:-.5px;height:2px;width:${pct * 100}%;background:var(--ink)"></i></div></div>`;
    grid += `<div style="position:absolute;left:${x}px;top:0;width:${cw}px;height:${12 * PH}px;border-left:1px solid var(--hair)"></div>`;
    if (day.holiday) grid += `<div style="position:absolute;left:${x + 6}px;top:${PH}px;width:${cw - 12}px;height:${10 * PH}px;border-radius:10px;background:var(--sub);display:flex;align-items:center;justify-content:center"><span style="text-align:center"><span style="display:block;font-size:28px;font-weight:400;letter-spacing:-.02em;color:var(--mut)">${day.holiday}</span><span style="font-size:12px;color:var(--mut2)">jour férié</span></span></div>`;
  }
  const wx = G + 5 * cw;
  head += `<div style="position:absolute;left:${wx}px;top:0;width:${WE}px;height:${HEAD}px;text-align:center;color:var(--mut2);font-size:12px;line-height:1.35;padding-top:8px">sa 26<br>di 27<div style="margin-top:6px;font-size:11px">0:00</div></div>`;
  grid += `<div style="position:absolute;left:${wx}px;top:0;width:${WE}px;height:${12 * PH}px;border-left:1px solid var(--hair);background:repeating-linear-gradient(180deg,var(--sub) 0 1px,transparent 1px 6px)"></div>`;
  let lines = `<div style="position:absolute;left:${G}px;width:${5 * cw}px;top:${5 * PH}px;height:${PH}px;background:linear-gradient(180deg,transparent,var(--sub) 30%,var(--sub) 70%,transparent)"></div><div style="position:absolute;left:0;width:${G - 8}px;top:${5.5 * PH - 7}px;text-align:right;font-size:10.5px;color:var(--mut2);font-style:italic">midi</div>`;
  C.hours.forEach((h, i) => { if (i) lines += `<div class="num" style="position:absolute;left:0;width:${G - 10}px;top:${i * PH - 7}px;text-align:right;font-size:11px;color:var(--mut2)">${h}</div><div style="position:absolute;left:${G}px;width:${5 * cw}px;top:${i * PH}px;border-top:1px solid var(--hair)"></div>`; });
  let evs = '';
  const list = multi ? [...C.acts, ...C.others] : C.acts;
  for (let d = 0; d < 4; d++) C.lanes(C.dayActs(d, list)).forEach(({ a, col, n }) => {
    const w0 = cw - 12, x = xs[d] + 6 + col * (w0 / n), w = w0 / n - (n > 1 ? 3 : 0), y = C.yOf(a.start, PH) + 2, h = a.dur / 60 * PH - 4;
    const pi = C.overlay.indexOf(a.user);
    evs += block(t, a, x, y, w, h, multi ? { pp: t.ppl[pi], who: C.people[pi].ini } : { state: states && a === C.hover ? 'hover' : states && a === C.drag ? 'origin' : '' });
  });
  const ny = C.yOf(C.week.now, PH);
  evs += `<div style="position:absolute;left:${xs[3]}px;width:${cw}px;top:${ny}px;border-top:1.5px solid var(--ac);z-index:4"></div><div class="num" style="position:absolute;left:${xs[3] + cw - 44}px;top:${ny - 9}px;background:var(--ac);color:#fff;border-radius:9px;font-size:10.5px;font-weight:600;padding:1px 6px;z-index:5">15:40</div>`;
  let over = '';
  if (states) {
    const a = C.drag, x = xs[3] + 6, y = top + C.yOf(C.dragTo, PH) + 2, h = a.dur / 60 * PH - 4;
    over += block(t, C.moved(a), x + 4, y + 2, cw - 12, h, { state: 'ghost' }) + `<div class="tip num" style="left:${x + 10}px;top:${y + h + 10}px">14:15 → 16:00 · 1:15</div>${cursor(x + cw / 2, y + 24, 'grab')}`;
    over += cursor(xs[0] + cw * 0.6, top + C.yOf(C.hover.start, PH) + 30);
    const p = C.pop, bx = xs[2] + 6, by = top + C.yOf(p.start, PH) + 2;
    over += block(t, p, bx, by, cw - 12, p.dur / 60 * PH - 4, { state: 'sel' });
    over += `<div class="pop" style="left:${bx - 340}px;top:${by - 292}px">
      <div style="display:flex;align-items:center;justify-content:space-between;color:var(--mut);font-size:12px"><span style="display:flex;align-items:center;gap:6px"><i style="width:6px;height:6px;border-radius:50%;background:var(--ac)"></i>À valider</span><span style="display:flex;gap:2px">${['copy', 'trash-2', 'x'].map(i => `<span class="ib" style="width:26px;height:26px">${L(i, 15, 'currentColor', 1.7)}</span>`).join('')}</span></div>
      <div style="font-size:20px;font-weight:700;letter-spacing:-.02em;margin-top:6px">${p.task}</div><div class="num" style="color:var(--mut);margin:2px 0 10px">${C.dayName(p)}, ${C.hhmm(p.start)} → ${C.hhmm(p.end)}</div>
      <div class="prop"><span class="k">${L('folder', 15, 'var(--mut2)', 1.7)}Dossier</span><span><i class="dot" style="background:${t.dots[p.p]}"></i>${p.folder}</span></div>
      <div class="prop"><span class="k">${L('clock-3', 15, 'var(--mut2)', 1.7)}Durée</span><span class="num"><b style="font-weight:600">${C.hm(p.dur)}</b> · facturée ${C.hm(p.billed)}</span></div>
      <div class="prop"><span class="k">${L('user-round', 15, 'var(--mut2)', 1.7)}Utilisateur</span><span>${p.user}</span></div>
      <div class="prop"><span class="k">${L('align-left', 15, 'var(--mut2)', 1.7)}Description</span><span>${p.desc}</span></div>
      <div style="display:flex;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)"><span class="btn">Modifier <span class="kbd">E</span></span><span style="flex:1"></span><span class="btn pri">${L('check', 14, 'currentColor', 2.2)}Valider <span style="opacity:.5;font-size:11.5px">V</span></span></div></div>`;
  }
  return `<div class="cal">${head}<div style="position:absolute;left:0;right:0;top:${top}px;bottom:0;overflow:hidden">${grid}${lines}${evs}</div>${over}</div>`;
}

function rail(t, multi) {
  const by = {}; C.acts.forEach(a => { by[a.p] = (by[a.p] || 0) + a.dur; });
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const max = rows[0][1];
  return `<div class="rail"><div style="font-size:12px;color:var(--mut2);font-weight:500">Semaine 52</div>
   <div class="num" style="margin-top:6px"><span style="font-size:40px;font-weight:300;letter-spacing:-.04em">${C.weekDone}</span><span style="font-size:15px;color:var(--mut)"> / ${C.weekDue}</span></div>
   <div style="height:1px;background:var(--line);position:relative;margin:8px 0 4px"><i style="position:absolute;left:0;top:-.5px;height:2px;width:${30.5 / 32 * 100}%;background:var(--ink)"></i></div>
   <div style="font-size:12px;color:var(--mut)">Solde de la semaine <b class="num" style="color:var(--ac);font-weight:600">-1:30</b></div>
   ${multi ? `<h3>Personnes</h3>${C.overlay.map((n, i) => `<div class="prj"><span style="width:20px;height:20px;border-radius:50%;background:${t.ppl[i][0]};color:${t.ppl[i][1]};font-size:9px;font-weight:700;display:grid;place-items:center;margin-right:8px">${C.people[i].ini}</span>${n}<span>${C.hm([0, 1, 2, 3].reduce((s, d) => s + C.done(d, [...C.acts, ...C.others].filter(a => a.user === n)), 0))}</span></div>`).join('')}`
    : `<h3>Par projet</h3>${rows.map(([p, m]) => `<div class="prj"><i class="dot" style="background:${t.dots[p]}"></i>${C.PROJECTS[p]}<span>${C.hm(m)}</span></div><div style="height:2px;margin:-1px 0 4px;width:${m / max * 100}%;background:var(--header)"></div>`).join('')}`}
   <h3>À valider</h3><div style="font-size:13px;line-height:1.5"><b style="font-weight:600">${C.toValidate} activités</b> <span style="color:var(--mut)">mercredi et jeudi</span></div>
   <span class="btn" style="margin-top:10px;align-self:flex-start">${L('check', 14, 'currentColor', 2.2)}Valider la semaine</span>
   <div style="margin-top:auto;padding-bottom:22px;font-size:11.5px;color:var(--mut2);line-height:1.7"><div><span style="display:inline-block;width:18px;height:10px;border-radius:3px;background:var(--fill);vertical-align:-1px;margin-right:6px"></span>validée</div><div><span style="display:inline-block;width:18px;height:10px;border-radius:3px;border:1px solid var(--line);vertical-align:-1px;margin-right:6px"></span>à valider <i style="display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--ac);vertical-align:1px"></i></div></div></div>`;
}

function monthView(t) {
  const W = 1440 - 233 - 76, WE = 0.42, unit = W / (5 + 2 * WE), HH = 26, ch = (900 - 26 - 74 - 20 - HH - 10) / 5;
  const xs = [], ws = []; let xx = 0; for (let k = 0; k < 7; k++) { xs.push(xx); const w = k >= 5 ? unit * WE : unit; ws.push(w); xx += w; }
  let h = C.month.cols.map((c, k) => `<div style="position:absolute;left:${xs[k]}px;top:0;width:${ws[k]}px;font-size:12px;color:var(--mut2);padding-left:${k >= 5 ? 0 : 2}px;text-align:${k >= 5 ? 'center' : 'left'}">${c}</div>`).join('');
  h += `<div style="position:absolute;left:0;right:0;top:${HH - 6}px;border-top:1px solid var(--ink)"></div>`;
  C.month.weeks.forEach((r, w) => {
    h += `<div style="position:absolute;left:-30px;top:${HH + w * ch + 12}px;font-size:10.5px;color:var(--mut2);writing-mode:vertical-rl;transform:rotate(180deg)">S${C.month.weekNos[w]}</div>`;
    r.forEach((c, k) => {
      const x = xs[k], y = HH + w * ch, we = k >= 5;
      const total = c.items.reduce((s, a) => s + (a.dur || 0), 0) || 1;
      let strip = '';
      if (c.items.length) { let acc = 0; strip = `<div style="display:flex;gap:2px;height:6px;margin:8px 0 8px">${c.items.map(a => { const d = a.dur || C.toMin('1:00'); acc += d; return `<i style="flex:${d};border-radius:2px;${a.ok ? `background:${t.dots[a.p]}` : `box-shadow:inset 0 0 0 1px ${t.dots[a.p]}`}"></i>`; }).join('')}</div>`; }
      const names = c.items.slice(0, 2).map(a => `<div style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:17px">${a.task}</div>`).join('') + (c.items.length > 2 ? `<div style="font-size:11.5px;color:var(--mut2)">+ ${c.items.length - 2}</div>` : '');
      const open = c.items.some(a => !a.ok);
      h += `<div style="position:absolute;left:${x}px;top:${y}px;width:${ws[k]}px;height:${ch}px;border-top:${w ? '1px solid var(--line)' : '0'};border-left:${k ? '1px solid var(--hair)' : '0'};padding:6px ${we ? 0 : 12}px 0 ${we ? 0 : 10}px;${c.today ? 'background:var(--sub)' : ''};${we ? 'text-align:center' : ''}">
        <div style="display:flex;align-items:baseline;gap:6px;${we ? 'justify-content:center' : ''}"><span style="font-size:${we ? 18 : 26}px;font-weight:300;letter-spacing:-.03em;line-height:1.1;color:${c.today ? 'var(--ac)' : c.inMonth ? 'var(--ink)' : 'var(--mut2)'}">${c.d}</span>
        ${we ? '' : `<span class="num" style="margin-left:auto;font-size:11.5px;color:${c.doneMin < c.due ? 'var(--ac)' : 'var(--mut)'}">${C.cellTotals(c)}</span>`}</div>
        ${we ? '' : c.holiday ? `<div style="margin-top:10px;font-size:13px;color:var(--mut);font-style:italic">${c.holiday}</div>` : c.allday ? `<div style="height:6px;margin:8px ${c.d === 31 ? 0 : -12}px 8px ${c.d === 28 ? 0 : -10}px;border-radius:${c.d === 28 ? '2px 0 0 2px' : c.d === 31 ? '0 2px 2px 0' : '0'};background:var(--strong)"></div><div style="font-size:12px;color:var(--mut)">${c.d === 28 ? 'Vacances · 4 jours' : ''}</div>` : strip + names}
        ${!we && c.state === 'locked' ? `<div style="position:absolute;right:12px;bottom:10px;color:var(--mut2);display:flex;gap:4px;align-items:center;font-size:11px">${L('lock', 12, 'currentColor', 1.8)}verrouillé</div>` : ''}
        ${!we && open ? `<div style="position:absolute;right:12px;bottom:12px;width:6px;height:6px;border-radius:50%;background:var(--ac)"></div>` : ''}</div>`;
    });
  });
  return `<div class="cal" style="margin-left:30px">${h}</div>`;
}

function screen(theme, view, opts = {}) {
  const t = TH[theme], multi = !!opts.multi;
  const body = view === 'month' ? `<div class="wrap" style="margin-top:26px;margin-left:-30px">${monthView(t)}</div>` : `<div class="wrap">${weekView(t, opts)}${rail(t, multi)}</div>`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${baseCss}${css(t)}</style></head><body><div class="app">${sidebar()}<div class="main">${header(view, multi)}${body}</div></div></body></html>`;
}

export default {
  'week-light': () => screen('light', 'week'),
  'week-dark': () => screen('dark', 'week', { multi: true }),
  'month-light': () => screen('light', 'month'),
  'states-light': () => screen('light', 'week', { states: true }),
};
