<script lang="ts">
  import type { CalHue } from "./calendar";
  // What the calendar's colours and outlines mean: validated, to validate, and the hues shown (projects, or people when
  // several are shown). Drawn in the status bar, a corner of the calendar or its margin, as the look's `calLegend` says.
  // A hue's key is its short label, the full one in its tooltip. On a line, the keys that do not fit whole are left out,
  // never cut; in a column, a long key wraps between words.
  let { validated, toValidate, hues }: { validated: string; toValidate: string; hues: CalHue[] } = $props();
</script>

<span class="legend">
  <span class="key"><i class="sw settled"></i>{validated}</span>
  <span class="key"><i class="sw open"></i>{toValidate}</span>
  {#each hues as h, i (i)}<span class="key" title={h.title}><i class="sw hue" style:--hue={h.hue}></i>{h.label}</span>{/each}
</span>

<style>
  .legend {
    display: inline-flex;
    flex: 1;
    flex-wrap: wrap;
    height: max(1lh, var(--h-cal-swatch), var(--dot-cal-key));
    overflow: hidden;
    align-items: center;
    column-gap: var(--cal-legend-gap);
    row-gap: var(--s-1);
    min-width: 0;
    color: var(--text-muted);
    font-size: var(--fs-cal-legend);
    font-weight: var(--fw-cal-legend);
  }
  .key {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--s-3);
    white-space: nowrap;
  }
  .sw {
    --hue: var(--cal-hue-1);
    flex: none;
    width: var(--w-cal-swatch);
    height: var(--h-cal-swatch);
    border-radius: var(--r-cal-swatch);
  }
  .settled {
    background: color-mix(in srgb, var(--hue) var(--cal-tint), var(--cal-tint-base));
    box-shadow: inset var(--cal-swatch-bar) 0 0 var(--hue);
  }
  .open {
    background: var(--cal-open-fill);
    box-shadow: inset var(--cal-swatch-bar) 0 0 var(--hue), inset 0 0 0 var(--bw) color-mix(in srgb, var(--hue) var(--cal-swatch-open), var(--border));
  }
  .hue {
    width: var(--dot-cal-key);
    height: var(--dot-cal-key);
    border-radius: var(--r-cal-key);
    background: var(--hue);
  }
</style>
