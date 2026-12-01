// Final — Material Design 3. Roboto (open licence), Material Symbols (Apache-2.0), tonal scheme from seed #3567a8.
import * as S from './d3.mjs';
import { M } from './icons.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const SC = JSON.parse(fs.readFileSync('m3b.json', 'utf8'));
const C = SC.light;
const FD = pathToFileURL(path.resolve('node_modules/@fontsource/roboto/files')).href;
const roboto = [400, 500, 700].map(w => `@font-face{font-family:'Roboto';font-weight:${w};src:url('${FD}/roboto-latin-${w}-normal.woff2') format('woff2')}@font-face{font-family:'Roboto';font-weight:${w};src:url('${FD}/roboto-latin-ext-${w}-normal.woff2') format('woff2');unicode-range:U+0100-024F,U+2000-206F}`).join('');
const kebab = k => k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
const varsOf = o => Object.entries(o).map(([k, v]) => `--${kebab(k)}:${v}`).join(';');
const NAV = [['Temps', 'schedule'], ['Analyse', 'monitoring'], ['Facturation', 'receipt_long'], ['Système', 'settings'], ['Données', 'database']];
const v = n => `var(--${n})`;

const css = `${roboto}
.lt{${varsOf(SC.light)};--state:rgba(25,28,32,.08);--shadow:0 1px 2px rgba(0,0,0,.3),0 2px 6px 2px rgba(0,0,0,.15)}
.dk{${varsOf(SC.dark)};--state:rgba(226,226,233,.08);--shadow:0 1px 2px rgba(0,0,0,.6),0 2px 6px 2px rgba(0,0,0,.3)}
body{font-family:Roboto,sans-serif!important;font-feature-settings:normal!important;font-size:14px;letter-spacing:.016em}
.app{position:relative;width:1440px;height:900px;background:${v('surface-container-low')};color:${v('on-surface')}}
.num{font-variant-numeric:tabular-nums}
.rail{position:absolute;left:0;top:0;bottom:0;width:80px;display:flex;flex-direction:column;align-items:center;padding-top:12px}
.rail .rmenu{width:48px;height:48px;display:grid;place-items:center;margin-bottom:28px}
.dest{display:flex;flex-direction:column;align-items:center;gap:4px;width:80px;margin-bottom:12px;font-size:12px;font-weight:500;letter-spacing:.04em;color:${v('on-surface-variant')}}
.dest .ind{width:56px;height:32px;border-radius:16px;display:grid;place-items:center}
.dest.on .ind{background:${v('secondary-container')}}
.dest.on{color:${v('on-surface')};font-weight:700}
.top{position:absolute;left:80px;right:0;top:0;height:64px;display:flex;align-items:center;gap:12px;padding:0 16px 0 8px}
.prod{font-size:22px;line-height:28px;width:248px;display:flex;align-items:center;gap:10px}
.search{height:48px;flex:0 0 720px;border-radius:28px;background:${v('surface-container-high')};display:flex;align-items:center;gap:14px;padding:0 16px;color:${v('on-surface-variant')};font-size:16px;letter-spacing:.03em}
.ib{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none}
.ib.ton{background:${v('secondary-container')}}
.av{width:32px;height:32px;border-radius:50%;background:${v('tertiary-container')};color:${v('on-tertiary-container')};display:grid;place-items:center;font-weight:500;font-size:14px;flex:none}
.card{position:absolute;background:${v('surface-container-lowest')};border-radius:16px;overflow:hidden}
.tabs{display:flex;height:48px;border-bottom:1px solid ${v('surface-container-highest')};padding:0 16px;flex:none}
.tab{padding:0 16px;display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500;letter-spacing:.007em;color:${v('on-surface-variant')};position:relative}
.tab.on{color:${v('primary')}}
.tab.on:after{content:'';position:absolute;left:12px;right:12px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:${v('primary')}}
.hrow{display:flex;align-items:center;gap:8px;padding:12px 24px 4px;height:64px}
.hl{font-size:24px;line-height:32px;margin-right:auto}
.btn{height:40px;border-radius:20px;padding:0 24px 0 16px;display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:500;letter-spacing:.007em;white-space:nowrap;flex:none}
.btn.out{border:1px solid ${v('outline-variant')};color:${v('on-surface-variant')}}
.btn.fill{background:${v('primary')};color:${v('on-primary')}}
.btn.ton{background:${v('secondary-container')};color:${v('on-secondary-container')}}
.btn.txt{color:${v('primary')};padding:0 12px}
.btn.dis{background:color-mix(in srgb,${v('on-surface')} 12%,transparent);color:color-mix(in srgb,${v('on-surface')} 38%,transparent)}
.chips{display:flex;gap:8px;padding:8px 24px 12px;align-items:center}
.chip{height:32px;border-radius:8px;border:1px solid ${v('outline-variant')};display:inline-flex;align-items:center;gap:8px;padding:0 12px 0 8px;font-size:14px;font-weight:500;letter-spacing:.007em;color:${v('on-surface-variant')};white-space:nowrap}
.chip.sel{background:${v('secondary-container')};border-color:transparent;color:${v('on-secondary-container')}}
.th,.tr{display:flex;align-items:center;padding:0 8px 0 8px;flex:none}
.th{height:56px;font-size:14px;font-weight:500;color:${v('on-surface-variant')};border-bottom:1px solid ${v('outline-variant')}}
.tr{height:52px;border-bottom:1px solid ${v('surface-container-high')};font-size:14px;position:relative}
.tr.sel{background:color-mix(in srgb,${v('primary')} 8%,${v('surface-container-lowest')})}
.tr.hov:before{content:'';position:absolute;inset:0;background:${v('on-surface')};opacity:.08}
.th>div,.tr>div{padding:0 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}
.cbx{width:48px!important;display:grid!important;place-items:center;padding:0!important}
.box{width:18px;height:18px;border-radius:2px;border:2px solid ${v('on-surface-variant')};display:grid;place-items:center}
.box.on{background:${v('primary')};border-color:${v('primary')}}
.c1{width:150px}.c2{width:110px}.c3{width:76px;text-align:right}.c4{width:76px;text-align:right}.c5{width:300px}.c6{width:160px}.c7{flex:1!important;min-width:0}
.mut{color:${v('on-surface-variant')}}
.foot{position:absolute;left:0;right:0;bottom:0;height:56px;display:flex;align-items:center;padding:0 16px 0 24px;border-top:1px solid ${v('outline-variant')};font-size:14px;background:${v('surface-container-lowest')};gap:20px}
.efab{position:absolute;height:56px;border-radius:16px;background:${v('primary-container')};color:${v('on-primary-container')};display:flex;align-items:center;gap:12px;padding:0 20px 0 16px;font-size:14px;font-weight:500;letter-spacing:.007em;box-shadow:0 1px 3px rgba(0,0,0,.3),0 4px 8px 3px rgba(0,0,0,.15)}
.ctx{display:flex;align-items:center;gap:8px;height:56px;margin:4px 16px 0;padding:0 8px;border-radius:28px;background:${v('secondary-container')};color:${v('on-secondary-container')}}
.tf{position:relative;height:56px;border:1px solid ${v('outline')};border-radius:4px;display:flex;align-items:center;padding:0 12px 0 16px;font-size:16px;letter-spacing:.03em;justify-content:space-between;gap:8px}
.tf label{position:absolute;left:12px;top:-9px;background:var(--fbg,${v('surface-container-lowest')});padding:0 4px;font-size:12px;color:${v('on-surface-variant')};letter-spacing:.03em}
.tf.focus{border:2px solid ${v('primary')};padding-left:15px}.tf.focus label{color:${v('primary')};left:11px;top:-10px}
.tf.err{border:2px solid ${v('error')};padding-left:15px}.tf.err label{color:${v('error')};left:11px;top:-10px}
.tf.dis{border-color:color-mix(in srgb,${v('on-surface')} 12%,transparent);color:color-mix(in srgb,${v('on-surface')} 38%,transparent)}.tf.dis label{color:color-mix(in srgb,${v('on-surface')} 38%,transparent)}
.tf .v{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sup{font-size:12px;color:${v('on-surface-variant')};margin:4px 16px 0;letter-spacing:.03em}
.caret{display:inline-block;width:2px;height:20px;background:${v('primary')};vertical-align:-4px;margin-left:1px}
.swt{width:52px;height:32px;border-radius:16px;position:relative;flex:none}
.swt.on{background:${v('primary')}}.swt.off{background:${v('surface-container-highest')};border:2px solid ${v('outline')}}
.swt i{position:absolute;border-radius:50%;display:grid;place-items:center}
.swt.on i{width:24px;height:24px;right:4px;top:4px;background:${v('on-primary')}}
.swt.off i{width:16px;height:16px;left:6px;top:6px;background:${v('outline')}}
.snack{position:absolute;min-height:48px;border-radius:4px;background:${v('inverse-surface')};color:${v('inverse-on-surface')};display:flex;align-items:center;gap:8px;padding:6px 8px 6px 16px;font-size:14px;box-shadow:0 2px 6px 2px rgba(0,0,0,.15),0 1px 2px rgba(0,0,0,.3)}
.snack .act{color:${v('inverse-primary')};font-weight:500;padding:0 12px;height:36px;display:flex;align-items:center}
.menu{position:absolute;background:${v('surface-container')};border-radius:4px;box-shadow:var(--shadow);padding:8px 0;min-width:200px;z-index:5}
.menu div{height:48px;display:flex;align-items:center;gap:12px;padding:0 12px;font-size:14px}
.menu div.hl{background:${v('secondary-container')};color:${v('on-secondary-container')}}
.mc{border-radius:12px;padding:16px}
.mc.f{background:${v('surface-container')}}
.mc.o{border:1px solid ${v('outline-variant')};background:${v('surface-container-lowest')}}
.mc h3{font-size:16px;line-height:24px;font-weight:500;letter-spacing:.009em;display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.mc h3 small{font-size:12px;font-weight:500;color:${v('on-surface-variant')};letter-spacing:.04em}
.leg{display:flex;gap:16px;font-size:12px;color:${v('on-surface-variant')};font-weight:500}
.leg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px}
.segb{display:flex;border:1px solid ${v('outline')};border-radius:20px;height:40px;overflow:hidden}
.segb span{display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:500;letter-spacing:.007em;padding:0 16px;flex:1}
.segb span+span{border-left:1px solid ${v('outline')}}
.segb span.on{background:${v('secondary-container')};color:${v('on-secondary-container')}}
.lp{height:4px;border-radius:2px;background:${v('secondary-container')};position:relative;overflow:hidden}
.lp i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:${v('primary')}}
`;
const chk = c => M('check', 16, c || v('on-primary'));
function rail(active) {
  return `<div class="rail"><div class="rmenu">${M('menu', 24, v('on-surface-variant'))}</div>${NAV.map(([n, ic]) => `<div class="dest ${n === active ? 'on' : ''}"><span class="ind">${M(ic, 24, n === active ? v('on-secondary-container') : v('on-surface-variant'), n === active)}</span>${n}</div>`).join('')}</div>`;
}
const top = ph => `<div class="top"><div class="prod"><span style="width:28px;height:28px;border-radius:8px;background:${v('primary')};display:grid;place-items:center">${M('schedule', 20, v('on-primary'))}</span>Temps &amp; activités</div>
 <div class="search">${M('search', 24, v('on-surface-variant'))}${ph}<span style="margin-left:auto">${M('tune', 24, v('on-surface-variant'))}</span></div><span style="flex:1"></span>
 <span class="ib">${M('help', 24, v('on-surface-variant'))}</span><span class="ib">${M('settings', 24, v('on-surface-variant'))}</span><span class="av">NL</span></div>`;
const tabsTemps = act => `<div class="tabs">${['Saisie', 'Validation', 'Activités', 'Soldes', 'Périodes verrouillées'].map(t => `<div class="tab ${t === act ? 'on' : ''}">${t}</div>`).join('')}</div>`;
const chips = `<div class="chips"><div class="chip">${M('calendar_month', 18, v('primary'))}<span class="num">01.11.2026 – 25.11.2026</span>${M('arrow_drop_down', 18, v('on-surface-variant'))}</div><div class="chip">Grouper par : Aucun${M('arrow_drop_down', 18, v('on-surface-variant'))}</div><div class="chip">Utilisateur${M('arrow_drop_down', 18, v('on-surface-variant'))}</div><div class="chip">Dossier${M('arrow_drop_down', 18, v('on-surface-variant'))}</div><div class="chip sel">${chk(v('on-secondary-container'))}Non validées</div><span style="flex:1"></span><div class="chip">${M('bookmark', 18, v('primary'))}Vues</div></div>`;

function tableRows(selSet, n, flagged = -1, hov = -1) {
  const hdr = `<div class="th"><div class="cbx"><span class="box ${selSet.size ? 'on' : ''}" style="${selSet.size ? '' : ''}">${selSet.size ? `<span style="width:10px;height:2px;background:${v('on-primary')}"></span>` : ''}</span></div><div class="c1">Utilisateur</div><div class="c2" style="display:flex;align-items:center;gap:4px;color:${v('on-surface')}">Date${M('arrow_downward', 18, v('on-surface'))}</div><div class="c3">Début</div><div class="c4">Durée</div><div class="c5">Dossier</div><div class="c6">Tâche</div><div class="c7">Description</div></div>`;
  return hdr + S.rows.slice(0, n).map((r, i) => {
    const s = selSet.has(i);
    return `<div class="tr ${s ? 'sel' : ''} ${i === hov ? 'hov' : ''}"><div class="cbx"><span class="box ${s ? 'on' : ''}">${s ? chk() : ''}</span></div><div class="c1" style="display:flex;align-items:center;gap:6px">${i === flagged ? M('error', 18, v('error'), true) : ''}${r.user}</div><div class="c2 num mut">${r.date}</div><div class="c3 num">${r.start}</div><div class="c4 num">${r.dur}</div><div class="c5">${r.folder}</div><div class="c6">${r.task}</div><div class="c7 mut">${r.desc}</div></div>`;
  }).join('');
}
const footer = `<div class="foot"><span>Total</span><b class="num" style="font-weight:700;margin-left:-12px">${S.total}</b><span class="mut">${S.countTxt} lignes</span><span style="flex:1"></span><span class="mut">Lignes par page</span><span style="display:flex;align-items:center;gap:2px;margin-left:-8px">25${M('arrow_drop_down', 24, v('on-surface-variant'))}</span><span class="mut num">1–25 sur ${S.countTxt}</span><span class="ib">${M('first_page', 24, v('outline-variant'))}</span><span class="ib" style="margin-left:-16px">${M('chevron_left', 24, v('outline-variant'))}</span><span class="ib" style="margin-left:-16px">${M('chevron_right', 24, v('on-surface-variant'))}</span><span class="ib" style="margin-left:-16px">${M('last_page', 24, v('on-surface-variant'))}</span></div>`;

function A() {
  const sel = new Set(S.picked);
  const ctx = `<div class="ctx"><span class="ib">${M('close', 24, v('on-secondary-container'))}</span><span style="font-size:16px;font-weight:500;margin-right:auto">3 sélectionnées</span><span class="btn txt" style="color:inherit">${M('edit', 20, 'currentColor')}Modifier</span><span class="btn txt" style="color:inherit">${M('delete', 20, 'currentColor')}Supprimer</span><span class="btn fill">${M('task_alt', 20, v('on-primary'))}Valider</span><span class="ib">${M('more_vert', 24, v('on-secondary-container'))}</span></div>`;
  const card = `<div class="card" style="left:80px;top:64px;right:16px;bottom:16px">${tabsTemps('Activités')}${ctx}${chips}${tableRows(sel, 12, -1, 5)}${footer}
   <div class="efab" style="right:24px;bottom:80px">${M('add', 24, v('on-primary-container'))}Créer une activité</div></div>`;
  return S.page(css, `<div class="app lt">${rail('Temps')}${top('Rechercher dans les activités')}${card}</div>`);
}

function sideSheet() {
  const s = S.sel;
  return `<div class="card" style="right:16px;top:64px;width:400px;bottom:16px;padding:20px 24px">
   <div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div style="font-size:22px;line-height:28px">${s.desc}</div><div class="mut" style="margin-top:4px">${s.user} · mercredi 25.11.2026</div></div><span class="ib" style="margin:-8px -12px 0 0">${M('close', 24, v('on-surface-variant'))}</span></div>
   <div class="tabs" style="padding:0;margin:12px -24px 0">${['Détails', 'Frais', 'Classes', 'Historique'].map((t, i) => `<div class="tab ${i ? '' : 'on'}" style="flex:1;justify-content:center;padding:0 4px">${t}</div>`).join('')}</div>
   <div style="display:flex;flex-direction:column;gap:18px;margin-top:22px">
   <div class="tf"><label>Utilisateur</label><span class="v">${s.user}</span>${M('arrow_drop_down', 24, v('on-surface-variant'))}</div>
   <div style="display:flex;gap:16px"><div class="tf" style="flex:1.35"><label>Date</label><span class="v num">${s.date}</span>${M('calendar_month', 24, v('on-surface-variant'))}</div><div class="tf" style="flex:1"><label>Début</label><span class="v num">${s.start}</span></div></div>
   <div style="display:flex;gap:16px"><div class="tf" style="flex:1"><label>Durée</label><span class="v num">${s.dur}</span></div><div class="tf" style="flex:1"><label>Durée facturée</label><span class="v num">${s.dur}</span></div></div>
   <div class="tf"><label>Dossier</label><span class="v">${s.folder}</span>${M('arrow_drop_down', 24, v('on-surface-variant'))}</div>
   <div class="tf"><label>Tâche</label><span class="v">${s.task}</span>${M('arrow_drop_down', 24, v('on-surface-variant'))}</div>
   <div><div class="tf focus"><label>Description</label><span class="v">${s.desc}<span class="caret"></span></span></div><div class="sup">Visible sur la facture</div></div>
   <div style="display:flex;align-items:center;justify-content:space-between;font-size:16px;padding:0 2px">Facturable<span class="swt on"><i>${M('check', 16, v('on-primary-container'))}</i></span></div></div>
   <div style="position:absolute;left:24px;right:24px;bottom:20px;display:flex;justify-content:flex-end;gap:8px"><div class="btn out" style="padding:0 24px;color:${v('primary')}">Annuler</div><div class="btn fill" style="padding:0 24px">Enregistrer</div></div></div>`;
}

function D() {
  const sel = new Set([S.open]);
  const ctx = `<div class="ctx"><span class="ib">${M('close', 24, v('on-secondary-container'))}</span><span style="font-size:16px;font-weight:500;margin-right:auto">1 sélectionnée</span><span class="btn txt" style="color:inherit">${M('delete', 20, 'currentColor')}Supprimer</span><span class="btn fill">${M('task_alt', 20, v('on-primary'))}Valider</span></div>`;
  const card = `<div class="card" style="left:80px;top:64px;right:432px;bottom:16px">${tabsTemps('Activités')}${ctx}${chips.replace('<div class="chip">Dossier', '<div class="chip" style="display:none">Dossier').replace('<div class="chip">Utilisateur', '<div class="chip" style="display:none">Utilisateur')}${tableRows(sel, 12, S.open)}${footer.replace('<span class="mut">Lignes par page</span>', '<span class="mut">Lignes</span>').replace(/<span class="ib">\$\{[^}]*\}<\/span>/g, '')}
   <div class="snack" style="left:24px;right:24px;bottom:72px">${M('error', 20, v('inverse-primary'))}<span style="flex:1">${S.refused.msg} ${S.refused.conds[0]}</span><span class="act">Détails</span><span class="ib" style="width:36px;height:36px">${M('close', 20, v('inverse-on-surface'))}</span></div></div>`;
  return S.page(css, `<div class="app lt">${rail('Temps')}${top('Rechercher dans les activités')}${card}${sideSheet()}</div>`);
}

function B() {
  const kc = [C.primary, C.tertiary, '#a6c8ff'];
  const ramp = [C.surfaceContainerHigh, '#d5e3ff', '#a6c8ff', '#7299d0', '#3d5f90', '#234776'];
  const kpis = S.tiles.map((t, i) => `<div class="mc f" style="height:96px"><div style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500;color:${v('on-surface-variant')}">${M(['task_alt', 'receipt_long', 'sync_problem'][i], 20, v('primary'))}${t.label}</div><div class="num" style="font-size:45px;line-height:52px;margin-top:6px">${t.value}<span style="font-size:14px;color:${v('on-surface-variant')};margin-left:12px;letter-spacing:.02em">${t.sub}</span></div></div>`).join('');
  const prog = S.progress.map(([n, a, b, x, y]) => { const over = x > y; return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:14px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px">${n}</span><span class="num" style="color:${over ? C.error : C.onSurfaceVariant}">${a} / ${b}</span></div><div style="display:flex;gap:4px;margin-top:6px;align-items:center"><div class="lp" style="flex:${Math.min(x, y)};${over ? `background:${C.primary}` : ''}"><i style="width:100%"></i></div>${over ? `<div class="lp" style="flex:${x - y};background:${C.error}"></div>` : `<div class="lp" style="flex:${y - x}"></div><span style="width:4px;height:4px;border-radius:2px;background:${C.primary}"></span>`}</div></div>`; }).join('');
  const W = 1440 - 80 - 16 - 48;
  const w1 = Math.round((W - 16) * 0.62), w2 = W - 16 - w1;
  const body = `<div style="padding:4px 24px 0;display:grid;grid-template-columns:${w1}px ${w2}px;gap:16px">
   <div style="grid-column:span 2;display:grid;grid-template-columns:repeat(3,1fr);gap:16px">${kpis}</div>
   <div class="mc o" style="height:280px"><h3>Heures faites / dues par semaine<span class="leg"><span><i style="background:${C.primary}"></i>Fait</span><span><i style="background:${C.tertiary};height:3px;border-radius:2px;vertical-align:3px"></i>À faire</span></span></h3>
    ${S.weeklyBars({ w: w1 - 34, h: 224, done: C.primary, due: C.tertiary, grid: C.surfaceContainerHighest, label: C.onSurfaceVariant, mode: 'single', radius: 3, lineW: 2, font: 12 })}</div>
   <div class="mc o" style="height:280px"><h3>Heures par genre de tâche<small>2026</small></h3>
    <div style="display:flex;align-items:center;gap:28px;margin-top:10px">${S.donut({ size: 196, thick: 28, colors: kc, track: C.surfaceContainerHigh, gapDeg: 2, center: S.kindsTotal, centerSub: 'heures', centerColor: C.onSurface, subColor: C.onSurfaceVariant, centerSize: 21, centerWeight: 400 })}
    <div style="display:flex;flex-direction:column;gap:14px">${S.kinds.map((k, i) => `<div><div style="display:flex;align-items:center;gap:8px;font-size:14px;color:${C.onSurfaceVariant}"><i style="width:10px;height:10px;border-radius:50%;background:${kc[i]}"></i>${k.name}</div><div class="num" style="font-size:22px;margin-left:18px">${k.pct} %</div></div>`).join('')}</div></div></div>
   <div class="mc o" style="height:200px"><h3>Heures par jour<small>déc. 2025 – nov. 2026</small></h3>
    ${S.heatmap({ cell: 11, gap: 3, radius: 3, scale: ramp, label: C.onSurfaceVariant, font: 11, left: 30 })}</div>
   <div class="mc o" style="height:200px;overflow:hidden"><h3>Estimé / passé par dossier<small>h</small></h3>${prog.split('<div style="margin-bottom:10px">').slice(0, 4).join('<div style="margin-bottom:10px">')}</div></div>`;
  const card = `<div class="card" style="left:80px;top:64px;right:16px;bottom:16px">
   <div class="tabs">${['Rentabilité', 'Tableau de bord'].map(t => `<div class="tab ${t === 'Tableau de bord' ? 'on' : ''}">${t}</div>`).join('')}</div>
   <div class="hrow"><div class="hl">Tableau de bord</div><div class="btn ton">${M('ios_share', 18, v('on-secondary-container'))}Exporter</div></div>
   <div class="chips"><div class="chip">Mois</div><div class="chip">Trimestre</div><div class="chip sel">${chk(v('on-secondary-container'))}Année 2026</div><span style="width:8px"></span><div class="chip" style="padding-left:4px"><span class="av" style="width:24px;height:24px;font-size:11px">NL</span>${S.me}${M('close', 18, v('on-surface-variant'))}</div></div>
   ${body}</div>`;
  return S.page(css, `<div class="app lt">${rail('Analyse')}${top('Rechercher')}${card}</div>`);
}

function E() {
  const w = S.week;
  const dayTabs = `<div class="tabs" style="height:64px;padding:0 8px">${w.days.map(([d, dt, a, b, f], i) => `<div class="tab ${i === w.active ? 'on' : ''}" style="flex:1;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;padding:0 16px"><span style="font-size:12px">${d} ${dt}</span><span class="num" style="font-size:14px;color:${i === w.active ? C.primary : C.onSurface}"><b style="font-weight:500">${a}</b> <span style="color:${C.onSurfaceVariant};font-weight:400">/ ${b}</span></span><div class="lp" style="width:100%;margin-top:4px;height:4px"><i style="width:${f * 100}%;${f >= 1 && i !== w.active ? 'background:#1b6d3b' : ''}"></i></div></div>`).join('')}</div>`;
  const cols = [['Début', 84, 'r'], ['Durée', 76, 'r'], ['Fin', 70, 'r'], ['Dossier', 320], ['Tâche', 180], ['Durée facturée', 130, 'r'], ['Description', 0], ['État', 60, 'c'], ['Montant', 100, 'r']];
  const cell = (val, [_, wd, al]) => `<div style="${wd ? `width:${wd}px;flex:none` : 'flex:1;min-width:0'};padding:0 12px;text-align:${al === 'r' ? 'right' : al === 'c' ? 'center' : 'left'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis" class="${al === 'r' ? 'num' : ''}">${val}</div>`;
  const hdr = `<div class="th">${cols.map(c => cell(c[0], c)).join('')}</div>`;
  const lines = S.entry.map(e => `<div class="tr">${[e.start, e.dur, e.end, e.folder, e.task, e.billed, e.desc, e.state ? `<span style="display:inline-grid">${M('flag', 20, C.tertiary, true)}</span>` : '', e.amount].map((x, k) => cell(x, cols[k])).join('')}</div>`).join('');
  const sm = (lab, val, cls = '') => `<div class="tf ${cls}" style="height:40px;font-size:14px;padding:0 10px"><label style="font-size:11px">${lab}</label><span class="v">${val}</span></div>`;
  const nlbg = `color-mix(in srgb,${C.primary} 6%,${C.surfaceContainerLowest})`;
  const nl = `<div class="tr" style="height:64px;background:${nlbg};--fbg:${nlbg}">${cell(sm('Début', `17:15<span class="caret" style="height:16px;vertical-align:-3px"></span>`, 'focus'), cols[0]).replace('padding:0 12px', 'padding:0 6px')}${cell(sm('Durée', '<span class="mut">h:mm</span>'), cols[1]).replace('padding:0 12px', 'padding:0 6px')}${cell('', cols[2])}${cell(sm('Dossier', `<span class="mut">Choisir…</span>`), cols[3]).replace('padding:0 12px', 'padding:0 6px')}${cell(sm('Tâche', '<span class="mut">Choisir…</span>'), cols[4]).replace('padding:0 12px', 'padding:0 6px')}${cols.slice(5).map(c => cell('', c)).join('')}</div>`;
  const foot = `<div class="foot" style="gap:10px"><span class="chip" style="border-color:${C.outlineVariant}">Jour <b class="num" style="color:${C.onSurface}">${S.entryFoot.day[0]}</b> / ${S.entryFoot.day[1]}</span><span class="chip">Semaine <b class="num" style="color:${C.onSurface}">${S.entryFoot.week[0]}</b> / ${S.entryFoot.week[1]}</span><span class="chip" style="color:${C.error};border-color:${C.error}">Solde <b class="num">${S.entryFoot.balance}</b></span><span style="flex:1"></span><span class="mut" style="font-size:12px">${S.entryKeys}</span></div>`;
  const card = `<div class="card" style="left:80px;top:64px;right:16px;bottom:16px">${tabsTemps('Saisie')}
   <div class="hrow" style="gap:4px"><span class="ib">${M('chevron_left', 24, C.onSurfaceVariant)}</span><span class="ib">${M('chevron_right', 24, C.onSurfaceVariant)}</span><div class="btn out" style="padding:0 16px;color:${C.primary};margin:0 8px">Aujourd’hui</div><div style="font-size:22px;margin-right:12px">${w.label}</div><div class="mut num" style="margin-right:auto">${w.span}</div>
    <div class="chip" style="padding-left:4px;margin-right:12px"><span class="av" style="width:24px;height:24px;font-size:11px">NL</span>${S.me}${M('arrow_drop_down', 18, C.onSurfaceVariant)}</div><div class="segb" style="width:220px"><span class="on">${chk(C.onSecondaryContainer)}Jour</span><span>Semaine</span></div>
    <span class="ib" style="margin-left:8px">${M('content_copy', 22, C.onSurfaceVariant)}</span><span class="ib">${M('delete', 22, C.outlineVariant)}</span><span class="ib">${M('right_panel_open', 22, C.onSurfaceVariant)}</span></div>
   ${dayTabs}${hdr}${lines}${nl}${foot}</div>`.replace(/(<div class="tr" style="height:64px[\s\S]*?)<\/div><div class="foot"/, m => m.replace(/overflow:hidden/g, 'overflow:visible'));
  return S.page(css, `<div class="app lt">${rail('Temps')}${top('Rechercher')}${card}</div>`);
}

function half(cls, title) {
  const T = SC[cls === 'dk' ? 'dark' : 'light'];
  const sec = (t, body, st = '') => `<div style="${st}"><div style="font-size:12px;font-weight:500;letter-spacing:.04em;color:${T.onSurfaceVariant};margin-bottom:12px">${t}</div>${body}</div>`;
  const fb = `--fbg:${T.surface}`;
  const fields = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px 12px;${fb}">
   <div class="tf" style="height:48px;font-size:14px"><label>Repos</label><span class="v">Suivi des tickets</span></div>
   <div class="tf focus" style="height:48px;font-size:14px"><label>Focus</label><span class="v">Suivi des tickets<span class="caret" style="height:17px"></span></span></div>
   <div><div class="tf err" style="height:48px;font-size:14px"><label>Début</label><span class="v num">25:90</span>${M('error', 20, T.error, true)}</div><div class="sup" style="color:${T.error}">Heure invalide (hh:mm)</div></div>
   <div class="tf dis" style="height:48px;font-size:14px"><label>Inactif</label><span class="v">Verrouillé</span></div></div>`;
  const select = `<div style="position:relative;height:238px;${fb}"><div class="tf" style="height:48px;font-size:14px;width:230px;border:2px solid ${T.primary};padding-left:15px"><label style="color:${T.primary};left:11px;top:-10px">Lignes par page</label><span class="v">25</span>${M('arrow_drop_up', 24, T.onSurfaceVariant)}</div>
   <div class="menu" style="left:0;top:52px;width:230px"><div class="hl">25</div><div>50</div><div>100</div></div></div>`;
  const buttons = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="btn fill" style="padding:0 20px">Enregistrer</span><span class="btn out" style="padding:0 20px;color:${T.primary}">Annuler</span><span class="btn dis" style="padding:0 20px">Inactif</span><span class="ib ton">${M('edit', 22, T.onSecondaryContainer)}</span><span class="btn fill" style="padding:0 20px;outline:3px solid ${T.secondary};outline-offset:2px">Focus</span></div>`;
  const bools = `<div style="display:flex;flex-direction:column;gap:12px;font-size:14px"><div style="display:flex;gap:10px;align-items:center"><span class="box on" style="margin:0 3px">${chk()}</span>Facturable</div><div style="display:flex;gap:10px;align-items:center"><span class="box" style="margin:0 3px"></span>Hors horaire</div><div style="display:flex;gap:12px;align-items:center"><span class="swt on"><i>${M('check', 16, T.onPrimaryContainer)}</i></span>Saisie au clavier<span class="swt off" style="margin-left:12px"><i></i></span></div></div>`;
  const tabs = `<div class="tabs" style="padding:0;width:330px">${['Détails', 'Frais', 'Classes', 'Historique'].map((t, i) => `<div class="tab ${i ? '' : 'on'}" style="flex:1;justify-content:center;padding:0 4px">${t}</div>`).join('')}</div>`;
  const chipsK = `<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="chip sel">${chk(T.onSecondaryContainer)}Non validées</span><span class="chip">Mes activités</span><span class="chip" style="padding-left:4px"><span class="av" style="width:24px;height:24px;font-size:11px">AM</span>Anne Muller${M('close', 18, T.onSurfaceVariant)}</span></div>`;
  const dialog = `<div style="width:312px;background:${T.surfaceContainerHigh};border-radius:28px;padding:24px;box-shadow:var(--shadow)"><div style="font-size:24px;line-height:32px">Supprimer 3 activités ?</div><div style="font-size:14px;color:${T.onSurfaceVariant};margin:16px 0 24px;line-height:20px">Cette action est définitive.</div><div style="display:flex;justify-content:flex-end;gap:8px"><span class="btn txt">Annuler</span><span class="btn txt">Supprimer</span></div></div>`;
  const snack = `<div class="snack" style="position:relative;width:330px">${'3 activités validées'}<span style="flex:1"></span><span class="act">Annuler</span></div>
   <div style="display:flex;gap:16px;align-items:flex-start;margin-top:22px"><div style="position:relative"><span class="ib">${M('edit', 24, T.onSurfaceVariant)}</span><span style="position:absolute;left:-6px;top:44px;background:${T.inverseSurface};color:${T.inverseOnSurface};font-size:12px;border-radius:4px;padding:4px 8px;white-space:nowrap">Modifier</span></div>
    <div style="display:flex;gap:14px;margin-left:30px">${['add', 'edit', 'delete', 'task_alt', 'calendar_month', 'search', 'flag'].map(n => M(n, 22, T.onSurfaceVariant)).join('')}</div></div>`;
  return `<div class="${cls}" style="width:720px;height:900px;background:${T.surface};color:${T.onSurface};padding:24px 28px;display:grid;grid-template-columns:1fr 1fr;gap:22px 24px;align-content:start;font-family:Roboto">
   <div style="grid-column:span 2;font-size:22px">${title}</div>
   ${sec('Champ texte (outlined)', fields, 'grid-column:span 2')}
   ${sec('Menu déroulant (ouvert)', select)}${sec('Boutons · cases · interrupteurs', buttons + '<div style="height:16px"></div>' + bools)}
   ${sec('Onglets', tabs)}${sec('Puces de filtre', chipsK)}
   ${sec('Dialogue', dialog)}${sec('Snackbar · info-bulle · icônes', snack)}</div>`;
}
function K() { return S.page(css, `<div style="display:flex"><div class="lt">${half('lt', 'Clair')}</div><div class="dk">${half('dk', 'Sombre')}</div></div>`); }
export default { A, D, B, E, K };
