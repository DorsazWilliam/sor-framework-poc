<script lang="ts">
  import IconButton from "../IconButton.svelte";
  import { i18n } from "../../labels/i18n.svelte";
  import { addMonths, firstOfMonth, monthGrid, weekday } from "./calendar";

  // A month to pick a day from: the days shown are marked, today in the look's colour for it. Its own arrows page
  // through the months without moving the calendar; a picked day moves it there.
  let {
    anchor,
    today,
    marked,
    onpick,
    prev,
    next,
  }: { anchor: string; today: string; marked: (iso: string) => boolean; onpick: (iso: string) => void; prev: string; next: string } = $props();

  let shift = $state(0);
  // The month shown follows the calendar until its arrows are used.
  let base = $state("");
  $effect(() => {
    if (firstOfMonth(anchor) !== base) {
      base = firstOfMonth(anchor);
      shift = 0;
    }
  });
  const month = $derived(addMonths(base || firstOfMonth(anchor), shift));
  const days = $derived(monthGrid(month));
  const title = $derived(new Intl.DateTimeFormat(`${i18n.lang}-CH`, { month: "long", year: "numeric" }).format(new Date(`${month}T12:00`)));
  const names = $derived(days.slice(0, 7).map((d) => new Intl.DateTimeFormat(`${i18n.lang}-CH`, { weekday: "narrow" }).format(new Date(`${d}T12:00`))));
</script>

<div class="mini">
  <div class="mini-head">
    <span class="title">{title}</span>
    <IconButton icon="previous" label={prev} onclick={() => shift--} />
    <IconButton icon="next" label={next} onclick={() => shift++} />
  </div>
  <div class="days">
    {#each names as n, i (i)}<span class="name">{n}</span>{/each}
    {#each days as d (d)}
      <button
        type="button"
        class="day"
        class:out={d.slice(0, 7) !== month.slice(0, 7)}
        class:marked={marked(d)}
        class:first={marked(d) && (weekday(d) === 0 || !marked(days[days.indexOf(d) - 1]))}
        class:last={marked(d) && (weekday(d) === 6 || !marked(days[days.indexOf(d) + 1]))}
        aria-current={d === today ? "date" : undefined}
        onclick={() => onpick(d)}>{+d.slice(8)}</button
      >
    {/each}
  </div>
</div>

<style>
  .mini {
    font-size: var(--fs-cal-mini);
  }
  .mini-head {
    display: flex;
    align-items: center;
    gap: var(--s-1);
    padding: var(--pad-cal-mini-head);
  }
  .title {
    flex: 1;
    font-size: var(--fs-cal-mini-title);
    font-weight: var(--fw-cal-mini-title);
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, var(--w-cal-mini-day));
    row-gap: var(--cal-mini-gap);
  }
  .name {
    display: grid;
    place-items: center;
    height: var(--h-cal-mini-name);
    color: var(--text-muted);
    font-size: var(--fs-caption);
    font-weight: var(--fw-cal-mini-name);
    text-transform: var(--cal-mini-case);
  }
  .day {
    display: grid;
    place-items: center;
    height: var(--h-cal-mini-day);
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: center;
    cursor: pointer;
  }
  .day.out {
    color: var(--text-disabled);
  }
  .day.marked {
    background: var(--cal-mini-sel);
    color: var(--cal-mini-sel-text);
    border-radius: var(--r-cal-mini-sel);
  }
  .day.marked.first {
    border-top-left-radius: var(--r-cal-mini-end);
    border-bottom-left-radius: var(--r-cal-mini-end);
  }
  .day.marked.last {
    border-top-right-radius: var(--r-cal-mini-end);
    border-bottom-right-radius: var(--r-cal-mini-end);
  }
  .day[aria-current="date"] {
    background: radial-gradient(circle closest-side, var(--cal-today) 0 calc(100% - var(--s-0)), transparent 100%);
    color: var(--text-on-accent);
    font-weight: var(--fw-semibold);
  }
  .day.marked[aria-current="date"] {
    background: radial-gradient(circle closest-side, var(--cal-today) 0 calc(100% - var(--s-0)), transparent 100%), var(--cal-mini-sel);
  }
  .day:hover:not([aria-current="date"]) {
    background: var(--hover);
  }
</style>
