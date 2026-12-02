<script lang="ts">
  import { arc, pie, type PieArcDatum } from "d3-shape";
  import type { Row } from "../api/contract";
  import Frame from "./Frame.svelte";
  import { num, type Axis, type Pick, type Series } from "./chart";
  import { t } from "../labels/i18n.svelte";
  import { look } from "../ds/look.svelte";

  // Parts of a whole: five at most, the smallest merged into « Autres ».
  let { rows, x, value, title, onpick, height = 200 }: { rows: Row[]; x: Axis; value: Series; title: string; onpick?: Pick; height?: number } =
    $props();

  type Part = { label: string; v: number; row?: Row };
  const parts = $derived.by(() => {
    const all: Part[] = rows.map((r) => ({ label: x.fmt(r[x.key]), v: num(r, value.key), row: r })).sort((a, b) => b.v - a.v);
    if (all.length <= 5) return all;
    return [...all.slice(0, 4), { label: t("ui.others"), v: all.slice(4).reduce((s, p) => s + p.v, 0) }];
  });
  const total = $derived(parts.reduce((s, p) => s + p.v, 0));
  const pct = (v: number) => `${Math.round((100 * v) / (total || 1))} %`;
  const arcs = $derived(pie<Part>().value((p) => Math.max(0, p.v)).sort(null)(parts));
  const r = $derived(height / 2 - 2);
  // A part's colour, in the look's order of parts.
  const color = (i: number) => `var(--part-${(i % 6) + 1})`;
  // The legend forms `list` and `side`: the parts listed with their shares, under the ring or beside it; the ring's
  // centre names the unit.
  const list = $derived(look.form.legend !== "inline");
  const side = $derived(look.form.legend === "side");
  const unit = $derived(list && value.unit === 60 ? t("ui.unit.min") : "");
  const shape = $derived(arc<PieArcDatum<Part>>().innerRadius(r - look.size.ring).outerRadius(r).padAngle(0.01));
</script>

<div class="donut" class:side style:--donut-size="{height}px">
<Frame {title} {height} legend={list ? [] : parts.map((p, i) => ({ label: `${p.label} ${pct(p.v)}`, color: color(i) }))}>
  {#snippet children(w, mark)}
    <g transform="translate({w / 2},{height / 2})">
      {#each arcs as a, i (i)}
        {@const [cx, cy] = shape.centroid(a)}
        <path
          d={shape(a)}
          fill={color(i)}
          {@attach mark(`${a.data.label} · ${value.fmt(a.data.v)} (${pct(a.data.v)})`, w / 2 + cx, height / 2 + cy, a.data.row && onpick && (() => onpick(a.data.row!)))}
        />
      {/each}
      <text class="total" text-anchor="middle" dominant-baseline="middle">{value.fmt(total)}</text>
      {#if unit}<text class="unit" text-anchor="middle" y={look.size.chartRow}>{unit}</text>{/if}
    </g>
  {/snippet}
</Frame>
{#if list}
  <ul class="parts">
    {#each parts as p, i (i)}
      <li><span class="dot" style:background={color(i)}></span>{p.label}<b>{pct(p.v)}</b></li>
    {/each}
  </ul>
{/if}
</div>

<style>
  .unit {
    fill: var(--text-muted);
    font-size: var(--fs-caption);
  }
  .parts {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .parts li {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    padding: var(--s-3) 0;
    border-bottom: var(--parts-rule);
    color: var(--part-name);
  }
  /* legend: side: the ring at the start, its parts beside it, in small type. */
  .donut {
    display: contents;
  }
  .donut.side {
    display: flex;
    align-items: center;
    gap: var(--s-6);
  }
  .donut.side > :global(.chart) {
    flex: none;
    width: var(--donut-size);
  }
  .side .parts {
    flex: 1;
    min-width: 0;
    font-size: var(--fs-grid-head);
  }
  .side .parts li {
    row-gap: var(--s-1);
    white-space: nowrap;
  }
  /* A part's share, at the end of its line, or under its name in its own size (a look's tokens). */
  .parts li {
    flex-wrap: wrap;
  }
  .parts b {
    flex-basis: var(--part-share-basis);
    margin-left: var(--part-share-inset);
    color: var(--text);
    font-size: var(--fs-part-share);
    font-weight: var(--fw-part-share);
    font-variant-numeric: tabular-nums;
  }
  .dot {
    width: var(--swatch);
    height: var(--swatch);
    border-radius: 50%;
  }
  .total {
    fill: var(--text);
    font-size: var(--fs-donut);
    font-weight: var(--fw-donut);
  }
</style>
