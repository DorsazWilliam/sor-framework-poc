// Code that lays out by pixels reads its sizes here, from the tokens, never a constant of its own.
const read = () => {
  const s = getComputedStyle(document.documentElement);
  const px = (token: string) => parseFloat(s.getPropertyValue(token));
  return { row: px("--h-row"), group: px("--h-group"), head: px("--h-grid-header"), chartRow: px("--h-chart-row"), check: px("--w-check") };
};

export const sizes = $state(read());
