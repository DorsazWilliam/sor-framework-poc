// Calendar board: renders every look's calendar screens, then the board PDF and, if a path is given, a
// self-contained HTML board. usage: node cal-render.mjs [graphite|aluminium|ceramic|linen ...] [--html <file>]
import { chromium } from 'playwright';
import fs from 'node:fs';
import { fontFace } from './shared.mjs';
const args = process.argv.slice(2);
const htmlOut = args.includes('--html') ? args[args.indexOf('--html') + 1] : null;
const LOOKS = ['graphite', 'aluminium', 'ceramic', 'linen'];
const only = args.filter(a => LOOKS.includes(a));
const SCREENS = '../screens';
fs.mkdirSync('out-cal', { recursive: true });
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], executablePath: process.env.PW_CHROMIUM || undefined });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
for (const look of only.length ? only : LOOKS) {
  const mod = (await import(`./cal-${look}.mjs?${Date.now()}`)).default;
  for (const s of Object.keys(mod)) {
    const f = `out-cal/cal-${look}-${s}.html`;
    fs.writeFileSync(f, mod[s]());
    await page.goto('file://' + process.cwd() + '/' + f);
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(120);
    await page.screenshot({ path: `${SCREENS}/cal-${look}-${s}.png` });
    await page.screenshot({ path: `out-cal/cal-${look}-${s}.jpg`, type: 'jpeg', quality: 86 });
  }
}
await page.close();
if (only.length) { await browser.close(); console.log('screens', only.join(',')); process.exit(0); }

// ---------- board ----------
const NAME = { graphite: 'graphite', aluminium: 'aluminium', ceramic: 'ceramic', linen: 'linen' };
const NOTES = JSON.parse(fs.readFileSync('cal-notes.json', 'utf8'));
const img = (l, s) => `file://${process.cwd()}/${SCREENS}/cal-${l}-${s}.png`;
const css = `${fontFace}
@page{size:1600px 1080px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,sans-serif;color:#1a1a1c;-webkit-font-smoothing:antialiased}
.pg{width:1600px;height:1080px;position:relative;overflow:hidden;page-break-after:always;background:#fff;padding:36px}
.pg:last-child{page-break-after:auto}
img{display:block;border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 10px 30px -12px rgba(0,0,0,.25)}
h1{font-size:30px;font-weight:700;letter-spacing:-.03em}
.k{font-size:12px;font-weight:600;color:#8a8a8f;text-transform:uppercase;letter-spacing:.08em}
.cap{font-size:12px;color:#8a8a8f;margin-top:7px}
.foot{position:absolute;left:36px;right:36px;bottom:16px;display:flex;justify-content:space-between;font-size:11px;color:#9a9a9f}
ul{list-style:none;font-size:12.5px;line-height:1.42;color:#3a3a3e}
li{padding:5px 0 5px 14px;position:relative;border-top:1px solid #efefef}
li:before{content:'';position:absolute;left:2px;top:11.5px;width:5px;height:5px;border-radius:50%;background:#1a1a1c}`;
const foot = p => `<div class="foot"><span>Calendrier — maquettes, quatre looks, mêmes données (Anne Muller, semaine 52, 21.–27.12.2026)</span><span>${p}</span></div>`;
const pages = [];
pages.push(`<div class="pg"><div class="k">Temps › Calendrier</div><h1 style="margin:6px 0 4px">Calendrier des activités — quatre looks</h1>
 <div style="font-size:14px;color:#3a3a3e">Vue semaine, clair. Même semaine partout : 4 jours saisis, Noël férié, aujourd’hui jeudi 24.12 à 15:40, 7 activités à valider.</div>
 <div style="display:grid;grid-template-columns:640px 640px;justify-content:center;gap:24px 48px;margin-top:22px">${LOOKS.map(l => `<div><img src="${img(l, 'week-light')}" width="640" height="400"><div class="cap"><b style="color:#1a1a1c;font-size:13px">${NAME[l]}</b> · ${NOTES[l].tag}</div></div>`).join('')}</div>${foot(1)}</div>`);
LOOKS.forEach((l, i) => pages.push(`<div class="pg">
 <img src="${img(l, 'week-light')}" width="1040" height="650" style="position:absolute;left:36px;top:36px"><div class="cap" style="position:absolute;left:36px;top:692px">Semaine · clair · une personne</div>
 <div style="position:absolute;left:1100px;top:36px;width:464px"><img src="${img(l, 'week-dark')}" width="464" height="290"><div class="cap">Semaine · sombre · trois personnes superposées par couleur</div>
  <img src="${img(l, 'month-light')}" width="464" height="290" style="margin-top:14px"><div class="cap">Mois · clair</div></div>
 <div style="position:absolute;left:36px;top:724px;width:360px"><img src="${img(l, 'states-light')}" width="360" height="225"><div class="cap">États : survol (lundi), glisser vers 16:00 (jeudi), détail au clic (mercredi)</div></div>
 <div style="position:absolute;left:424px;top:722px;width:652px"><div style="display:flex;align-items:baseline;gap:12px"><h1 style="font-size:24px">${NAME[l]}</h1><span style="font-size:13px;color:#8a8a8f">${NOTES[l].tag}</span></div>
  <ul style="margin-top:8px;columns:2;column-gap:24px">${NOTES[l].points.map(x => `<li style="break-inside:avoid">${x}</li>`).join('')}</ul></div>
 <div style="position:absolute;left:1100px;top:680px;width:464px"><ul>${NOTES[l].states.map(x => `<li>${x}</li>`).join('')}</ul></div>
 ${foot(i + 2)}</div>`));
fs.writeFileSync('out-cal/board.html', `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${css}</style></head><body>${pages.join('')}</body></html>`);
const pp = await browser.newPage({ viewport: { width: 1600, height: 1080 } });
await pp.goto('file://' + process.cwd() + '/out-cal/board.html'); await pp.evaluate(() => document.fonts.ready); await pp.waitForTimeout(500);
await pp.pdf({ path: '../calendar.pdf', width: '1600px', height: '1080px', printBackground: true });
fs.mkdirSync('out-cal/pages', { recursive: true });
for (let i = 0; i < pages.length; i++) { await pp.evaluate(y => window.scrollTo(0, y), i * 1080); await pp.screenshot({ path: `out-cal/pages/page-${i + 1}.png` }); }
await browser.close();

if (htmlOut) {
  const b64 = (l, s) => `data:image/jpeg;base64,${fs.readFileSync(`out-cal/cal-${l}-${s}.jpg`).toString('base64')}`;
  const sec = l => `<section><header><h2>${NAME[l]}</h2><p>${NOTES[l].tag}</p></header>
   <figure class="big"><img src="${b64(l, 'week-light')}" alt="${NAME[l]} — semaine, clair"><figcaption>Semaine · clair · une personne</figcaption></figure>
   <div class="row">${[['week-dark', 'Semaine · sombre · trois personnes superposées'], ['month-light', 'Mois · clair'], ['states-light', 'États : survol, glisser, détail']].map(([s, c]) => `<figure><img src="${b64(l, s)}" alt="${NAME[l]} — ${c}" loading="lazy"><figcaption>${c}</figcaption></figure>`).join('')}</div>
   <ul>${NOTES[l].points.map(x => `<li>${x}</li>`).join('')}</ul></section>`;
  fs.writeFileSync(htmlOut, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Calendar board</title><style>
:root{--bg:#f4f4f5;--card:#fff;--text:#1a1a1c;--mut:#6b6b70;--line:#e4e4e7}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#141416;--card:#1d1d20;--text:#ededf0;--mut:#9a9aa2;--line:#2c2c30}}
:root[data-theme="dark"]{--bg:#141416;--card:#1d1d20;--text:#ededf0;--mut:#9a9aa2;--line:#2c2c30}
*{box-sizing:border-box;margin:0}body{background:var(--bg);color:var(--text);font:15px/1.5 Inter,system-ui,sans-serif;padding:32px 16px}
main{max-width:1240px;margin:0 auto}h1{font-size:30px;letter-spacing:-.02em}main>p{color:var(--mut);margin:4px 0 28px}
section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:24px;margin-bottom:28px}
header{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin-bottom:14px}h2{font-size:24px}header p{color:var(--mut)}
img{width:100%;height:auto;display:block;border-radius:8px;border:1px solid var(--line)}figure{margin:0}figcaption{font-size:13px;color:var(--mut);margin-top:6px}
.row{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:18px}@media (max-width:800px){.row{grid-template-columns:1fr}}
ul{margin-top:16px;padding-left:18px;color:var(--mut);font-size:14px;columns:2;column-gap:32px}@media (max-width:800px){ul{columns:1}}li{margin-bottom:4px;break-inside:avoid}
</style></head><body><main><h1>Calendar board</h1><p>Temps › Calendrier — maquettes des quatre looks. Anne Muller, semaine 52 (21.–27.12.2026), aujourd’hui jeudi 24.12 à 15:40.</p>${LOOKS.map(sec).join('')}</main></body></html>`);
}
console.log('pages', pages.length);
