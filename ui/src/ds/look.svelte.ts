// The look: a set of token values chosen by <html data-look> (SPEC §20 Looks). Code that lays out by pixels reads
// its sizes here, from the tokens of the current look, never a constant of its own.
export const looks = ["dense", "glass"] as const;
export type Look = (typeof looks)[number];

const read = () => {
  const s = getComputedStyle(document.documentElement);
  const px = (token: string) => parseFloat(s.getPropertyValue(token));
  return { row: px("--h-row"), group: px("--h-group"), head: px("--h-grid-header"), chartRow: px("--h-chart-row"), check: px("--w-check") };
};

export const sizes = $state(read());

export function applyLook(look: Look) {
  document.documentElement.dataset.look = look;
  Object.assign(sizes, read());
}
