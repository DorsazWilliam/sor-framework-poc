// Calendrier — graphite (Fluent). Values from ui/src/ds/looks/graphite.ts; Fluent System Icons (MIT).
// Conventions of a Fluent desktop calendar: work week grid with half-hour lines, tinted blocks with a left accent bar,
// mini month and people list in a folder pane, Aujourd'hui / arrows / Jour–Semaine de travail–Semaine–Mois in the bar.
import * as C from './cal-data.mjs';
import { F } from './icons.mjs';
import { fontFace } from './shared.mjs';

const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif';
const TH = {
  light: { bg: '#f5f5f5', surface: '#ffffff', subtle: '#fafafa', header: '#ededed', border: '#d1d1d1', strong: '#a8a8a8', text: '#242424', mut: '#616161', dis: '#9e9e9e', ac: '#0f6cbd', acSub: '#ebf3fc', sel: '#e5f0fb', hov: '#f0f0f0', pos: '#107c10', warn: '#bc4b09', neg: '#c50f1f', off: '#f7f7f7', shadow: '0 8px 16px rgb(0 0 0 / 0.14), 0 0 2px rgb(0 0 0 / 0.12)', hues: ['#2f6fae', '#2b8a84', '#7559a8', '#b7811d', '#4d8540', '#7a7a7a'], ppl: ['#2f6fae', '#b7811d', '#b9516a'], tint: 16 },
  dark: { bg: '#141414', surface: '#1f1f1f', subtle: '#292929', header: '#2b2b2b', border: '#424242', strong: '#666666', text: '#f5f5f5', mut: '#adadad', dis: '#757575', ac: '#479ef5', acSub: '#12304d', sel: '#12304d', hov: '#2e2e2e', pos: '#54b054', warn: '#f7630c', neg: '#e8484e', off: '#1a1a1a', shadow: '0 8px 16px rgb(0 0 0 / 0.5), 0 0 2px rgb(0 0 0 / 0.4)', hues: ['#5b9bd9', '#4fb0a8', '#a08ad4', '#d6a243', '#79b05f', '#9a9a9a'], ppl: ['#5b9bd9', '#d6a243', '#dc7890'], tint: 26 },
};
const NAVI = { Saisie: 'calendar-edit', Calendrier: 'calendar-ltr', Validation: 'task-list-square-ltr', Activités: 'text-bullet-list-ltr', Soldes: 'scales', 'Périodes verrouillées': 'lock-closed', Rentabilité: 'data-trending', 'Tableau de bord': 'board', Facturation: 'document-text', Comptabilité: 'arrow-sync' };
const GI = { Temps: 'calendar-clock', Analyse: 'data-trending', Facturation: 'document-text', Système: 'arrow-sync', 'Données de base': 'building-bank' };

const css = t => `${fontFace}
:root{--bg:${t.bg};--surface:${t.surface};--subtle:${t.subtle};--header:${t.header};--border:${t.border};--strong:${t.strong};--text:${t.text};--mut:${t.mut};--dis:${t.dis};--ac:${t.ac};--acsub:${t.acSub};--sel:${t.sel};--hov:${t.hov};--pos:${t.pos};--warn:${t.warn};--neg:${t.neg};--off:${t.off};--shadow:${t.shadow}}
body{font-family:${FONT}!important;font-feature-settings:normal!important;font-size:13px;line-height:1.4;color:var(--text);background:var(--bg)}
.app{display:flex;height:900px}
.side{width:240px;flex:none;background:var(--bg);display:flex;flex-direction:column;padding-top:0}
.ham{height:40px;display:flex;align-items:center;padding-left:12px}
.grp{height:32px;display:flex;align-items:center;gap:10px;padding:0 12px;font-size:12px;font-weight:600;margin-top:6px}
.grp .ch{margin-left:auto;color:var(--mut)}
.it{height:32px;display:flex;align-items:center;gap:8px;padding-left:38px;margin:0 4px;border-radius:4px;position:relative}
.it.on{background:var(--surface);font-weight:600}
.it.on:before{content:'';position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:2px;background:var(--ac)}
.main{flex:1;min-width:0;display:flex;flex-direction:column;background:var(--surface);border-left:1px solid var(--border);position:relative}
.cb{height:40px;flex:none;display:flex;align-items:center;gap:4px;padding:0 8px 0 16px;border-bottom:1px solid var(--border)}
.cb h1{font-size:18px;font-weight:600;margin-right:18px}
.cmd{height:28px;display:flex;align-items:center;gap:6px;padding:0 8px;border-radius:4px;white-space:nowrap}
.cmd.dis{color:var(--dis)}
.pb{height:36px;flex:none;display:flex;align-items:center;gap:6px;padding:2px 8px 2px 16px;border-bottom:1px solid var(--border)}
.btn{height:28px;padding:0 12px;border:1px solid var(--border);border-radius:4px;display:inline-flex;align-items:center;gap:6px;font-weight:600;background:var(--surface);white-space:nowrap}
.btn.pri{background:${'var(--ac)'};border-color:transparent;color:#fff}
.ib{width:28px;height:28px;display:grid;place-items:center;border-radius:4px}
.views{display:flex;border:1px solid var(--border);border-radius:4px;overflow:hidden;margin-left:auto}
.views span{height:26px;display:flex;align-items:center;padding:0 12px;border-left:1px solid var(--border)}
.views span:first-child{border-left:0}
.views span.on{background:var(--sel);font-weight:600;color:var(--text);box-shadow:inset 0 -2px 0 var(--ac)}
.sel{height:28px;border:1px solid var(--border);border-bottom-color:var(--strong);border-radius:2px;display:inline-flex;align-items:center;gap:8px;padding:0 6px 0 8px;min-width:150px;justify-content:space-between;background:var(--surface)}
.body{flex:1;display:flex;min-height:0}
.pane{width:224px;flex:none;border-right:1px solid var(--border);background:var(--subtle);padding:12px 12px;display:flex;flex-direction:column;gap:6px}
.mm{font-size:12px}
.mmh{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:13px;margin-bottom:6px;padding-left:4px}
.mmg{display:grid;grid-template-columns:repeat(7,28px);row-gap:1px}
.mmg span{height:26px;display:grid;place-items:center;border-radius:2px}
.mmg .dn{color:var(--mut);font-size:11px;height:22px}
.mmg .out{color:var(--dis)}
.mmg .wk{background:var(--sel)}
.mmg .td{background:var(--ac);color:#fff;font-weight:600;border-radius:50%}
.sec{font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px;margin-top:14px;height:28px}
.pp{display:flex;align-items:center;gap:8px;height:30px;padding-left:4px;border-radius:4px}
.box{width:16px;height:16px;border-radius:2px;display:grid;place-items:center;flex:none}
.cal{flex:1;min-width:0;display:flex;flex-direction:column;position:relative}
.status{height:24px;flex:none;border-top:1px solid var(--border);display:flex;align-items:center;gap:16px;padding:0 16px;font-size:11px;color:var(--mut);background:var(--surface)}
.status i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.num{font-variant-numeric:tabular-nums}
.ev{position:absolute;border-radius:4px;overflow:hidden;padding:2px 6px 2px 9px;font-size:11.5px;line-height:15px}
.ev .bar{position:absolute;left:0;top:0;bottom:0;width:4px}
.ev b{font-weight:600;font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev .l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.ev .ck{position:absolute;right:4px;top:3px}
.meter{height:3px;background:var(--header);border-radius:2px;overflow:hidden}
.meter i{display:block;height:3px}
.pop{position:absolute;width:340px;background:var(--surface);border-radius:6px;box-shadow:var(--shadow);z-index:20;overflow:hidden}
.prow{display:flex;gap:10px;align-items:flex-start;padding:5px 16px;font-size:12.5px}
.prow span:first-child{color:var(--mut);flex:none;padding-top:1px}
.badge{display:inline-flex;align-items:center;gap:4px;height:20px;border-radius:4px;padding:0 6px;font-size:11.5px;font-weight:600}
.tip{position:absolute;background:var(--text);color:var(--surface);border-radius:4px;padding:3px 8px;font-size:11.5px;font-weight:600;z-index:21;white-space:nowrap}
`;

const cursor = (x, y, kind = 'arrow') => kind === 'arrow'
  ? `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="18" height="24" viewBox="0 0 18 24"><path d="M1 1v18l5-4.5 3.5 7.5 3-1.4-3.4-7.3H16z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  : `<svg style="position:absolute;left:${x}px;top:${y}px;z-index:30" width="24" height="24" viewBox="0 0 24 24"><path d="M12 2l3 3h-2v6h6V9l3 3-3 3v-2h-6v6h2l-3 3-3-3h2v-6H5v2l-3-3 3-3v2h6V5H9z" fill="#fff" stroke="#000" stroke-width="1.1" stroke-linejoin="round"/></svg>`;

function sidebar() {
  let h = `<div class="side"><div class="ham">${F('navigation-20-regular', 20, 'var(--text)')}</div>`;
  for (const g of C.nav) {
    h += `<div class="grp">${F(GI[g.group] + '-20-regular', 20, 'var(--text)')}${g.group}<span class="ch">${F(g.items.length ? 'chevron-down-12-regular' : 'chevron-right-12-regular', 12, 'var(--mut)')}</span></div>`;
    for (const n of g.items) h += `<div class="it ${n === 'Calendrier' ? 'on' : ''}">${F(NAVI[n] + '-20-regular', 16, n === 'Calendrier' ? 'var(--ac)' : 'var(--text)')}${n}</div>`;
  }
  return h + '</div>';
}

function pane(t, multi, monthMode) {
  const mm = `<div class="mm"><div class="mmh"><span>${C.mini.title}</span><span style="display:flex;gap:2px">${F('arrow-up-20-regular', 16, 'var(--mut)')}${F('arrow-down-20-regular', 16, 'var(--mut)')}</span></div>
   <div class="mmg">${C.mini.cols.map(c => `<span class="dn">${c}</span>`).join('')}${C.mini.weeks.map((r, wi) => r.map((c, k) => `<span class="${c.out ? 'out' : ''} ${c.today ? 'td' : (monthMode ? (!c.out ? 'wk' : '') : (wi === C.mini.selWeek && k < 5 ? 'wk' : ''))}">${c.d}</span>`).join('')).join('')}</div></div>`;
  const ppl = C.people.map((p, i) => {
    const on = multi ? i < 3 : i === 0; const col = i < 3 ? t.ppl[i] : t.strong;
    return `<div class="pp" style="${on && !multi ? 'background:var(--hov)' : ''}"><span class="box" style="${on ? `background:${col}` : `border:1px solid ${col}`}">${on ? F('checkmark-12-filled', 12, '#fff') : ''}</span>${p.name}</div>`;
  }).join('');
  return `<div class="pane">${mm}<div class="sec">${F('chevron-down-12-regular', 12, 'var(--mut)')}Personnes</div>${ppl}<div class="pp" style="color:var(--ac)">${F('person-add-20-regular', 16, 'var(--ac)')}Ajouter une personne</div>
   <div style="margin-top:auto;border-top:1px solid var(--border);padding-top:10px;font-size:11.5px;color:var(--mut);line-height:1.7">
   <div style="display:flex;justify-content:space-between"><span>Semaine 52</span><b class="num" style="color:var(--text)">${C.weekDone} / ${C.weekDue}</b></div>
   <div style="display:flex;justify-content:space-between"><span>À valider</span><b class="num" style="color:var(--warn)">${C.toValidate} activités</b></div></div></div>`;
}

const tint = (t, h, k = t.tint) => `color-mix(in srgb,${h} ${k}%,var(--surface))`;
const hatch = h => `repeating-linear-gradient(135deg,${h} 0 3px,transparent 3px 6px)`;

function block(t, a, x, y, w, h, { hue, state = '', who = '' } = {}) {
  const hv = hue || t.hues[a.p];
  const ok = a.ok;
  const bg = state === 'hover' ? tint(t, hv, t.tint + 12) : ok ? tint(t, hv) : 'var(--surface)';
  const border = ok ? `box-shadow:inset 0 0 0 1px ${tint(t, hv, 40)}` : `border:1px dashed ${hv}`;
  const lines = h >= 58 ? 3 : h >= 42 ? 2 : 1;
  const ghost = state === 'origin' ? 'opacity:.4;' : '';
  const lift = state === 'ghost' ? `box-shadow:var(--shadow),inset 0 0 0 1px ${hv};z-index:9;` : state === 'hover' ? `box-shadow:inset 0 0 0 1px ${hv};` : '';
  return `<div class="ev" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};${border};${ghost}${lift}">
   <span class="bar" style="background:${ok ? hv : hatch(hv)}"></span>
   ${ok ? `<span class="ck">${F('checkmark-circle-12-filled', 12, hv)}</span>` : ''}
   ${who ? `<b style="padding-right:12px">${who}</b><span class="l">${a.task}</span><span class="l num" style="color:var(--mut)">${C.hhmm(a.start)}</span>` : `<b style="padding-right:${ok ? 12 : 0}px">${a.task}</b>${lines >= 2 ? `<span class="l num" style="color:var(--mut)">${C.hhmm(a.start)} – ${C.hhmm(a.end)}</span>` : ''}${lines >= 3 ? `<span class="l" style="color:var(--mut)">${a.folder}</span>` : ''}`}</div>`;
}

function weekView(t, { multi = false, states = false } = {}) {
  const W = 1440 - 241 - 224 - 1, G = 56, cols = 5, cw = (W - G - 8) / cols, PH = 58, HEAD = 56, AD = 26;
  const top = HEAD + AD;
  let head = `<div style="position:absolute;left:0;top:0;width:${W}px;height:${HEAD}px;border-bottom:1px solid var(--border)"></div>`;
  let grid = '';
  for (let d = 0; d < cols; d++) {
    const day = C.week.days[d], x = G + d * cw, today = d === C.week.today;
    const dn = C.done(d), pct = day.due ? Math.min(dn / day.due, 1) : 0;
    const st = day.state === 'validated' ? `<span style="color:var(--pos);display:flex;align-items:center;gap:3px">${F('checkmark-circle-12-filled', 12, 'var(--pos)')}Validé</span>`
      : day.state === 'holiday' ? `<span style="color:var(--mut)">Férié</span>`
      : `<span style="color:var(--warn);display:flex;align-items:center;gap:3px">${F('circle-12-regular', 12, 'var(--warn)')}${C.dayActs(d).filter(a => !a.ok).length} à valider</span>`;
    head += `<div style="position:absolute;left:${x}px;top:0;width:${cw}px;height:${HEAD}px;padding:6px 8px 0;border-left:1px solid var(--border);${today ? 'box-shadow:inset 0 3px 0 var(--ac)' : ''}">
      <div style="display:flex;align-items:baseline;gap:6px"><span style="font-size:20px;font-weight:${today ? 700 : 400};line-height:24px;${today ? 'color:var(--ac)' : ''}">${day.n}</span><span style="${today ? 'color:var(--ac);font-weight:600' : 'color:var(--mut)'}">${day.long.toLowerCase()}</span>
      <span class="num" style="margin-left:auto;font-size:12px"><b style="font-weight:600">${C.hm(dn)}</b><span style="color:var(--mut)"> / ${C.hm(day.due)}</span></span></div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:3px;font-size:11px"><div class="meter" style="flex:1"><i style="width:${pct * 100}%;background:${pct >= 1 ? 'var(--pos)' : 'var(--ac)'}"></i></div>${st}</div></div>`;
    // all-day
    if (day.holiday) head += `<div style="position:absolute;left:${x + 3}px;top:${HEAD + 3}px;width:${cw - 6}px;height:${AD - 6}px;border-radius:3px;background:var(--header);display:flex;align-items:center;gap:6px;padding:0 6px;font-size:11.5px;font-weight:600">${F('star-12-regular', 12, 'var(--mut)')}${day.holiday} · jour férié</div>`;
    // column background
    grid += `<div style="position:absolute;left:${x}px;top:0;width:${cw}px;height:${(C.H1 - C.H0) * PH}px;border-left:1px solid var(--border);${day.holiday ? `background:repeating-linear-gradient(135deg,var(--off) 0 8px,var(--surface) 8px 16px)` : ''}"></div>`;
  }
  head += `<div style="position:absolute;left:0;top:${HEAD}px;width:${G}px;height:${AD}px;font-size:10.5px;color:var(--mut);display:flex;align-items:center;justify-content:flex-end;padding-right:6px">Journée</div><div style="position:absolute;left:0;right:0;top:${top - 1}px;border-bottom:1px solid var(--border)"></div>`;
  // out-of-hours shade, hour and half-hour lines
  let lines = `<div style="position:absolute;left:${G}px;right:8px;top:0;height:${PH}px;background:var(--off)"></div><div style="position:absolute;left:${G}px;right:8px;top:${11 * PH}px;height:${PH}px;background:var(--off)"></div>`;
  C.hours.forEach((h, i) => {
    lines += `<div class="num" style="position:absolute;left:0;width:${G - 8}px;top:${i * PH - 7}px;text-align:right;font-size:11px;color:var(--mut)">${i ? `${String(h).padStart(2, '0')}:00` : ''}</div>`;
    if (i) lines += `<div style="position:absolute;left:${G - 4}px;right:8px;top:${i * PH}px;border-top:1px solid var(--border)"></div>`;
    lines += `<div style="position:absolute;left:${G}px;right:8px;top:${i * PH + PH / 2}px;border-top:1px dotted var(--border)"></div>`;
  });
  // blocks
  let evs = '';
  const list = multi ? [...C.acts, ...C.others] : C.acts;
  for (let d = 0; d < 4; d++) {
    const L = C.lanes(C.dayActs(d, list));
    L.forEach(({ a, col, n }) => {
      const x = G + d * cw + 2 + col * ((cw - 10) / n), w = (cw - 10) / n - (n > 1 ? 2 : 0);
      const y = C.yOf(a.start, PH) + 1, h = a.dur / 60 * PH - 2;
      const pi = C.overlay.indexOf(a.user);
      let state = '';
      if (states && a === C.hover) state = 'hover';
      if (states && a === C.drag) state = 'origin';
      evs += block(t, a, x, y, w, h, multi ? { hue: t.ppl[pi], who: C.people[pi].ini } : { state });
    });
  }
  // now line
  const ny = C.yOf(C.week.now, PH), nx = G + C.week.today * cw;
  evs += `<div style="position:absolute;left:${nx}px;width:${cw}px;top:${ny - 1}px;border-top:2px solid var(--ac);z-index:4"></div><div style="position:absolute;left:${nx - 5}px;top:${ny - 5}px;width:10px;height:10px;border-radius:50%;background:var(--ac);z-index:4"></div>`;
  let over = '';
  if (states) {
    const a = C.drag, d = a.day, x = G + d * cw + 2, y = C.yOf(C.dragTo, PH) + 1 + top, h = a.dur / 60 * PH - 2;
    over += block(t, C.moved(a), x, y, cw - 10, h, { state: 'ghost' });
    over += `<div class="tip num" style="left:${x + cw - 104}px;top:${y - 22}px">16:00 – 17:15</div>${cursor(x + cw / 2 - 6, y + 18, 'move')}`;
    over += `<div class="num" style="position:absolute;left:4px;top:${y - 8}px;width:${G - 10}px;text-align:right;font-size:11px;font-weight:700;color:var(--ac);background:var(--surface)">16:00</div>`;
    // hover cursor
    const hv = C.hover; over += cursor(G + hv.day * cw + cw * 0.55, top + C.yOf(hv.start, PH) + 30);
    // popover next to the clicked block (Wed), opening to the left over Tuesday
    const p = C.pop, py = top + C.yOf(p.end, PH) - 286, px = G + 2 * cw - 344, hv2 = t.hues[p.p];
    over += `<div style="position:absolute;left:${G + 2 * cw + 2}px;top:${top + C.yOf(p.start, PH) + 1}px;width:${cw - 10}px;height:${p.dur / 60 * PH - 2}px;border:2px solid var(--ac);border-radius:4px;z-index:8"></div>
     <div class="pop" style="left:${px}px;top:${py}px"><div style="height:4px;background:${hatch(hv2)}"></div>
      <div style="display:flex;align-items:flex-start;gap:8px;padding:12px 12px 6px 16px"><div style="flex:1"><div style="font-size:16px;font-weight:600">${p.task}</div><div class="num" style="color:var(--mut);margin-top:2px">${C.dayName(p)} · ${C.hhmm(p.start)} – ${C.hhmm(p.end)} (${C.hm(p.dur)})</div></div><span class="ib">${F('open-16-regular', 16, 'var(--mut)')}</span><span class="ib">${F('dismiss-16-regular', 16, 'var(--mut)')}</span></div>
      <div class="prow"><span>${F('folder-16-regular', 16)}</span><span>${p.folder}</span></div>
      <div class="prow"><span>${F('person-16-regular', 16)}</span><span>${p.user}</span></div>
      <div class="prow"><span>${F('receipt-16-regular', 16)}</span><span class="num">Durée facturée <b>${C.hm(p.billed)}</b></span></div>
      <div class="prow"><span>${F('text-align-left-16-regular', 16)}</span><span>${p.desc}</span></div>
      <div class="prow" style="padding-bottom:12px"><span>${F('flag-16-regular', 16)}</span><span class="badge" style="background:color-mix(in srgb,var(--warn) 14%,var(--surface));color:var(--warn)">À valider</span></div>
      <div style="display:flex;gap:8px;padding:10px 16px 14px;border-top:1px solid var(--border)"><span class="btn pri">${F('checkmark-16-regular', 16, '#fff')}Valider</span><span class="btn">${F('edit-16-regular', 16)}Modifier</span><span class="btn" style="padding:0 7px">${F('copy-16-regular', 16)}</span><span class="btn" style="padding:0 7px;margin-left:auto">${F('delete-16-regular', 16)}</span></div></div>`;
  }
  return `<div class="cal">${head}<div style="position:absolute;left:0;right:0;top:${top}px;bottom:0;overflow:hidden">${grid}${lines}${evs}</div>
   <div style="position:absolute;right:1px;top:${top + 70}px;width:6px;height:360px;border-radius:3px;background:var(--strong);opacity:.5"></div>${over}</div>`;
}

function monthView(t) {
  const W = 1440 - 241 - 224 - 1, HH = 26, ch = (900 - 76 - 24 - HH) / 5, cw = W / 7;
  let h = C.month.cols.map((c, k) => `<div style="position:absolute;left:${k * cw}px;top:0;width:${cw}px;height:${HH}px;padding:5px 8px;font-size:12px;color:var(--mut);border-left:${k ? '1px solid var(--border)' : '0'}">${['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][k]}</div>`).join('');
  C.month.weeks.forEach((r, w) => r.forEach((c, k) => {
    const x = k * cw, y = HH + w * ch;
    const bg = c.today ? 'var(--acsub)' : c.state === 'locked' ? `repeating-linear-gradient(135deg,var(--off) 0 8px,var(--surface) 8px 16px)` : (c.weekend || !c.inMonth) ? 'var(--subtle)' : 'var(--surface)';
    const label = c.d === 1 ? `${c.d} ${c.m === 12 ? 'déc.' : 'janv.'}` : c.m === 11 ? `${c.d} nov.` : c.d; // first day of a month carries its name
    let items = '';
    if (c.holiday) items += `<div style="height:20px;border-radius:3px;background:var(--header);display:flex;align-items:center;gap:5px;padding:0 6px;font-size:11.5px;font-weight:600;margin-bottom:2px">${F('star-12-regular', 12, 'var(--mut)')}${c.holiday}</div>`;
    const max = 5, shown = c.items.slice(0, c.items.length > max ? max - 1 : max);
    shown.forEach(a => { const hv = t.hues[a.p]; items += `<div style="height:19px;display:flex;align-items:center;gap:5px;font-size:11.5px;white-space:nowrap;overflow:hidden;border-radius:3px;padding-left:4px;${a.ok ? `background:${tint(t, hv, 10)}` : `box-shadow:inset 0 0 0 1px ${hv}`}"><span style="width:3px;height:13px;border-radius:2px;flex:none;background:${a.ok ? hv : hatch(hv)}"></span><span class="num" style="color:var(--mut)">${C.hhmm(a.start)}</span>${a.task}</div>`; });
    if (c.items.length > max) items += `<div style="font-size:11.5px;color:var(--ac);font-weight:600;padding-left:6px">+${c.items.length - max + 1} de plus</div>`;
    const dn = c.doneMin, tot = C.cellTotals(c);
    const st = c.state === 'locked' ? F('lock-closed-12-regular', 12, 'var(--mut)') : (c.state === 'mixed' || c.state === 'open') && c.items.length ? F('circle-12-regular', 12, 'var(--warn)') : c.items.length ? F('checkmark-circle-12-filled', 12, 'var(--pos)') : '';
    h += `<div style="position:absolute;left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;border-left:${k ? '1px solid var(--border)' : '0'};border-top:1px solid var(--border);background:${bg};padding:4px 5px 0;${c.today ? 'box-shadow:inset 0 3px 0 var(--ac)' : ''}">
      <div style="display:flex;align-items:center;gap:5px;height:22px;padding:0 2px;white-space:nowrap"><span style="${c.today ? 'background:var(--ac);color:#fff;border-radius:11px;padding:0 7px;font-weight:700' : c.inMonth ? 'font-weight:600' : 'color:var(--mut)'}">${label}</span>${st}<span class="num" style="margin-left:auto;font-size:11.5px;${dn < c.due ? 'color:var(--warn)' : 'color:var(--mut)'}">${tot}</span></div>${items}</div>`;
  }));
  // holidays taken: one bar across 28–31
  const y = HH + 4 * ch + 28;
  h += `<div style="position:absolute;left:${4}px;top:${y}px;width:${4 * cw - 8}px;height:20px;border-radius:3px;background:${tint(t, t.hues[5], 22)};display:flex;align-items:center;gap:6px;padding:0 8px;font-size:11.5px;font-weight:600"><span style="width:3px;height:13px;border-radius:2px;background:${hatch(t.hues[5])}"></span>Vacances · Interne / Vacances · 4 jours</div>`;
  return `<div class="cal">${h}</div>`;
}

function screen(theme, view, opts = {}) {
  const t = TH[theme]; const multi = !!opts.multi;
  const range = view === 'month' ? 'décembre 2026' : '21 – 25 décembre 2026';
  const cbar = `<div class="cb"><h1>Calendrier</h1><span class="cmd">${F('add-16-regular', 16, 'var(--ac)')}Créer</span><span class="cmd">${F('checkmark-circle-16-regular', 16, 'var(--ac)')}Valider la semaine</span><span class="cmd dis">${F('delete-16-regular', 16, 'var(--dis)')}Supprimer</span><span class="cmd">${F('copy-16-regular', 16, 'var(--ac)')}Dupliquer</span><span style="width:1px;height:20px;background:var(--border);margin:0 4px"></span><span class="cmd">${F('panel-right-16-regular', 16, 'var(--ac)')}Détails</span><span style="flex:1"></span><span class="cmd">${F('person-16-regular', 16, 'var(--ac)')}${C.me}</span></div>`;
  const pbar = `<div class="pb"><span class="btn">${F('calendar-today-20-regular', 16)}Aujourd’hui</span><span class="ib">${F('chevron-left-16-regular', 16)}</span><span class="ib">${F('chevron-right-16-regular', 16)}</span><b style="font-size:14px;font-weight:600;display:flex;align-items:center;gap:4px">${range}${F('chevron-down-16-regular', 16, 'var(--mut)')}</b>
   <span style="margin-left:18px;color:var(--mut)">Utilisateur</span><span class="sel">${multi ? '3 personnes' : C.person}${F('chevron-down-16-regular', 16, 'var(--mut)')}</span>
   <div class="views">${['Jour', 'Semaine de travail', 'Semaine', 'Mois'].map(v => `<span class="${(view === 'month' ? v === 'Mois' : v === 'Semaine de travail') ? 'on' : ''}">${v}</span>`).join('')}</div></div>`;
  const legend = multi ? C.overlay.map((n, i) => `<span><i style="background:${t.ppl[i]}"></i>${n}</span>`).join('')
    : `<span><i style="background:${tint(t, t.hues[0])};box-shadow:inset 3px 0 0 ${t.hues[0]}"></i>Validée</span><span><i style="background:var(--surface);border:1px dashed ${t.hues[0]};box-shadow:inset 3px 0 0 ${t.hues[0]}"></i>À valider</span><span>${'Projets : '}${C.PROJECTS.map((p, i) => `<i style="background:${t.hues[i]};margin-left:8px"></i>${p}`).join(' ')}</span>`;
  const body = view === 'month' ? monthView(t) : weekView(t, opts);
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:1440px;height:900px;overflow:hidden}svg{display:block}${css(t)}</style></head><body>
  <div class="app">${sidebar()}<div class="main">${cbar}${pbar}<div class="body">${pane(t, multi, view === 'month')}${body}</div><div class="status">${legend}<span style="flex:1"></span><span><i style="background:var(--pos);border-radius:50%;width:8px;height:8px"></i>En direct</span></div></div></div></body></html>`;
}

export default {
  'week-light': () => screen('light', 'week'),
  'week-dark': () => screen('dark', 'week', { multi: true }),
  'month-light': () => screen('light', 'month'),
  'states-light': () => screen('light', 'week', { states: true }),
};
