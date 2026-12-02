// A person's mark (SPEC §20 Looks): the initials of a name and one of the look's identity hues, chosen from them.
export function initials(name: string) {
  const w = name.split(/[\s/–-]+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] ?? "").slice(0, 2)).toUpperCase();
}

export const hue = (s: string) => `var(--hue-${1 + ([...s].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) >>> 0) % 8})`;
