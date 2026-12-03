// Open-licence icon sets: Lucide (ISC), Material Symbols (Apache-2.0), Tabler (MIT), Fluent System Icons (MIT).
import fs from 'node:fs';
const cache = new Map();
const read = p => { if (!cache.has(p)) cache.set(p, fs.readFileSync(p, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim()); return cache.get(p); };
const sized = (svg, size, extra = '') => svg.replace(/<svg([^>]*)>/, (m, a) => `<svg${a.replace(/\s(width|height|class)="[^"]*"/g, '')} width="${size}" height="${size}" style="display:block;flex:none" ${extra}>`);
// Lucide: stroke icons
export const L = (n, size = 16, color = 'currentColor', sw = 1.75) =>
  sized(read(`node_modules/lucide-static/icons/${n}.svg`), size).replace(/stroke="currentColor"/, `stroke="${color}"`).replace(/stroke-width="[^"]*"/, `stroke-width="${sw}"`);
// Tabler outline: thin stroke for Mac native
export const T = (n, size = 16, color = 'currentColor', sw = 1.5) =>
  sized(read(`node_modules/@tabler/icons/icons/outline/${n}.svg`), size).replace(/stroke="currentColor"/, `stroke="${color}"`).replace(/stroke-width="[^"]*"/, `stroke-width="${sw}"`);
// Material Symbols (outlined, weight 400); fill variant with '-fill'
export const M = (n, size = 24, color = 'currentColor', fill = false) =>
  sized(read(`node_modules/@material-symbols/svg-400/outlined/${n}${fill ? '-fill' : ''}.svg`), size, `fill="${color}"`);
// Fluent System Icons (MIT), regular or filled, drawn for 12, 16 or 20 px: the set of graphite
let fluent;
export const F = (n, size = 16, color = 'currentColor') => {
  fluent ??= JSON.parse(fs.readFileSync('node_modules/@iconify-json/fluent/icons.json', 'utf8'));
  const i = fluent.icons[n]; if (!i) throw new Error('fluent icon ' + n);
  const w = i.width || fluent.width, h = i.height || fluent.height;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${w} ${h}" style="display:block;flex:none;color:${color}">${i.body}</svg>`;
};
