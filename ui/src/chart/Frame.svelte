<script lang="ts">
  import type { Snippet } from "svelte";
  import { marker, type Mark, type Tip } from "./chart";
  import { look } from "../ds/look.svelte";

  // The SVG of a chart at its container's width, its legend and its tooltip.
  // `caption`: what a chart of one series spans or counts in (its months, its unit); the legend forms `list` and `side`
  // show it at the end of the title line, where a chart of several series names them.
  let {
    title,
    height,
    legend = [],
    caption,
    children,
  }: {
    title: string;
    height: number;
    legend?: { label: string; color: string; line?: boolean }[];
    caption?: string;
    children: Snippet<[number, Mark]>;
  } = $props();
  const aside = $derived(look.form.legend !== "inline" && !legend.length && caption);

  let width = $state(0);
  let tip = $state<Tip | null>(null);
  const mark = marker((t) => (tip = t));
</script>

<div class="chart">
  {#if aside}
    <p class="legend caption">{caption}</p>
  {/if}
  {#if legend.length}
    <ul class="legend">
      {#each legend as l (l.label)}<li><span class="swatch" class:line={l.line} style:background={l.color}></span>{l.label}</li>{/each}
    </ul>
  {/if}
  <div class="plot" bind:clientWidth={width}>
    {#if width}
      <svg role="img" aria-label={title} style:width="{width}px" style:height="{height}px" viewBox="0 0 {width} {height}">
        <title>{title}</title>
        {@render children(width, mark)}
      </svg>
    {/if}
    {#if tip}
      <div class="tip" role="tooltip" style:left="{Math.min(Math.max(tip.x, 80), width - 80)}px" style:top="{tip.y}px">{tip.text}</div>
    {/if}
  </div>
</div>

<style>
  .chart {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    min-width: 0;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-1) var(--s-5);
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--fs-caption);
    color: var(--text-muted);
  }
  /* legend: list, side: the series are named at the end of the tile's title line. */
  :global([data-form-legend="list"]) .legend,
  :global([data-form-legend="side"]) .legend {
    position: absolute;
    right: 0;
    top: calc(-1 * (var(--fs-section) * var(--lh) + var(--s-4)));
    height: calc(var(--fs-section) * var(--lh));
    align-items: center;
    gap: var(--s-6);
  }
  .caption {
    margin: 0;
  }
  .legend li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }
  .swatch {
    width: var(--swatch);
    height: var(--swatch);
    border-radius: var(--r-swatch);
  }
  /* A series drawn as a line is named by a dash. */
  .swatch.line {
    height: var(--h-swatch-line);
  }
  .plot {
    position: relative;
    min-width: 0;
  }
  svg {
    display: block;
    overflow: visible;
    font-size: var(--fs-caption);
    font-variant-numeric: tabular-nums;
  }
  svg :global(:focus-visible) {
    outline: var(--bw) solid var(--accent);
    outline-offset: var(--bw);
  }
  .tip {
    position: absolute;
    z-index: 3;
    transform: translate(-50%, calc(-100% - var(--s-3)));
    padding: var(--s-1) var(--s-3);
    border: var(--bw) solid var(--border);
    border-radius: var(--r-button);
    background: var(--bg-overlay);
    box-shadow: var(--shadow-overlay);
    font-size: var(--fs-caption);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
  }
</style>
