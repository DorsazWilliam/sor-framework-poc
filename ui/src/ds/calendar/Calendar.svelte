<script lang="ts">
  import type { Snippet } from "svelte";
  import { look } from "../look.svelte";
  import CalLegend from "./CalLegend.svelte";
  import CalMonth from "./CalMonth.svelte";
  import CalPane from "./CalPane.svelte";
  import CalWeek from "./CalWeek.svelte";
  import Primary, { type PrimaryAction } from "../Primary.svelte";
  import type { CalBlock, CalDay, CalLabels, CalPerson, CalSummary } from "./calendar";

  // The design system's calendar (SPEC §20 Calendrier): its pane or margin, the week or the month, the legend where the
  // look puts it (`calLegend`: the screen hands it to the status bar, or it sits in a corner or in the margin). The
  // screen gives days, blocks, people and sums, and is told what the user does; it reads no form. The screen's primary
  // action floats where the look floats it (`primary` form `fab`): in the pane's drawer, else over the calendar.
  type Cursor = { date: string; min: number };
  let {
    view,
    days,
    blocks,
    today,
    now,
    anchor,
    people,
    others,
    summary,
    labels,
    hues,
    selected = null,
    cursor = $bindable(null),
    nav,
    canCreate,
    card,
    onpick,
    ontoggle,
    onchoose,
    onadd,
    onday,
    oncreate,
    primary,
    onvalidate,
    onmove,
    onresize,
    onopen,
    onedit,
    onduplicate,
    ondelete,
    onescape,
  }: {
    view: "week" | "month";
    days: CalDay[];
    blocks: CalBlock[];
    today: string;
    now: number;
    anchor: string;
    people: CalPerson[];
    others: { id: number; name: string }[];
    summary: CalSummary;
    labels: CalLabels;
    hues: { label: string; hue: string }[];
    selected?: string | null;
    cursor?: Cursor | null;
    nav: { prev: string; next: string };
    canCreate: (date: string) => boolean;
    card?: Snippet<["left" | "right"]>;
    onpick: (iso: string) => void;
    ontoggle: (id: number) => void;
    onchoose: (id: number) => void;
    onadd: (id: number) => void;
    onday: (iso: string) => void;
    oncreate: (date: string, start: number, dur: number | null, typed?: string) => void;
    primary?: PrimaryAction;
    onvalidate?: () => void;
    onmove: (key: string, date: string, start: number) => void;
    onresize: (key: string, dur: number) => void;
    onopen: (key: string) => void;
    onedit: (key: string) => void;
    onduplicate: (key: string) => void;
    ondelete: (key: string) => void;
    onescape: () => void;
  } = $props();

  const legendForm = $derived(look.form.calLegend);
  const shownDates = $derived(new Set(days.filter((d) => d.inMonth !== false).map((d) => d.date)));
</script>

{#snippet legend()}<CalLegend validated={labels.validated} toValidate={labels.toValidate} {hues} />{/snippet}

<div class="calendar" data-view={view}>
  {#if !(view === "month" && look.form.calPane === "margin")}
  <CalPane
    {people}
    {others}
    {summary}
    {labels}
    {anchor}
    {today}
    {nav}
    marked={(iso) => shownDates.has(iso)}
    legend={legendForm === "margin" ? legend : undefined}
    {onpick}
    {ontoggle}
    {onchoose}
    {onadd}
    {primary}
    {onvalidate}
  />
  {/if}
  <div class="main">
    {#if view === "month"}
      <CalMonth {days} {blocks} {today} {labels} {onday} />
    {:else}
      <CalWeek
        {days}
        {blocks}
        {today}
        {now}
        {labels}
        {selected}
        bind:cursor
        {canCreate}
        {card}
        {oncreate}
        {onmove}
        {onresize}
        {onopen}
        {onedit}
        {onduplicate}
        {ondelete}
        {onescape}
      />
    {/if}
    {#if primary && look.form.calPane !== "drawer"}<div class="float"><Primary place="fab" action={primary} /></div>{/if}
    {#if legendForm === "corner"}<div class="corner">{@render legend()}</div>{/if}
  </div>
</div>

<style>
  .calendar {
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    gap: var(--cal-gap);
    padding: var(--inset-content);
    background: var(--cal-bg);
    font-variant-numeric: tabular-nums;
  }
  .main {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  .float {
    position: absolute;
    right: var(--s-7);
    bottom: var(--s-7);
    z-index: 3;
  }
  .float:empty {
    display: none;
  }
  .corner {
    display: flex;
    justify-content: flex-end;
    padding: var(--pad-cal-corner);
  }
</style>
