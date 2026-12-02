<script lang="ts">
  import { scaleLinear } from "d3-scale";
  import type { Row } from "../api/contract";
  import Frame from "./Frame.svelte";
  import { clip, num, textWidth, type Axis, type Pick, type Series } from "./chart";
  import { look } from "../ds/look.svelte";
  import { t } from "../labels/i18n.svelte";

  // Per row, the actual against its target on a common scale: the target as a track, the actual over it, what
  // exceeds the target in the negative color.
  let { rows, x, actual, target, title, onpick }: { rows: Row[]; x: Axis; actual: Series; target: Series; title: string; onpick?: Pick } =
    $props();

  // The track and the bar over it are the look's heights; the bar centred on the track.
  const TRACK = $derived(look.size.track);
  const BAR = $derived(look.size.trackBar);
  const height = $derived(rows.length * (look.form.meter === "over" ? TRACK + BAR + 16 : look.size.chartRow));
  const pad = $derived((look.size.chartRow - TRACK) / 2);
  const items = $derived(
    rows.map((r) => {
      const a = num(r, actual.key);
      const g = num(r, target.key);
      return { r, a, g, label: x.fmt(r[x.key]), value: `${actual.fmt(a)} / ${target.fmt(g)}`, over: a > g };
    }),
  );

  // legend: list, side: a row's name reads from the start of the chart.
  const lead = $derived(look.form.legend !== "inline");
  // meter: over: the name and the figures on a line over the bar; the bar takes the width, the larger of the actual and
  // the target its end: the actual up to the target, a gap, the rest of the target as a track closed by a stop, or
  // what exceeds the target in the negative colour.
  const over = $derived(look.form.meter === "over");
  const GAP = 4;

  function layout(w: number) {
    const left = Math.min(w * 0.35, Math.max(...items.map((i) => textWidth(i.label)), 20) + 10);
    const right = Math.max(...items.map((i) => textWidth(i.value)), 20) + 10;
    const s = scaleLinear()
      .domain([0, Math.max(1e-9, ...items.flatMap((i) => [i.a, i.g]))])
      .range([left, w - right]);
    return { left, s, w };
  }
</script>

<!-- legend: list, side: the bar over its track says what it measures; only the inline legend names them. -->
<Frame {title} {height} caption={actual.unit === 60 ? t("ui.unit.min") : undefined} legend={look.form.legend === "inline" ? [{ label: actual.label, color: "var(--progress-bar)" }, { label: target.label, color: "var(--progress-track-rule)" }] : []}>
  {#snippet children(w, mark)}
    {@const g = layout(w)}
    {#if over}
      {#each items as it, i (i)}
        {@const y = i * (TRACK + BAR + 16)}
        {@const by = y + TRACK + 6}
        {@const s = scaleLinear().domain([0, Math.max(1e-9, it.a, it.g)]).range([0, w])}
        {@const done = s(Math.min(it.a, it.g))}
        <text class="label" x="0" y={y + TRACK / 2} dominant-baseline="middle">{clip(it.label, w - textWidth(it.value) - 16)}</text>
        <text class="value" class:over={it.over} x={w} y={y + TRACK / 2} text-anchor="end" dominant-baseline="middle">{it.value}</text>
        <rect class="bar" x="0" y={by} width={Math.max(0, done - (it.a === it.g ? 0 : GAP / 2))} height={BAR} rx={BAR / 2} {@attach mark(`${it.label} · ${it.value}`, done, y, onpick && (() => onpick(it.r)))} />
        {#if it.over}
          <rect class="over" x={done + GAP / 2} y={by} width={Math.max(0, w - done - GAP / 2)} height={BAR} rx={BAR / 2} />
        {:else if it.a < it.g}
          <rect class="rest" x={done + GAP / 2} y={by} width={Math.max(0, w - done - GAP / 2 - BAR - GAP)} height={BAR} rx={BAR / 2} />
          <rect class="bar" x={w - BAR} y={by} width={BAR} height={BAR} rx={BAR / 2} />
        {/if}
      {/each}
    {:else}
    {#each items as it, i (i)}
      {@const y = i * look.size.chartRow + pad}
      <text class="label" x={lead ? 0 : g.left - 8} y={y + TRACK / 2} text-anchor={lead ? "start" : "end"} dominant-baseline="middle">{clip(it.label, g.left - 10)}</text>
      <rect class="track" x={g.left} {y} width={g.s(it.g) - g.left} height={TRACK} rx={Math.min(TRACK / 2, 2)} />
      <rect
        class="bar"
        x={g.left}
        y={y + (TRACK - BAR) / 2}
        width={g.s(Math.min(it.a, it.g)) - g.left}
        height={BAR}
        rx={Math.min(BAR / 2, 1)}
        {@attach mark(`${it.label} · ${it.value}`, g.s(it.a), y, onpick && (() => onpick(it.r)))}
      />
      {#if it.over}<rect class="over" x={g.s(it.g)} y={y + (TRACK - BAR) / 2} width={g.s(it.a) - g.s(it.g)} height={BAR} rx={Math.min(BAR / 2, 1)} />{/if}
      <line class="target" x1={g.s(it.g)} x2={g.s(it.g)} y1={y} y2={y + TRACK} />
      <text class="value" class:over={it.over} x={w - 2} y={y + TRACK / 2} text-anchor="end" dominant-baseline="middle">{it.value}</text>
    {/each}
    {/if}
  {/snippet}
</Frame>

<style>
  .label {
    fill: var(--text);
  }
  .value {
    fill: var(--text-muted);
  }
  .value.over {
    fill: var(--negative);
  }
  .track {
    fill: var(--progress-track);
    stroke: var(--progress-track-rule);
  }
  .bar {
    fill: var(--progress-bar);
  }
  .rest {
    fill: var(--progress-track);
  }
  .over {
    fill: var(--negative);
  }
  .target {
    stroke: var(--progress-target);
  }
</style>
