// Final — Indie craft. Inter (open licence), Lucide icons (ISC). Natural row height 40 px.
import * as S from './d3.mjs';
import { L } from './icons.mjs';
const NAVI = { Saisie: 'pencil-line', Validation: 'list-checks', Activités: 'list', Soldes: 'scale', 'Périodes verrouillées': 'lock', Rentabilité: 'chart-line', 'Tableau de bord': 'layout-grid', Facturation: 'receipt', Comptabilité: 'refresh-cw' };
const TINT = { Saisie: '#e5533d', Validation: '#3aa76d', Activités: '#3d7be5', Soldes: '#8a63d2', 'Périodes verrouillées': '#9a9a9a', Rentabilité: '#d4932f', 'Tableau de bord': '#2fa3b5', Facturation: '#d2628f', Comptabilité: '#7a8a5a' };
const AVT = [['#fdebe7', '#c2412c'], ['#e6f3ec', '#2b7a50'], ['#e8effc', '#2f5fb3'], ['#f1ebfa', '#6c48b0'], ['#fdf3e1', '#a46b12'], ['#e4f4f6', '#21808e'], ['#fbe9f1', '#a8436f'], ['#eef0e6', '#5b6a3c'], ['#f0f0f0', '#555'], ['#e8effc', '#2f5fb3'], ['#fdebe7', '#c2412c']];
const users = [...new Set(S.rows.map(r => r.user))];
const av = u => AVT[users.indexOf(u) % AVT.length];

const css = `
.lt{--bg:#fff;--side:#fbfbfa;--ink:#1b1b1d;--mut:#8a8a8a;--mut2:#a6a6a6;--line:#efeeec;--line2:#f5f4f2;--hov:#f4f3f1;--selbg:#fbf1ee;--ac:#e5533d;--acsoft:rgba(229,83,61,.12);--ctl:#fff;--card:#fff;--shadow:0 12px 32px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.06);--inv:#1b1b1d;--invt:#fff}
.dk{--bg:#141414;--side:#181818;--ink:#ececec;--mut:#8f8f8f;--mut2:#6f6f6f;--line:#262626;--line2:#1e1e1e;--hov:#202020;--selbg:#2a1d1a;--ac:#f06b55;--acsoft:rgba(240,107,85,.18);--ctl:#1c1c1c;--card:#1c1c1c;--shadow:0 12px 32px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08);--inv:#ececec;--invt:#141414}
body{font-size:13.5px;letter-spacing:-.003em}
.lt .tg.off{background:#dddbd7}
.app{display:flex;height:900px;background:var(--bg);color:var(--ink);position:relative}
.side{width:232px;flex:none;padding:22px 14px;display:flex;flex-direction:column;background:var(--side);border-right:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:9px;padding:0 8px 22px;font-weight:600;font-size:14px}
.brand i{width:22px;height:22px;border-radius:6px;background:var(--ink);display:grid;place-items:center;color:var(--bg)}
.sh{font-size:12px;color:var(--mut2);padding:16px 8px 6px;font-weight:500}
.si{display:flex;align-items:center;gap:10px;height:30px;padding:0 8px;border-radius:7px;color:var(--ink)}
.si.on{background:var(--hov);font-weight:600}
.si .cnt{margin-left:auto;font-size:12px;color:var(--mut2);font-weight:400}
.main{flex:1;min-width:0;display:flex;flex-direction:column;padding:26px 36px 0 40px;position:relative}
.head{display:flex;align-items:flex-start;justify-content:space-between}
.head h1{font-size:30px;font-weight:700;letter-spacing:-.03em;line-height:1.1}
.head p{color:var(--mut);margin-top:6px}
.acts{display:flex;gap:6px;align-items:center}
.ib{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--mut)}
.ib.hov{background:var(--hov)}
.new{height:32px;padding:0 12px;border-radius:8px;display:flex;align-items:center;gap:6px;color:var(--bg);background:var(--ink);font-weight:500;font-size:13px}
.kbd{font-size:11px;color:var(--mut2);border:1px solid var(--line);border-radius:4px;padding:0 4px;line-height:16px}
.params{display:flex;gap:20px;margin:20px 0 8px;color:var(--mut);align-items:center}
.params b{color:var(--ink);font-weight:500;border-bottom:1px dashed var(--mut2);padding-bottom:1px}
.pill{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;border:1px solid var(--line);font-size:12.5px;color:var(--mut)}
.pill.on{border-color:transparent;background:var(--hov);color:var(--ink)}
.colh{display:flex;font-size:11.5px;color:var(--mut2);padding:12px 0 8px;border-bottom:1px solid var(--line);font-weight:500}
.dayh{display:flex;justify-content:space-between;padding:16px 0 6px;font-size:12px;color:var(--mut);font-weight:600}
.r{display:flex;align-items:center;height:40px;border-bottom:1px solid var(--line2);position:relative}
.r.sel{background:var(--selbg);border-color:transparent;margin:0 -10px;padding:0 10px;border-radius:8px}
.r.sel+.r.sel{border-top-left-radius:0;border-top-right-radius:0}
.r>div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.u{width:156px;display:flex!important;align-items:center;gap:10px;flex:none}
.avt{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:10px;font-weight:700;flex:none}
.ck{width:18px;height:18px;margin:0 3px;border-radius:50%;flex:none;display:grid;place-items:center}
.ck.on{background:var(--ac)}.ck.off{box-shadow:inset 0 0 0 1.5px var(--mut2)}
.t{width:142px;flex:none;font-weight:500}
.f{flex:1;min-width:0;color:#6b6b6b;padding-right:16px}
.dk .f{color:#a8a8a8}
.d{width:150px;flex:none;color:var(--mut2);padding-right:12px}
.st{width:52px;flex:none;color:var(--mut);text-align:right}
.du{width:58px;flex:none;text-align:right;font-weight:600}
.tot{display:flex;justify-content:space-between;align-items:baseline;padding:12px 0 16px;border-top:1px solid var(--ink);margin-top:auto}
.tot b{font-size:20px;font-weight:700;letter-spacing:-.02em}
.bar{position:absolute;left:50%;transform:translateX(-50%);bottom:66px;height:44px;border-radius:12px;background:var(--inv);color:var(--invt);display:flex;align-items:center;gap:4px;padding:0 6px 0 14px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:13px;white-space:nowrap}
.bar .b{height:32px;padding:0 10px;border-radius:8px;display:flex;align-items:center;gap:6px}
.bar .b.hl{background:rgba(255,255,255,.14)}
.dk .bar .b.hl{background:rgba(0,0,0,.1)}
.bar .k{opacity:.5;font-size:11.5px}
.det{width:400px;flex:none;border-left:1px solid var(--line);padding:26px 30px;display:flex;flex-direction:column;background:var(--bg)}
.dtop{display:flex;justify-content:space-between;align-items:center;color:var(--mut);font-size:12.5px}
.det h2{font-size:24px;font-weight:700;letter-spacing:-.025em;margin:20px 0 6px}
.tabs{display:flex;gap:20px;margin:20px 0 10px;border-bottom:1px solid var(--line);font-size:13px;color:var(--mut)}
.tabs span{padding-bottom:10px}.tabs span.on{color:var(--ink);font-weight:600;box-shadow:inset 0 -2px 0 var(--ink)}
.prop{display:flex;align-items:center;min-height:36px}
.prop .k{width:138px;color:var(--mut);display:flex;align-items:center;gap:9px;flex:none}
.prop .v{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:6px 8px;margin-left:-8px;border-radius:6px;display:flex;align-items:center;gap:6px}
.prop .v.hov{background:var(--hov)}
.tag{display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;font-size:12.5px;font-weight:500}
.note{border-radius:10px;padding:10px 12px;line-height:1.5;box-shadow:0 0 0 1px var(--ac),0 0 0 4px var(--acsoft)}
.caret{display:inline-block;width:1.5px;height:16px;background:var(--ac);vertical-align:-3px;margin-left:1px}
.tg{width:30px;height:18px;border-radius:9px;position:relative;flex:none}.tg.on{background:var(--ink)}.tg.off{background:var(--line)}
.tg i{position:absolute;top:2px;width:14px;height:14px;border-radius:50%;background:var(--bg)}.tg.on i{right:2px}.tg.off i{left:2px;background:#fff}
.btn{height:34px;padding:0 14px;border-radius:9px;display:inline-flex;align-items:center;gap:7px;font-weight:500;border:1px solid var(--line);font-size:13px;white-space:nowrap}
.btn.pri{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.btn.acc{background:var(--ac);border-color:var(--ac);color:#fff}
.btn.dis{opacity:.4}
.callout{border-radius:10px;background:var(--acsoft);padding:10px 12px;font-size:12.5px;line-height:1.5;display:flex;gap:10px}
.fld{height:34px;border-radius:8px;border:1px solid var(--line);display:flex;align-items:center;padding:0 10px;gap:8px;background:var(--ctl)}
.fld.focus{border-color:var(--ac);box-shadow:0 0 0 3px var(--acsoft)}
.fld.err{border-color:#d93a26}
.fld.dis{opacity:.45}
.pop{position:absolute;background:var(--card);border-radius:10px;box-shadow:var(--shadow);padding:5px;min-width:200px;z-index:5}
.pop div{height:30px;display:flex;align-items:center;gap:8px;padding:0 9px;border-radius:6px}
.pop div.hl{background:var(--hov)}
.sec h3{font-size:14px;font-weight:600;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px}
.sec h3 small{font-size:12.5px;color:var(--mut2);font-weight:400}
`;

function sidebar(active) {
  const cnt = { Validation: '486', Activités: S.countTxt };
  let h = `<div class="side"><div class="brand"><i>${L('clock', 14, 'currentColor', 2)}</i>Temps &amp; activités</div>`;
  for (const g of S.nav) {
    if (g.group !== 'Temps' && g.items.length) h += `<div class="sh">${g.group}</div>`;
    for (const [n] of g.items) h += `<div class="si ${n === active ? 'on' : ''}">${L(NAVI[n], 16, TINT[n], 1.8)}${n}${cnt[n] ? `<span class="cnt">${cnt[n]}</span>` : ''}</div>`;
    if (!g.items.length) h += `<div class="si" style="margin-top:14px">${L('database', 16, '#9a9a9a', 1.8)}Données de base</div>`;
  }
  return h + `<div style="margin-top:auto;display:flex;align-items:center;gap:10px;padding:0 8px"><div class="avt" style="background:var(--hov);color:var(--mut);width:26px;height:26px">NL</div><span style="font-weight:500">${S.me}</span><span style="margin-left:auto">${L('settings', 16, 'var(--mut2)', 1.7)}</span></div></div>`;
}
const header = `<div class="head"><div><h1>Activités</h1><p>${S.countTxt} activités · ${S.total} heures</p></div><div class="acts"><span class="ib">${L('search', 17, 'currentColor', 1.8)}</span><span class="kbd" style="margin-right:8px">⌘K</span><span class="new">${L('plus', 15, 'currentColor', 2.2)}Créer<span style="opacity:.5;font-size:11.5px;margin-left:4px;font-weight:400">⌘N</span></span></div></div>
 <div class="params"><span>Du <b class="num">1 novembre 2026</b></span><span>au <b class="num">25 novembre 2026</b></span><span>Grouper par <b>jour</b></span><span style="flex:1"></span><span class="pill on">Non validées ${L('x', 12, 'currentColor', 2)}</span><span class="pill">${L('plus', 12, 'currentColor', 2)}Filtre</span></div>
 <div class="colh"><div style="width:156px">Personne</div><div style="width:142px">Tâche</div><div style="flex:1">Dossier</div><div style="width:150px">Description</div><div style="width:52px;text-align:right">Début</div><div style="width:58px;text-align:right">Durée</div></div>`;

function list(selSet, flagged = -1) {
  let h = `<div class="dayh"><span>Mercredi 25 novembre</span><span class="num" style="font-weight:500">${S.countTxt === '927' ? '' : ''}</span></div>`;
  S.rows.forEach((r, i) => {
    const [bg, fg] = av(r.user); const s = selSet.has(i);
    const lead = s && selSet.size > 1 ? `<span class="ck on">${L('check', 11, '#fff', 3)}</span>` : `<span class="avt" style="background:${bg};color:${fg}">${S.initials(r.user)}</span>`;
    h += `<div class="r ${s ? 'sel' : ''}"><div class="u">${lead}${r.user}${i === flagged ? `<span style="width:6px;height:6px;border-radius:50%;background:var(--ac);flex:none"></span>` : ''}</div><div class="t">${r.task}</div><div class="f">${r.folder}</div><div class="d">${r.desc}</div><div class="st num">${r.start}</div><div class="du num">${r.dur}</div></div>`;
  });
  return `<div style="flex:1;overflow:hidden;min-height:0">${h}</div><div class="tot"><span style="color:var(--mut)">Total · ${S.countTxt} activités</span><b class="num">${S.total}</b></div>`;
}

function A() {
  const bar = `<div class="bar"><span style="font-weight:600;margin-right:8px">3 sélectionnées</span><span class="b">${L('pencil', 14, 'currentColor', 2)}Modifier <span class="k">E</span></span><span class="b">${L('trash-2', 14, 'currentColor', 2)}Supprimer <span class="k">⌫</span></span><span class="b hl">${L('badge-check', 14, 'currentColor', 2)}Valider <span class="k">V</span></span><span class="b">${L('x', 14, 'currentColor', 2)}</span></div>`;
  return S.page(css, `<div class="app lt">${sidebar('Activités')}<div class="main">${header}${list(new Set(S.picked))}${bar}</div></div>`);
}

function D() {
  const s = S.sel; const [bg, fg] = av(s.user);
  const det = `<div class="det"><div class="dtop"><span style="display:flex;align-items:center;gap:6px">${L('list', 15, 'var(--mut2)', 1.8)}Activités ${L('chevron-right', 12, 'var(--mut2)', 2)} ${s.date}</span><span style="display:flex;gap:2px"><span class="ib">${L('copy', 16, 'currentColor', 1.7)}</span><span class="ib">${L('trash-2', 16, 'currentColor', 1.7)}</span><span class="ib">${L('x', 16, 'currentColor', 1.7)}</span></span></div>
   <h2>${s.desc}</h2><div style="color:var(--mut)">Mercredi 25 novembre, de ${s.start} à ${S.end}</div>
   <div class="tabs"><span class="on">Détails</span><span>Frais</span><span>Classes d’heures</span><span>Historique</span></div>
   <div class="prop"><span class="k">${L('user-round', 15, 'var(--mut2)', 1.7)}Utilisateur</span><span class="v"><span class="avt" style="background:${bg};color:${fg};width:20px;height:20px;font-size:9px">${S.initials(s.user)}</span>${s.user}${L('chevrons-up-down', 13, 'var(--mut2)', 1.8)}</span></div>
   <div class="prop"><span class="k">${L('calendar-days', 15, 'var(--mut2)', 1.7)}Date</span><span class="v num">${s.date}</span></div>
   <div class="prop"><span class="k">${L('clock-3', 15, 'var(--mut2)', 1.7)}Horaire</span><span class="v num">${s.start} → ${S.end} · <b style="font-weight:600">${s.dur}</b></span></div>
   <div class="prop"><span class="k">${L('receipt', 15, 'var(--mut2)', 1.7)}Durée facturée</span><span class="v num hov">${s.dur}</span></div>
   <div class="prop"><span class="k">${L('folder', 15, 'var(--mut2)', 1.7)}Dossier</span><span class="v">${s.folder}</span></div>
   <div class="prop"><span class="k">${L('tag', 15, 'var(--mut2)', 1.7)}Tâche</span><span class="v"><span class="tag" style="background:#e8effc;color:#2f5fb3">${s.task}</span></span></div>
   <div class="prop"><span class="k">${L('circle-check', 15, 'var(--mut2)', 1.7)}Facturable</span><span class="v"><span class="tg on"><i></i></span></span></div>
   <div style="font-size:12px;color:var(--mut2);margin:12px 0 6px;font-weight:500">Description</div>
   <div class="note">${s.desc}<span class="caret"></span></div>
   <div class="callout" style="margin-top:16px">${L('circle-alert', 16, 'var(--ac)', 2)}<div><b style="font-weight:600">${S.refused.msg.replace(' Conditions non remplies :', '')}</b><div style="color:var(--mut)">Condition non remplie : ${S.refused.conds[0].toLowerCase()}.</div></div></div>
   <div style="margin-top:auto;display:flex;gap:8px"><span class="btn">Annuler</span><span class="btn" style="margin-left:auto">${L('badge-check', 15, 'currentColor', 1.8)}Valider</span><span class="btn pri">Enregistrer</span></div></div>`;
  return S.page(css, `<div class="app lt">${sidebar('Activités')}<div class="main">${header.replace('<div style="width:150px">Description</div>', '<div style="width:150px;display:none"></div>')}${list(new Set([S.open]), S.open).replace(/<div class="d">[^<]*<\/div>/g, '')}</div>${det}</div>`);
}

function B() {
  const INK = '#1b1b1d', AC = '#e5533d';
  const kc = [INK, '#bdbdbd', AC];
  const prog = S.progress.map(([n, a, b, x, y]) => { const over = x > y; return `<div style="display:flex;align-items:center;gap:10px;font-size:12.5px;height:24px"><span style="width:170px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none">${n}</span><span style="flex:1;height:3px;background:#f0efed;border-radius:2px;position:relative"><span style="position:absolute;left:0;top:0;height:3px;border-radius:2px;width:${Math.min(x, y) / 1.9}%;background:${INK}"></span>${over ? `<span style="position:absolute;top:0;height:3px;left:${y / 1.9}%;width:${(x - y) / 1.9}%;background:${AC}"></span>` : ''}</span><span class="num" style="width:104px;flex:none;white-space:nowrap;text-align:right;color:${over ? AC : '#6b6b6b'}">${a} / ${b}</span></div>`; }).join('');
  const body = `<div class="main"><div class="head"><div><h1>Tableau de bord</h1><p>1 janvier – 25 novembre 2026 · ${S.me}</p></div><div class="params" style="margin:0;gap:18px"><span>Période <b>année 2026</b></span><span>Personne <b>${S.me}</b></span><span class="ib">${L('share', 17, 'currentColor', 1.8)}</span></div></div>
   <div style="display:flex;margin:24px 0 26px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)">${S.tiles.map((t, i) => `<div style="flex:1;padding:16px 0 16px ${i ? 24 : 0}px;${i ? 'border-left:1px solid var(--line)' : ''}"><div style="font-size:12.5px;color:var(--mut);font-weight:500">${t.label}</div><div class="num" style="font-size:46px;font-weight:300;letter-spacing:-.04em;line-height:1.05;margin-top:4px">${t.value}</div><div style="font-size:12.5px;color:var(--mut2)">${t.sub}</div></div>`).join('')}</div>
   <div style="display:flex;gap:52px"><div class="sec" style="flex:1"><h3>Heures faites et dues, par semaine<span style="display:flex;gap:16px;font-size:12px;color:var(--mut);font-weight:400"><span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:2px;background:#d6d5d2"></i>Fait</span><span style="color:${AC}">— À faire</span></span></h3>
     ${S.weeklyBars({ w: 790, h: 250, done: '#d6d5d2', due: AC, grid: '#f2f1ef', label: '#a6a6a6', mode: 'thin', radius: 1.5, lineW: 1.5, highlightLast: INK, yTicks: [0, 25, 50] })}</div>
    <div class="sec" style="width:280px"><h3>Genre de tâche<small>2026</small></h3><div style="display:flex;flex-direction:column;align-items:center;gap:14px">${S.donut({ size: 150, thick: 9, colors: kc, track: '#f2f1ef', gapDeg: 3, center: S.kindsTotal, centerSub: 'heures', centerColor: INK, subColor: '#a6a6a6', centerSize: 18, centerWeight: 600 })}
     <div style="width:100%">${S.kinds.map((k, i) => `<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line);font-size:13px"><span style="display:flex;align-items:center;gap:8px"><i style="width:8px;height:8px;border-radius:50%;background:${kc[i]}"></i>${k.name}</span><b class="num" style="font-weight:600">${k.pct} %</b></div>`).join('')}</div></div></div></div>
   <div style="display:flex;gap:52px;margin-top:22px"><div class="sec" style="flex:1;min-width:0"><h3>Heures par jour<small>déc. 2025 – nov. 2026</small></h3>${S.heatmap({ cell: 9.4, gap: 2.4, radius: 2, scale: ['#f2f1ef', '#dcdad6', '#b5b2ad', '#7d7a75', '#3f3d3a', INK], label: '#a6a6a6', font: 10.5 })}</div>
    <div class="sec" style="width:440px;flex:none"><h3>Estimé / passé par dossier<small>h</small></h3>${prog}</div></div></div>`;
  return S.page(css, `<div class="app lt">${sidebar('Tableau de bord')}${body}</div>`);
}

function E() {
  const w = S.week;
  const strip = `<div style="display:flex;gap:0;margin:22px 0 4px;border-bottom:1px solid var(--line)">${w.days.map(([d, dt, a, b, f], i) => `<div style="flex:1;padding:0 0 12px;${i === w.active ? 'box-shadow:inset 0 -2px 0 var(--ink)' : ''}"><div style="font-size:12px;color:${i === w.active ? 'var(--ink)' : 'var(--mut)'};font-weight:${i === w.active ? 600 : 500}">${d} ${dt}</div><div class="num" style="font-size:15px;margin-top:2px"><b style="font-weight:600">${a}</b> <span style="color:var(--mut2)">/ ${b}</span></div><div style="height:2px;margin-top:6px;margin-right:18px;background:var(--line)"><div style="height:2px;width:${f * 100}%;background:${f >= 1 ? '#3aa76d' : 'var(--ink)'}"></div></div></div>`).join('')}</div>`;
  const cols = [['Début', 64, 'r'], ['Durée', 60, 'r'], ['Fin', 56, 'r'], ['Dossier', 300], ['Tâche', 170], ['Facturée', 76, 'r'], ['Description', 0], ['', 30, 'c'], ['Montant', 84, 'r']];
  const cell = (val, [_, wd, al], st = '') => `<div style="${wd ? `width:${wd}px;flex:none` : 'flex:1;min-width:0'};padding:0 8px;text-align:${al === 'r' ? 'right' : al === 'c' ? 'center' : 'left'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${st}" class="${al === 'r' ? 'num' : ''}">${val}</div>`;
  const hdr = `<div class="colh" style="padding-left:0">${cols.map(c => cell(c[0], c)).join('')}</div>`;
  const lines = S.entry.map(e => `<div class="r">${[e.start, e.dur, e.end, e.folder, `<span style="font-weight:500">${e.task}</span>`, e.billed, `<span style="color:var(--mut)">${e.desc}</span>`, e.state ? `<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#d4932f"></span>` : '', e.amount].map((x, k) => cell(x, cols[k])).join('')}</div>`).join('');
  const nl = `<div class="r" style="height:44px">${cell(`<span class="fld focus num" style="height:30px;justify-content:flex-end;padding:0 6px">17:15<span class="caret"></span></span>`, cols[0], 'padding:0 2px')}${cell('<span style="color:var(--mut2)">h:mm</span>', cols[1])}${cell('', cols[2])}${cell('<span style="color:var(--mut2)">Dossier…</span>', cols[3])}${cell('<span style="color:var(--mut2)">Tâche…</span>', cols[4])}${cols.slice(5).map(c => cell('', c)).join('')}</div>`;
  const foot = `<div class="tot" style="align-items:center;gap:26px;justify-content:flex-start"><span style="color:var(--mut)">Jour <b class="num" style="font-size:16px;color:var(--ink)">${S.entryFoot.day[0]}</b> / ${S.entryFoot.day[1]}</span><span style="color:var(--mut)">Semaine <b class="num" style="font-size:16px;color:var(--ink)">${S.entryFoot.week[0]}</b> / ${S.entryFoot.week[1]}</span><span style="color:var(--mut)">Solde <b class="num" style="font-size:16px;color:var(--ac)">${S.entryFoot.balance}</b></span><span style="flex:1"></span><span style="font-size:12px;color:var(--mut2)">${S.entryKeys}</span></div>`;
  const head = `<div class="head"><div><h1>Saisie</h1><p>${w.label} · ${w.span}</p></div><div class="acts"><span class="ib">${L('chevron-left', 17, 'currentColor', 1.8)}</span><span class="ib">${L('chevron-right', 17, 'currentColor', 1.8)}</span><span class="btn" style="height:32px">Aujourd’hui</span><span class="params" style="margin:0 10px">Pour <b>${S.me}</b></span><span class="ib">${L('copy', 17, 'currentColor', 1.8)}</span><span class="ib">${L('panel-right', 17, 'currentColor', 1.8)}</span></div></div>`;
  return S.page(css, `<div class="app lt">${sidebar('Saisie')}<div class="main">${head}${strip}${hdr}${lines}${nl}<div style="flex:1"></div>${foot}</div></div>`);
}

function half(cls, title) {
  const sec = (t, b, st = '') => `<div style="${st}"><div style="font-size:12px;color:var(--mut2);font-weight:500;margin-bottom:10px">${t}</div>${b}</div>`;
  const fields = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${[['', 'Suivi des tickets'], ['focus', 'Suivi des tickets<span class="caret"></span>'], ['err', '<span class="num">25:90</span>'], ['dis', 'Verrouillé']].map(([c, t]) => `<div><div class="fld ${c}">${t}</div>${c === 'err' ? `<div style="font-size:11.5px;color:#d93a26;margin-top:4px">Heure invalide (hh:mm)</div>` : ''}</div>`).join('')}</div>`;
  const select = `<div style="position:relative;height:186px"><div class="fld" style="width:210px;justify-content:space-between">Réunion client${L('chevrons-up-down', 14, 'var(--mut2)', 1.8)}</div>
   <div class="pop" style="top:40px;left:0;width:230px"><div style="color:var(--mut2);font-size:12px;height:26px">${L('search', 13, 'currentColor', 1.8)}Chercher une tâche…</div><div>Revue de code</div><div class="hl">Réunion client<span style="margin-left:auto">${L('check', 14, 'currentColor', 2)}</span></div><div>Veille technique</div><div>Paramétrage</div></div></div>`;
  const buttons = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="btn pri">Enregistrer</span><span class="btn">Annuler</span><span class="btn dis">Inactif</span><span class="btn" style="padding:0 8px">${L('trash-2', 15, 'currentColor', 1.8)}</span><span class="btn" style="box-shadow:0 0 0 3px var(--acsoft);border-color:var(--ac)">Focus</span></div>`;
  const bools = `<div style="display:flex;flex-direction:column;gap:12px"><div style="display:flex;align-items:center;gap:10px"><span class="tg on"><i></i></span>Facturable</div><div style="display:flex;align-items:center;gap:10px"><span class="tg off"><i></i></span>Hors horaire</div><div style="display:flex;align-items:center;gap:10px"><span class="ck on" style="border-radius:4px">${L('check', 11, '#fff', 3)}</span>Sélection de ligne</div></div>`;
  const tabs = `<div class="tabs" style="margin:0;width:330px"><span class="on">Détails</span><span>Frais</span><span>Classes d’heures</span><span>Historique</span></div>`;
  const filt = `<div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill on">Non validées ${L('x', 12, 'currentColor', 2)}</span><span class="pill on">Personne : Anne Muller ${L('x', 12, 'currentColor', 2)}</span><span class="pill">${L('plus', 12, 'currentColor', 2)}Filtre</span></div>`;
  const dialog = `<div style="width:310px;background:var(--card);border-radius:14px;box-shadow:var(--shadow);padding:20px"><b style="font-size:15px">Supprimer 3 activités ?</b><p style="color:var(--mut);margin:8px 0 18px;line-height:1.5">Cette action est définitive.</p><div style="display:flex;gap:8px;justify-content:flex-end"><span class="btn">Annuler</span><span class="btn acc">Supprimer</span></div></div>`;
  const toast = `<div style="display:inline-flex;align-items:center;gap:10px;height:40px;padding:0 8px 0 14px;border-radius:10px;background:var(--inv);color:var(--invt);font-size:13px">${L('check', 15, 'currentColor', 2.2)}3 activités validées<span style="opacity:.6;margin-left:10px">Annuler ⌘Z</span></div>
   <div style="display:flex;align-items:flex-start;gap:16px;margin-top:22px"><div style="position:relative"><span class="ib" style="border:1px solid var(--line)">${L('pencil', 16, 'currentColor', 1.8)}</span><span style="position:absolute;left:-4px;top:38px;background:var(--inv);color:var(--invt);font-size:11.5px;border-radius:6px;padding:3px 7px;white-space:nowrap">Modifier <span style="opacity:.55">E</span></span></div>
    <div style="display:flex;gap:14px;margin-left:30px;color:var(--mut)">${['plus', 'pencil', 'trash-2', 'badge-check', 'calendar-days', 'search', 'folder', 'tag'].map(n => L(n, 18, 'currentColor', 1.75)).join('')}</div></div>`;
  return `<div class="${cls}" style="width:720px;height:900px;background:var(--bg);color:var(--ink);padding:24px 28px;display:grid;grid-template-columns:1fr 1fr;gap:28px 26px;align-content:start;${cls === 'dk' ? '' : 'border-right:1px solid var(--line)'}">
   <div style="grid-column:span 2;font-size:18px;font-weight:700;letter-spacing:-.02em">${title}</div>
   ${sec('Champ texte', fields, 'grid-column:span 2')}${sec('Liste avec recherche (ouverte)', select)}${sec('Boutons · interrupteurs', buttons + '<div style="height:18px"></div>' + bools)}
   ${sec('Onglets', tabs)}${sec('Filtres', filt)}${sec('Dialogue', dialog)}${sec('Toast · info-bulle · icônes (Lucide)', toast)}</div>`;
}
function K() { return S.page(css, `<div style="display:flex">${half('lt', 'Clair')}${half('dk', 'Sombre')}</div>`); }
export default { A, D, B, E, K };
