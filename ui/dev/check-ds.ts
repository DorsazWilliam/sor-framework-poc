// Design-system check, run by the UI build (SPEC §20 Looks). It fails on:
// - a visual value written in a component's styles: a colour, a font family, a font weight or line height, a duration,
//   or a length outside the layout properties (box dimensions, grid templates, offsets, media queries, a component's
//   own custom properties); a colour literal anywhere in a component;
// - a var(--x) that is neither a token nor a custom property a component declares (in its styles or a style:--x
//   directive), nor one of bits-ui (--bits-*);
// - a read of the current look's name (look.name) outside the session (preference) and the user menu (selector);
// - a read of a form (look.form, a data-form-<part> selector) outside ds/, shell/, grid/, screen/ and chart/: a
//   hand-made screen composes the design system's components.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { durationTokens, sizeTokens, themeTokens, valueTokens } from "../src/ds/lookdef.ts";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const looksDir = join(src, "ds", "looks");
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = walk(src).filter((f) => /\.(svelte|ts|css)$/.test(f) && !f.startsWith(join(src, "gen")));
const inLooks = (f: string) => f.startsWith(looksDir + sep);
const nameReaders = new Set([join(src, "app", "session.svelte.ts"), join(src, "shell", "UserMenu.svelte")]);
const formReader = (f: string) => ["ds", "shell", "grid", "screen", "chart"].some((d) => f.startsWith(join(src, d) + sep));

const lookNames = readdirSync(looksDir).filter((f) => f.endsWith(".ts") && f !== "index.ts").map((f) => f.slice(0, -3));
const tokens = new Set<string>([...sizeTokens, ...durationTokens, ...valueTokens, ...themeTokens]);

const layout = new Set([
  "width", "min-width", "max-width", "height", "min-height", "max-height",
  "grid-template-columns", "grid-template-rows", "grid-template", "left", "right", "top", "bottom", "inset",
]);
const colour = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|\b(white|black|red|green|blue|gray|grey|yellow|orange|purple|pink)\b/i;
const length = /(^|[^\w.#-])-?(\d*\.)?\d+(px|em|rem|pt)\b/g;
const duration = /(^|[^\w.-])(\d*\.)?\d+m?s\b/;

const errors: string[] = [];
const text = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const lineAt = (s: string, i: number) => s.slice(0, i).split("\n").length;
const report = (f: string, s: string, i: number, msg: string) => errors.push(`${relative(src, f)}:${lineAt(s, i)}: ${msg}`);

// Style text of a file with its offset in the file; comments blanked out (line breaks kept).
const styles = (f: string, s: string): { css: string; at: number }[] => {
  const blocks = f.endsWith(".css") ? [{ css: s, at: 0 }] : [...s.matchAll(/(<style[^>]*>)([\s\S]*?)<\/style>/g)].map((m) => ({ css: m[2], at: m.index! + m[1].length }));
  return blocks.map((b) => ({ ...b, css: b.css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")) }));
};

const declared = new Set<string>();
for (const [f, s] of text) {
  for (const { css } of styles(f, s)) for (const m of css.matchAll(/(?<!var\()--([\w-]+)\s*:/g)) declared.add(m[1]);
  for (const m of s.matchAll(/\bstyle:--([\w-]+)/g)) declared.add(m[1]);
}

for (const [f, s] of text) {
  for (const { css, at } of styles(f, s)) {
    for (const m of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
      const [, prop, raw] = m;
      const value = raw.replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, "").trim();
      const fail = (what: string) => report(f, s, at + m.index!, `${what} in "${prop}: ${raw.trim()}"`);
      if (prop.startsWith("--")) continue;
      if (colour.test(value)) fail("colour");
      if ((prop === "font" || prop === "font-family") && value.replace(/\binherit\b|\//g, "").trim()) fail("font");
      if ((prop === "font-weight" || prop === "line-height") && /\d/.test(value)) fail("font value");
      if (duration.test(value)) fail("duration");
      if (!layout.has(prop) && [...value.matchAll(length)].some((l) => parseFloat(l[0].replace(/^[^\d.-]/, "")) !== 0)) fail("length");
    }
  }
  if (!inLooks(f) && !f.endsWith(".css")) {
    const code = s.replace(/<style[^>]*>[\s\S]*?<\/style>/g, (c) => c.replace(/[^\n]/g, " "));
    for (const m of code.matchAll(/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/gi)) report(f, s, m.index!, `colour ${m[0]}`);
  }
  for (const m of s.matchAll(/var\(\s*--([\w-]+)\s*[,)]/g))
    if (!tokens.has(m[1]) && !declared.has(m[1]) && !m[1].startsWith("bits-")) report(f, s, m.index!, `var(--${m[1]}) is not a token`);
  if (!nameReaders.has(f)) for (const m of s.matchAll(/\blook\.name\b/g)) report(f, s, m.index!, "look.name read outside the session and the user menu");
  if (!formReader(f)) for (const m of s.matchAll(/\blook\.form\b|data-form-/g)) report(f, s, m.index!, `form read (${m[0]}) outside ds/, shell/, grid/, screen/, chart/`);
}

if (errors.length) {
  console.error(`check-ds: ${errors.length} problem(s)\n${errors.join("\n")}`);
  process.exit(1);
}
console.log(`check-ds: ${files.length} files, ${tokens.size} tokens, looks ${lookNames.join(", ")}: ok`);
