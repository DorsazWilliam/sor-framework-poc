// Final — Mac native (web). Font: system stack (renders as Segoe UI on this Windows machine). Icons: Tabler (MIT), stroke 1.5.
import * as S from './d3.mjs';
import { T } from './icons.mjs';
const FONT = `-apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`;
const NAVI = { Saisie: 'edit', Validation: 'square-check', Activités: 'list-details', Soldes: 'scale', 'Périodes verrouillées': 'lock', Rentabilité: 'chart-line', 'Tableau de bord': 'layout-dashboard', Facturation: 'file-invoice', Comptabilité: 'refresh' };

const vars = `
.lt{--bg:#fff;--side:#f0f0f2;--line:#dcdce0;--line2:#e7e7ea;--text:#1d1d1f;--mut:#6e6e73;--mut2:#8e8e93;--zebra:#f4f4f6;--ac:#0a6cf0;--sel:#0a63d8;--ctl:#fff;--ctlb:rgba(0,0,0,.2);--tb:#fafafa;--scope:#f5f5f7;--hov:rgba(0,0,0,.06);--sidesel:rgba(0,0,0,.08);--warn:#e8a200;--err:#d92f26;--menu:rgba(250,250,252,.98);--shadow:0 10px 30px rgba(0,0,0,.18),0 0 0 .5px rgba(0,0,0,.18)}
.dk{--bg:#1e1e1f;--side:#28282a;--line:#3a3a3d;--line2:#2f2f32;--text:#f2f2f4;--mut:#a1a1a6;--mut2:#8e8e93;--zebra:#242426;--ac:#0a84ff;--sel:#0a5cc4;--ctl:#3a3a3d;--ctlb:rgba(255,255,255,.24);--tb:#2a2a2c;--scope:#262628;--hov:rgba(255,255,255,.08);--sidesel:rgba(255,255,255,.1);--warn:#ffcc00;--err:#ff6961;--menu:rgba(44,44,46,.98);--shadow:0 10px 30px rgba(0,0,0,.5),0 0 0 .5px rgba(255,255,255,.14)}`;
const css = `${vars}
body{font-family:${FONT}!important;font-feature-settings:normal!important;font-size:13px}
.app{display:flex;height:900px;background:var(--bg);color:var(--text)}
.num{font-variant-numeric:tabular-nums}
.side{width:220px;flex:none;background:var(--side);border-right:1px solid var(--line);padding:0 10px;display:flex;flex-direction:column}
.brand{display:flex;gap:9px;height:52px;align-items:center;padding:0 4px 0 8px;font-size:13px;font-weight:600}
.brand .lg{width:22px;height:22px;border-radius:6px;background:var(--text);display:grid;place-items:center;color:var(--bg)}
.brand small{display:block;font-size:11px;font-weight:400;color:var(--mut)}
.sh{font-size:11px;font-weight:600;color:var(--mut2);padding:12px 8px 4px;display:flex;justify-content:space-between;align-items:center}
.si{display:flex;align-items:center;gap:8px;height:28px;padding:0 8px;border-radius:6px;font-size:13px}
.si.on{background:var(--sidesel);font-weight:600}
.sfoot{margin-top:auto;display:flex;align-items:center;gap:9px;padding:12px 8px 14px;border-top:1px solid var(--line)}
.av{width:24px;height:24px;border-radius:50%;background:#8e8e93;color:#fff;font-size:10px;font-weight:600;display:grid;place-items:center}
.main{flex:1;display:flex;flex-direction:column;min-width:0;position:relative}
.tb{height:52px;flex:none;display:flex;align-items:center;padding:0 12px 0 16px;gap:6px;border-bottom:1px solid var(--line);background:var(--tb)}
.ttl{display:flex;flex-direction:column;line-height:1.2;margin-right:auto}
.ttl b{font-size:15px;font-weight:700}
.ttl span{font-size:11px;color:var(--mut)}
.tbtn{height:28px;padding:0 8px;display:flex;align-items:center;gap:5px;border-radius:6px;color:var(--text);font-size:13px}
.tbtn.hov{background:var(--hov)}
.tbtn.dis{color:var(--mut2);opacity:.55}
.tsep{width:1px;height:20px;background:var(--line);margin:0 4px}
.search{width:200px;height:28px;border-radius:7px;background:var(--hov);display:flex;align-items:center;gap:6px;padding:0 8px;color:var(--mut);font-size:13px;margin-left:6px}
.scope{height:38px;flex:none;display:flex;align-items:center;gap:8px;padding:0 16px;border-bottom:1px solid var(--line);background:var(--scope);font-size:12px}
.seg{display:inline-flex;background:var(--hov);border-radius:7px;padding:2px}
.seg span{padding:0 11px;height:20px;display:flex;align-items:center;border-radius:5px;font-size:12px}
.seg span.on{background:var(--ctl);box-shadow:0 1px 2px rgba(0,0,0,.2),0 0 0 .5px var(--ctlb);font-weight:600}
.ctl{height:22px;display:inline-flex;align-items:center;gap:6px;border-radius:5px;background:var(--ctl);box-shadow:0 0 0 .5px var(--ctlb),0 .5px 1.5px rgba(0,0,0,.12);padding:0 4px 0 8px;font-size:12.5px;white-space:nowrap}
.pop .ar{width:16px;height:16px;border-radius:4px;background:var(--ac);display:grid;place-items:center;color:#fff}
.tf{height:22px;background:var(--ctl);border-radius:5px;box-shadow:0 0 0 .5px var(--ctlb),inset 0 .5px 1px rgba(0,0,0,.06);display:flex;align-items:center;padding:0 7px;font-size:12.5px;white-space:nowrap;overflow:hidden}
.tf.focus{box-shadow:0 0 0 .5px var(--ac),0 0 0 3.5px color-mix(in srgb,var(--ac) 40%,transparent)}
.tf.err{box-shadow:0 0 0 1px var(--err),0 0 0 3.5px color-mix(in srgb,var(--err) 25%,transparent)}
.tf.dis{opacity:.45}
.caret{display:inline-block;width:1px;height:14px;background:var(--text);margin-left:1px}
.body{flex:1;display:flex;min-height:0}
.tbl{flex:1;display:flex;flex-direction:column;min-width:0}
.hdr,.row,.frow{display:flex;align-items:center;flex:none}
.hdr{height:25px;border-bottom:1px solid var(--line2);font-size:11.5px;color:var(--mut);font-weight:600;background:var(--bg)}
.hdr>div{height:100%;display:flex;align-items:center;gap:3px;padding:0 8px;position:relative}
.hdr>div+div:before{content:'';position:absolute;left:0;top:6px;bottom:6px;width:1px;background:var(--line2)}
.frow{height:26px;border-bottom:1px solid var(--line2);padding:0 0 0 4px;gap:4px}
.frow>div{height:18px;border-radius:5px;background:var(--hov);font-size:11px;color:var(--mut2);display:flex;align-items:center;gap:4px;padding:0 6px;margin:0 2px}
.row{height:24px}
.row>div{padding:0 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row:nth-child(even){background:var(--zebra)}
.row.sel{background:var(--sel);color:#fff}
.row.sel .m{color:rgba(255,255,255,.85)}
.row.sel.top{border-radius:6px 6px 0 0}.row.sel.bot{border-radius:0 0 6px 6px}.row.sel.one{border-radius:6px}
.row.sel{margin:0 6px}.row.sel>div:first-child{padding-left:12px}
.m{color:var(--mut)}
.c1{width:136px;padding-left:18px!important;flex:none}.c2{width:86px;flex:none}.c3{width:56px;text-align:right;flex:none}.c4{width:56px;text-align:right;flex:none}.c5{width:262px;flex:none}.c6{width:134px;flex:none}.c7{flex:1;min-width:0}
.tot{height:26px;flex:none;display:flex;align-items:center;border-top:1px solid var(--line);font-weight:600}
.status{height:24px;flex:none;border-top:1px solid var(--line);background:var(--scope);display:flex;align-items:center;padding:0 14px;font-size:11px;color:var(--mut);gap:12px}
.insp{width:320px;flex:none;border-left:1px solid var(--line);background:var(--scope);display:flex;flex-direction:column}
.ih{padding:12px 16px;border-bottom:1px solid var(--line)}
.ih b{font-size:14px;display:block}.ih span{font-size:11.5px;color:var(--mut)}
.form{padding:14px 16px 0;display:grid;grid-template-columns:104px minmax(0,1fr);row-gap:9px;column-gap:10px;align-items:center;font-size:12.5px}
.form label{text-align:right;color:var(--mut)}
.cb{width:14px;height:14px;border-radius:4px;display:grid;place-items:center;flex:none}
.cb.on{background:var(--ac)}.cb.off{background:var(--ctl);box-shadow:0 0 0 .5px var(--ctlb),inset 0 .5px 1px rgba(0,0,0,.1)}
.sw{width:26px;height:15px;border-radius:8px;position:relative;flex:none}.sw.on{background:var(--ac)}.sw.off{background:var(--hov);box-shadow:inset 0 0 0 .5px var(--ctlb)}
.sw i{position:absolute;top:1.5px;width:12px;height:12px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3)}.sw.on i{right:1.5px}.sw.off i{left:1.5px}
.pb{height:22px;padding:0 14px;border-radius:5px;background:var(--ctl);box-shadow:0 0 0 .5px var(--ctlb),0 .5px 1.5px rgba(0,0,0,.12);display:inline-flex;align-items:center;gap:6px;font-size:12.5px;white-space:nowrap}
.pb.def{background:var(--ac);color:#fff;box-shadow:0 .5px 1.5px rgba(0,0,0,.25)}
.pb.dis{opacity:.45}
.pb.ring{box-shadow:0 0 0 .5px var(--ctlb),0 0 0 3.5px color-mix(in srgb,var(--ac) 45%,transparent)}
.ifoot{margin-top:auto;padding:12px 16px;display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--line)}
.flag{color:var(--warn)}
.sheet{position:absolute;left:50%;transform:translateX(-50%);top:52px;width:380px;background:var(--menu);border-radius:0 0 12px 12px;box-shadow:var(--shadow);padding:18px 20px 16px;display:flex;gap:14px;z-index:10}
.sheet b{display:block;font-size:13px;margin-bottom:6px}
.sheet p{font-size:12px;color:var(--mut);line-height:1.45}
.menu{position:absolute;background:var(--menu);border-radius:8px;box-shadow:var(--shadow);padding:5px;font-size:13px;z-index:10;min-width:180px}
.menu div{height:22px;display:flex;align-items:center;gap:6px;padding:0 8px;border-radius:4px}
.menu div.hl{background:var(--ac);color:#fff}
.menu hr{border:0;border-top:1px solid var(--line);margin:4px 6px}
.tip{position:absolute;background:var(--menu);border-radius:5px;padding:3px 7px;font-size:11.5px;box-shadow:0 2px 8px rgba(0,0,0,.18),0 0 0 .5px var(--ctlb);z-index:11}
/* dashboard */
.dash{flex:1;padding:16px 18px;display:grid;grid-template-columns:repeat(12,1fr);grid-auto-rows:min-content;gap:12px;overflow:hidden}
.card{border:1px solid var(--line2);border-radius:10px;background:var(--bg);padding:12px 14px}
.card h3{font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.card h3 small{font-weight:400;color:var(--mut);font-size:11.5px}
.leg{display:flex;gap:12px;font-size:11.5px;color:var(--mut);font-weight:400}
.leg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}
`;

function sidebar(active) {
  let h = `<div class="side"><div class="brand"><span class="lg">${T('clock', 14, 'currentColor', 2)}</span><span style="line-height:1.15">Temps &amp; activités<small>Espace principal</small></span><span style="margin-left:auto">${T('layout-sidebar', 17, 'var(--mut)')}</span></div>`;
  for (const g of S.nav) {
    h += `<div class="sh"><span>${g.group}</span>${g.items.length ? '' : T('chevron-right', 12, 'var(--mut2)', 2)}</div>`;
    for (const [n] of g.items) h += `<div class="si ${n === active ? 'on' : ''}">${T(NAVI[n], 16, 'var(--ac)')}${n}</div>`;
  }
  return h + `<div class="sfoot"><div class="av">NL</div><div style="line-height:1.2"><div style="font-weight:500">${S.me}</div><div style="font-size:11px;color:var(--mut)">Administrateur</div></div></div></div>`;
}
const toolbar = (title, sub, items) => `<div class="tb"><div class="ttl"><b>${title}</b><span>${sub}</span></div>${items}<div class="search">${T('search', 14, 'var(--mut)')}Rechercher<span style="margin-left:auto;font-size:11px;color:var(--mut2)">⌘K</span></div></div>`;
const ud = () => `<span class="ar">${T('selector', 12, '#fff', 2)}</span>`;
const scope = `<div class="scope"><div class="seg"><span>Jour</span><span>Semaine</span><span>Mois</span><span class="on">Période</span></div>
 <span style="margin-left:6px">Du</span><span class="ctl num">${S.range.from}${T('selector', 12, 'var(--mut)')}</span><span>au</span><span class="ctl num">${S.range.to}${T('selector', 12, 'var(--mut)')}</span>
 <span style="margin-left:10px">Grouper par</span><span class="ctl pop">Aucun${ud()}</span><span style="flex:1"></span><span style="color:var(--mut)">Vue</span><span class="ctl pop">Standard${ud()}</span></div>`;
const cmds = (hov) => `<div class="tbtn">${T('plus', 16)}Créer</div><div class="tbtn ${hov === 'mod' ? 'hov' : ''}">${T('pencil', 16)}Modifier</div><div class="tbtn">${T('trash', 16)}Supprimer</div><div class="tsep"></div><div class="tbtn ${hov === 'val' ? 'hov' : ''}">${T('rosette-discount-check', 16)}Valider</div><div class="tbtn dis">${T('arrow-back-up', 16)}Annuler la validation</div><div class="tbtn" style="padding:0 6px">${T('layout-sidebar-right', 17, 'var(--ac)')}</div>`;

function table(selSet, { flagged = -1, nrows = 30 } = {}) {
  const hdr = `<div class="hdr"><div class="c1">Utilisateur</div><div class="c2">Date${T('chevron-down', 11, 'var(--mut)', 2)}</div><div class="c3" style="justify-content:flex-end">Début</div><div class="c4" style="justify-content:flex-end">Durée</div><div class="c5">Dossier</div><div class="c6">Tâche</div><div class="c7">Description</div></div>
   <div class="frow">${[136, 86, 56, 56, 262, 134].map(w => `<div style="width:${w - 4}px">${T('filter', 10, 'var(--mut2)')}Filtrer</div>`).join('')}<div style="flex:1">${T('filter', 10, 'var(--mut2)')}Filtrer</div></div>`;
  let rows = '';
  S.rows.slice(0, nrows).forEach((r, i) => {
    const sel = selSet.has(i), pv = selSet.has(i - 1), nx = selSet.has(i + 1);
    const shape = sel ? (!pv && !nx ? 'one' : !pv ? 'top' : !nx ? 'bot' : '') : '';
    rows += `<div class="row ${sel ? 'sel ' + shape : ''}"><div class="c1" style="display:flex;align-items:center;gap:5px">${i === flagged ? `<span class="flag">${T('alert-triangle', 13, sel ? '#ffd60a' : 'var(--warn)', 2)}</span>` : ''}${r.user}</div><div class="c2 num m">${r.date}</div><div class="c3 num">${r.start}</div><div class="c4 num">${r.dur}</div><div class="c5">${r.folder}</div><div class="c6">${r.task}</div><div class="c7 m">${r.desc}</div></div>`;
  });
  return `<div class="tbl">${hdr}<div style="flex:1;overflow:hidden">${rows}</div><div class="tot"><div class="c1">Total</div><div class="c2 m" style="font-weight:400">${S.countTxt} lignes</div><div class="num" style="width:112px;text-align:right;padding:0 8px;flex:none">${S.total}</div></div></div>`;
}

function A() {
  return S.page(css, `<div class="app lt">${sidebar('Activités')}<div class="main">${toolbar('Activités', `${S.countTxt} activités · 01.11.–25.11.2026`, cmds('mod'))}${scope}
  <div class="body">${table(new Set(S.picked))}</div><div class="status"><span>${S.countTxt} activités, 3 sélectionnées</span><span style="flex:1"></span><span style="color:#28a745">●</span>En direct</div></div></div>`);
}

function detailForm(s) {
  return `<div class="insp"><div class="ih" style="display:flex;justify-content:space-between;align-items:flex-start"><div><b>${s.desc}</b><span>${s.user} · mercredi ${s.date}</span></div>${T('x', 15, 'var(--mut)')}</div>
  <div style="padding:12px 16px 0"><div class="seg" style="display:flex"><span class="on" style="flex:1;justify-content:center">Détails</span><span style="flex:1;justify-content:center">Frais</span><span style="flex:1;justify-content:center">Classes</span><span style="flex:1;justify-content:center">Historique</span></div></div>
  <div class="form">
   <label>Utilisateur</label><span class="ctl pop" style="justify-content:space-between">${s.user}${ud()}</span>
   <label>Date</label><span class="ctl num" style="width:122px;justify-content:space-between">${s.date}${T('calendar', 13, 'var(--mut)')}</span>
   <label>Début</label><div style="display:flex;gap:8px;align-items:center"><div class="tf num" style="width:70px;justify-content:flex-end">${s.start}</div><span class="m" style="font-size:11.5px">fin ${S.end}</span></div>
   <label>Durée</label><div class="tf num" style="width:70px;justify-content:flex-end">${s.dur}</div>
   <label>Durée facturée</label><div class="tf num" style="width:70px;justify-content:flex-end">${s.dur}</div>
   <label>Dossier</label><span class="ctl pop" style="justify-content:space-between;overflow:hidden"><span style="overflow:hidden;text-overflow:ellipsis">${s.folder}</span>${ud()}</span>
   <label>Tâche</label><span class="ctl pop" style="justify-content:space-between">${s.task}${ud()}</span>
   <label style="align-self:start;padding-top:4px">Description</label><div class="tf focus" style="height:48px;align-items:flex-start;padding-top:4px">${s.desc}<span class="caret"></span></div>
   <label></label><div style="display:flex;align-items:center;gap:7px"><span class="cb on">${T('check', 11, '#fff', 3)}</span>Facturable</div>
  </div>
  <div style="padding:12px 16px 0;font-size:11px;color:var(--mut);line-height:1.6">Créée le 25.11.2026 par Anne Muller · non validée</div>
  <div class="ifoot"><span class="pb">Annuler</span><span class="pb def">Enregistrer</span></div></div>`;
}

function D() {
  const s = S.sel;
  const sheet = `<div class="sheet"><span style="flex:none;margin-top:2px">${T('alert-triangle', 34, 'var(--warn)', 1.6)}</span><div style="flex:1"><b>${S.refused.msg.replace(' Conditions non remplies :', '')}</b><p>Conditions non remplies :<br>• ${S.refused.conds[0]}</p><div style="display:flex;justify-content:flex-end;margin-top:14px"><span class="pb def">OK</span></div></div></div>`;
  return S.page(css, `<div class="app lt">${sidebar('Activités')}<div class="main">${toolbar('Activités', `${S.countTxt} activités · 01.11.–25.11.2026`, cmds('val'))}${scope}
  <div class="body">${table(new Set([S.open]), { flagged: S.open })}${detailForm(s)}</div><div class="status"><span>${S.countTxt} activités, 1 sélectionnée</span><span style="flex:1"></span><span style="color:#28a745">●</span>En direct</div>${sheet}</div></div>`);
}

function B() {
  const AC = '#0a6cf0';
  const items = `<div class="seg" style="margin-right:6px"><span>Mois</span><span>Trimestre</span><span class="on">Année</span></div><span class="ctl pop" style="height:24px">${T('user', 13, 'var(--mut)')}${S.me}${ud()}</span><div class="tsep"></div><div class="tbtn">${T('share', 16)}</div>`;
  const tile = (t, ic, c) => `<div class="card" style="grid-column:span 4;display:flex;align-items:center;gap:12px;padding:14px 16px"><span style="width:34px;height:34px;border-radius:8px;background:${c};display:grid;place-items:center">${T(ic, 19, '#fff', 1.8)}</span><div><div style="font-size:12px;color:var(--mut)">${t.label}</div><div class="num" style="font-size:24px;font-weight:600;line-height:1.15">${t.value}</div></div><div style="margin-left:auto;align-self:flex-end;font-size:11.5px;color:var(--mut)">${t.sub}</div></div>`;
  const kc = [AC, '#34c759', '#ff9f0a'];
  const prog = S.progress.map(([n, a, b, x, y]) => { const over = x > y; const mx = 190; return `<div style="display:grid;grid-template-columns:170px 1fr 96px;align-items:center;gap:10px;height:24px;font-size:12px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${n}</span><span style="height:6px;border-radius:3px;background:var(--hov);position:relative"><span style="position:absolute;left:0;top:0;bottom:0;border-radius:3px;width:${Math.min(x, y) / mx * 100}%;background:${AC}"></span>${over ? `<span style="position:absolute;top:0;bottom:0;left:${y / mx * 100}%;width:${(x - y) / mx * 100}%;background:#d92f26;border-radius:0 3px 3px 0"></span>` : ''}</span><span class="num" style="text-align:right;${over ? 'color:#d92f26' : 'color:var(--mut)'}">${a} / ${b}</span></div>`; }).join('');
  const body = `<div class="dash">
   ${tile(S.tiles[0], 'square-check', '#ff9f0a')}${tile(S.tiles[1], 'file-invoice', AC)}${tile(S.tiles[2], 'refresh', '#8e8e93')}
   <div class="card" style="grid-column:span 8"><h3>Heures faites / dues par semaine<span class="leg"><span><i style="background:${AC}"></i>Fait</span><span><i style="background:#c7c7cc"></i>À faire</span></span></h3>
    ${S.weeklyBars({ w: 770, h: 320, done: AC, due: '#c7c7cc', grid: '#ececee', label: '#8e8e93', mode: 'pair', radius: 1, font: 11 })}</div>
   <div class="card" style="grid-column:span 4"><h3>Heures par genre de tâche<small>2026</small></h3>
    <div style="display:flex;align-items:center;gap:18px;padding-top:40px">${S.donut({ size: 200, thick: 26, colors: kc, track: '#f0f0f2', gapDeg: 1.2, center: S.kindsTotal, centerSub: 'heures', centerSize: 17 })}
    <div style="display:flex;flex-direction:column;gap:11px;font-size:12px">${S.kinds.map((k, i) => `<div style="display:flex;align-items:center;gap:7px;white-space:nowrap"><i style="width:8px;height:8px;border-radius:50%;background:${kc[i]}"></i>${k.name}<b class="num" style="margin-left:auto;padding-left:10px">${k.pct} %</b></div>`).join('')}</div></div></div>
   <div class="card" style="grid-column:span 7"><h3>Heures par jour<small>déc. 2025 – nov. 2026</small></h3>
    ${S.heatmap({ cell: 9.4, gap: 2.4, radius: 2, scale: ['#ececef', '#cfe2ff', '#94bfff', '#4f97ff', AC, '#0047a8'], label: '#8e8e93', font: 10.5 })}</div>
   <div class="card" style="grid-column:span 5"><h3>Estimé / passé par dossier<small>h</small></h3>${prog}</div>
  </div>`;
  return S.page(css, `<div class="app lt">${sidebar('Tableau de bord')}<div class="main">${toolbar('Tableau de bord', `${S.me} · 01.01.–25.11.2026`, items)}${body}<div class="status"><span>Mis à jour à 14:32</span><span style="flex:1"></span><span style="color:#28a745">●</span>En direct</div></div></div>`);
}

function E() {
  const w = S.week;
  const items = `<div class="tbtn">${T('copy', 16)}Dupliquer</div><div class="tbtn dis">${T('trash', 16)}Supprimer</div><div class="tsep"></div><div class="tbtn">${T('layout-sidebar-right', 16)}Détails</div>`;
  const sc = `<div class="scope"><div class="seg"><span style="padding:0 6px">${T('chevron-left', 13)}</span><span style="padding:0 6px">${T('chevron-right', 13)}</span></div><span class="pb" style="height:22px">Aujourd’hui</span><b style="margin-left:6px">${w.label}</b><span class="m num">${w.span}</span><span style="margin-left:12px">Utilisateur</span><span class="ctl pop">${S.me}${ud()}</span><span style="flex:1"></span><div class="seg"><span class="on">Jour</span><span>Semaine</span></div></div>`;
  const days = `<div style="display:flex;gap:8px;padding:12px 16px 10px;border-bottom:1px solid var(--line2)">${w.days.map(([d, dt, a, b, f], i) => `<div style="flex:1;border-radius:8px;padding:7px 10px;${i === w.active ? 'background:var(--sel);color:#fff' : 'background:var(--scope);box-shadow:inset 0 0 0 .5px var(--ctlb)'}"><div style="font-size:11.5px;${i === w.active ? '' : 'color:var(--mut)'}">${d} ${dt}</div><div class="num" style="font-size:13px"><b>${a}</b> <span style="opacity:.7">/ ${b}</span></div><div style="height:3px;border-radius:2px;margin-top:5px;background:${i === w.active ? 'rgba(255,255,255,.35)' : 'var(--hov)'}"><div style="height:3px;border-radius:2px;width:${f * 100}%;background:${i === w.active ? '#fff' : f >= 1 ? '#28a745' : 'var(--ac)'}"></div></div></div>`).join('')}</div>`;
  const cols = [['Début', 64, 'r'], ['Durée', 60, 'r'], ['Fin', 56, 'r'], ['Dossier', 300], ['Tâche', 170], ['Durée facturée', 104, 'r'], ['Description', 0], ['État', 50, 'c'], ['Montant', 84, 'r']];
  const cell = (v, [_, wd, al], extra = '') => `<div style="${wd ? `width:${wd}px;flex:none` : 'flex:1;min-width:0'};padding:0 8px;text-align:${al === 'r' ? 'right' : al === 'c' ? 'center' : 'left'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${extra}">${v}</div>`;
  const hdr = `<div class="hdr" style="padding-left:8px">${cols.map(c => cell(c[0], c)).join('')}</div>`;
  const lines = S.entry.map((e, i) => `<div class="row" style="padding-left:8px;height:26px">${[e.start, e.dur, e.end, e.folder, e.task, e.billed, e.desc, e.state ? T('flag', 13, 'var(--warn)', 2) : '', e.amount].map((v, k) => cell(k === 7 ? `<span style="display:inline-block">${v}</span>` : v, cols[k], k < 3 || k === 5 || k === 8 ? 'font-variant-numeric:tabular-nums' : '')).join('')}</div>`).join('');
  const nl = `<div class="row" style="padding-left:8px;height:30px;background:color-mix(in srgb,var(--ac) 8%,var(--bg))">${cell(`<div class="tf focus num" style="justify-content:flex-end;height:22px">17:15<span class="caret"></span></div>`, cols[0], 'padding:0 2px')}${cell('<span class="m">h:mm</span>', cols[1])}${cell('', cols[2])}${cell(`<span class="ctl pop" style="width:100%;justify-content:space-between;color:var(--mut2)">Dossier${ud()}</span>`, cols[3])}${cell(`<span class="ctl pop" style="width:100%;justify-content:space-between;color:var(--mut2)">Tâche${ud()}</span>`, cols[4])}${cell('', cols[5])}${cell('', cols[6])}${cell('', cols[7])}${cell('', cols[8])}</div>`;
  const foot = `<div style="height:30px;flex:none;border-top:1px solid var(--line);display:flex;align-items:center;gap:22px;padding:0 16px;font-size:12px"><span>Jour <b class="num">${S.entryFoot.day[0]}</b> <span class="m">/ ${S.entryFoot.day[1]}</span></span><span>Semaine <b class="num">${S.entryFoot.week[0]}</b> <span class="m">/ ${S.entryFoot.week[1]}</span></span><span>Solde <b class="num" style="color:var(--err)">${S.entryFoot.balance}</b></span><span style="flex:1"></span><span class="m" style="font-size:11px">${S.entryKeys}</span></div>`;
  return S.page(css, `<div class="app lt">${sidebar('Saisie')}<div class="main">${toolbar('Saisie', 'Mercredi 25 novembre 2026', items)}${sc}${days}
   <div style="flex:1;display:flex;flex-direction:column;min-height:0">${hdr}${lines}${nl}<div style="flex:1"></div>${foot}</div><div class="status"><span>3 lignes</span><span style="flex:1"></span><span style="color:#28a745">●</span>En direct</div></div></div>`);
}

function sheetHalf(cls, title) {
  const sec = (t, body, st = '') => `<div style="${st}"><div style="font-size:11px;font-weight:600;color:var(--mut2);margin-bottom:8px">${t}</div>${body}</div>`;
  const fields = `<div style="display:grid;grid-template-columns:70px 1fr;gap:8px 10px;align-items:center;font-size:12.5px">
   <label style="text-align:right;color:var(--mut)">Repos</label><div class="tf">Suivi des tickets</div>
   <label style="text-align:right;color:var(--mut)">Focus</label><div class="tf focus">Suivi des tickets<span class="caret"></span></div>
   <label style="text-align:right;color:var(--mut)">Erreur</label><div><div class="tf err num">25:90</div><div style="font-size:11px;color:var(--err);margin-top:3px">Heure invalide (hh:mm)</div></div>
   <label style="text-align:right;color:var(--mut)">Inactif</label><div class="tf dis">Verrouillé</div></div>`;
  const select = `<div style="position:relative;height:170px"><span class="ctl pop" style="width:180px;justify-content:space-between">Réunion client${ud()}</span>
   <div class="menu" style="left:0;top:26px;width:210px"><div>${T('check', 12, 'transparent', 2.5)}Revue de code</div><div class="hl">${T('check', 12, '#fff', 2.5)}Réunion client</div><div>${T('check', 12, 'transparent', 2.5)}Veille technique</div><div>${T('check', 12, 'transparent', 2.5)}Paramétrage</div><hr><div style="color:var(--mut)">${T('check', 12, 'transparent', 2.5)}Autres tâches…</div></div></div>`;
  const buttons = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="pb def">Enregistrer</span><span class="pb">Annuler</span><span class="pb dis">Inactif</span><span class="pb" style="padding:0 5px">${T('trash', 14)}</span><span class="pb ring">Focus clavier</span></div>`;
  const bools = `<div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px"><div style="display:flex;gap:7px;align-items:center"><span class="cb on">${T('check', 11, '#fff', 3)}</span>Facturable</div><div style="display:flex;gap:7px;align-items:center"><span class="cb off"></span>Hors horaire</div><div style="display:flex;gap:7px;align-items:center"><span class="sw on"><i></i></span>Saisie au clavier</div></div>`;
  const tabs = `<div class="seg" style="display:flex;width:300px"><span class="on" style="flex:1;justify-content:center">Détails</span><span style="flex:1;justify-content:center">Frais</span><span style="flex:1;justify-content:center">Classes</span><span style="flex:1;justify-content:center">Historique</span></div>`;
  const filters = `<div style="display:flex;gap:6px;align-items:center"><div class="search" style="margin:0;width:200px;height:24px">${T('search', 13, 'var(--mut)')}<span style="background:color-mix(in srgb,var(--ac) 22%,transparent);color:var(--text);border-radius:4px;padding:0 5px;font-size:11.5px">Tâche : Revue de code</span></div><span class="ctl pop">Aucun${ud()}</span></div>`;
  const dialog = `<div style="width:300px;background:var(--menu);border-radius:12px;box-shadow:var(--shadow);padding:16px;text-align:center;font-size:12px"><div style="display:grid;place-items:center;margin-bottom:8px">${T('alert-triangle', 30, 'var(--warn)', 1.6)}</div><b style="font-size:13px">Supprimer 3 activités ?</b><p style="color:var(--mut);margin:6px 0 12px">Cette action est définitive.</p><div style="display:flex;gap:8px"><span class="pb" style="flex:1;justify-content:center">Annuler</span><span class="pb def" style="flex:1;justify-content:center">Supprimer</span></div></div>`;
  const toast = `<div style="width:300px;background:var(--menu);border-radius:12px;box-shadow:var(--shadow);padding:10px 12px;display:flex;gap:10px;font-size:12px"><span style="width:26px;height:26px;border-radius:7px;background:var(--ac);display:grid;place-items:center;flex:none">${T('check', 15, '#fff', 2.4)}</span><div><b>3 activités validées</b><div style="color:var(--mut)">Annuler la validation : ⌘Z</div></div></div>`;
  const tipIcons = `<div style="display:flex;gap:16px;align-items:center"><div style="position:relative"><span class="pb" style="padding:0 5px">${T('pencil', 14)}</span><span class="tip" style="left:0;top:28px;white-space:nowrap">Modifier (⌘E)</span></div><div style="display:flex;gap:12px;margin-left:70px">${['plus', 'pencil', 'trash', 'rosette-discount-check', 'calendar', 'filter', 'search', 'clock'].map(n => T(n, 18, 'var(--ac)')).join('')}</div></div>`;
  return `<div class="${cls}" style="width:720px;height:900px;background:var(--bg);color:var(--text);padding:22px 26px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto auto auto;gap:30px 26px;align-content:start;${cls === 'dk' ? 'border-left:1px solid #000' : ''}">
   <div style="grid-column:span 2;font-size:15px;font-weight:700">${title}</div>
   ${sec('Champ texte', fields)}${sec('Liste déroulante (menu ouvert)', select)}
   ${sec('Boutons', buttons)}${sec('Cases et interrupteur', bools)}
   ${sec('Onglets (contrôle segmenté)', tabs)}${sec('Filtres', filters)}
   ${sec('Dialogue', dialog)}${sec('Retour (bannière)', toast)}
   ${sec('Info-bulle, focus, icônes (Tabler, trait 1.5)', tipIcons, 'grid-column:span 2')}</div>`;
}
function K() { return S.page(css, `<div style="display:flex">${sheetHalf('lt', 'Clair')}${sheetHalf('dk', 'Sombre')}</div>`); }
export default { A, D, B, E, K };
