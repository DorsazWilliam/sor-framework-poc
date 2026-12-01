// usage: node render.mjs [takeIds...]  -> html/ + png/ (1x) + png2x/
import { chromium } from 'playwright';
import fs from 'node:fs';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['1', '2', '3', '4', '5', '6'];
for (const d of ['html', 'png', 'png2x']) fs.mkdirSync(d, { recursive: true });
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
for (const scale of process.env.FINAL ? [1, 2] : [1]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale });
  for (const id of ids) {
    const t = (await import(`./${id.startsWith("f") ? id : "t" + id}.mjs?${Date.now()}`)).default;
    for (const s of Object.keys(t)) {
      const f = `html/take${id}-${s}.html`;
      fs.writeFileSync(f, t[s]());
      await page.goto('file:///' + process.cwd().replace(/\\/g, '/') + '/' + f);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      await page.screenshot(scale === 1 ? { path: `png/take${id}-${s}.png` } : { path: `png2x/take${id}-${s}.jpg`, type: 'jpeg', quality: 88 });
    }
  }
  await page.close();
}
await browser.close();
console.log('ok', ids.join(','));
