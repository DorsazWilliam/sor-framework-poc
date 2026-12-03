<script lang="ts">
  import Icon from "../Icon.svelte";
  import { fmtDuration } from "../format";
  import { look } from "../look.svelte";
  import { i18n } from "../../labels/i18n.svelte";
  import type { CalDay, CalLabels } from "./calendar";

  // A day's head in the week, in the look's `dayHead` form: its number and name, done / due over a meter and its state
  // (`meter`); its name and number on a line, done / due and a state dot under it (`line`); its name in capitals over its
  // number in a circle, done / due under it (`circle`); a large light numeral, a hairline under it that fills with the
  // day's hours (`numeral`). Today is marked in each; a locked day carries the lock.
  let { day, today, labels }: { day: CalDay; today: boolean; labels: CalLabels } = $props();

  const form = $derived(look.form.dayHead);
  const d = $derived(new Date(`${day.date}T12:00`));
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${i18n.lang}-CH`, o).format(d);
  const n = $derived(d.getDate());
  const short = $derived(fmt({ weekday: "short" }));
  const long = $derived(fmt({ weekday: "long" }));
  const pct = $derived(day.due ? Math.min(100, (100 * day.done) / day.due) : 0);
  const state = $derived(day.holiday && !day.blocks ? "holiday" : day.open ? "open" : day.validated ? "validated" : "");
</script>

<div class="dayhead" class:today data-date={day.date} data-state={state || undefined}>
  {#if form === "line"}
    <div class="top"><span class="name">{short}</span><span class="n">{n}</span>{#if day.locked}<span class="lock" title={labels.locked}><Icon name="day-locked" /></span>{/if}</div>
    <div class="sums">
      <span>{fmtDuration(day.done)} / {fmtDuration(day.due)}</span>
      {#if state === "validated"}<span class="st ok"><i class="dot"></i>{labels.dayValidated.toLowerCase()}</span>{:else if state === "open"}<span class="st warn"><i class="dot"></i>{labels.nToValidate(day.open)}</span>{/if}
    </div>
  {:else if form === "circle"}
    <span class="name">{short.toUpperCase()}</span>
    <span class="n">{n}</span>
    <span class="sums">{fmtDuration(day.done)} / {fmtDuration(day.due)}{#if state === "validated"}&nbsp;<Icon name="checked" />{/if}{#if day.locked}&nbsp;<Icon name="day-locked" />{/if}</span>
  {:else if form === "numeral"}
    <div class="top">
      <span class="n">{n}</span><span class="name">{short}</span>
      {#if day.locked}<span class="lock" title={labels.locked}><Icon name="day-locked" /></span>{/if}
      {#if state === "open"}<span class="st open"><i class="dot"></i>{day.open}</span>{:else if state === "validated"}<span class="st done"><Icon name="checked" /></span>{/if}
    </div>
    <div class="sums">{#if day.holiday}{day.holiday}{:else}<b>{fmtDuration(day.done)}</b> / {fmtDuration(day.due)}{/if}</div>
    <div class="meter"><span style:width="{pct}%"></span></div>
  {:else}
    <div class="top">
      <span class="n">{n}</span><span class="name">{long}</span>
      {#if day.locked}<span class="lock" title={labels.locked}><Icon name="day-locked" /></span>{/if}
      <span class="sums"><b>{fmtDuration(day.done)}</b> / {fmtDuration(day.due)}</span>
    </div>
    <div class="bottom">
      <div class="meter" class:full={pct >= 100}><span style:width="{pct}%"></span></div>
      {#if state === "validated"}<span class="st ok"><Icon name="validated" />{labels.dayValidated}</span>
      {:else if state === "open"}<span class="st warn"><Icon name="to-validate" />{labels.nToValidate(day.open)}</span>
      {:else if state === "holiday"}<span class="st">{labels.holiday}</span>{/if}
    </div>
  {/if}
</div>

<style>
  .dayhead {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: var(--h-cal-head); /* never less, and never clipping what it holds */
    padding: var(--pad-cal-head);
    border-left: var(--cal-head-rule);
    background: var(--cal-head-fill);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .dayhead > * {
    flex: none;
  }
  .top {
    display: flex;
    align-items: baseline;
    gap: var(--s-3);
    min-width: 0;
  }
  .n {
    font-size: var(--fs-cal-day);
    font-weight: var(--fw-cal-day);
    line-height: var(--lh-cal-day);
    letter-spacing: var(--tracking-cal-day);
  }
  .name {
    color: var(--text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .today .n,
  .today .name {
    color: var(--cal-today);
  }
  .today .name {
    font-weight: var(--fw-cal-today-name);
  }
  .sums {
    color: var(--text-muted);
    font-size: var(--fs-cal-sums);
  }
  .sums b {
    color: var(--text);
    font-weight: var(--fw-semibold);
  }
  .lock {
    display: flex;
    color: var(--text-muted);
  }
  :global(.dayhead svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .st {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    color: var(--text-muted);
  }
  .st.ok {
    color: var(--positive);
  }
  .st.warn {
    color: var(--warning);
  }
  .dot {
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: currentColor;
  }
  .meter {
    position: relative;
    height: var(--h-meter);
    border-radius: var(--r-bar);
    background: var(--meter-track);
    overflow: hidden;
  }
  .meter span {
    display: block;
    height: 100%;
    background: var(--mark);
  }
  .meter.full span {
    background: var(--positive);
  }

  /* meter: number and name, done / due at the end; meter and state under them; today: a bar on top. */
  .top > .sums {
    margin-left: auto;
  }
  .bottom {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    margin-top: var(--s-1);
    font-size: var(--fs-caption);
  }
  .bottom .meter {
    flex: 1;
  }
  :global([data-form-dayhead="meter"]) .today {
    box-shadow: inset 0 var(--w-cal-today) 0 var(--cal-today);
  }
  :global([data-form-dayhead="meter"]) .today .n {
    font-weight: var(--fw-cal-today);
  }

  /* line: name and number on a line (today: the number in a filled circle), done / due and a state dot under it. */
  :global([data-form-dayhead="line"]) .top {
    align-items: center;
    height: var(--h-cal-day-line);
    font-size: var(--fs-cal-day);
  }
  :global([data-form-dayhead="line"]) .name {
    color: var(--text);
  }
  :global([data-form-dayhead="line"]) .n {
    display: grid;
    place-items: center;
    min-width: var(--h-cal-day-line);
    height: var(--h-cal-day-line);
    border-radius: 50%;
  }
  :global([data-form-dayhead="line"]) .today .n {
    background: var(--cal-today);
    color: var(--text-on-accent);
    font-weight: var(--fw-cal-today);
  }
  :global([data-form-dayhead="line"]) .sums {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    margin-top: var(--s-1);
  }
  :global([data-form-dayhead="line"]) .st.warn {
    color: var(--warning-bright);
  }

  /* circle: centred; the name in capitals over the number in a circle, filled today; done / due under it. */
  :global([data-form-dayhead="circle"]) .dayhead {
    align-items: center;
  }
  :global([data-form-dayhead="circle"]) .name {
    font-size: var(--fs-caption);
    font-weight: var(--fw-cal-today-name);
    letter-spacing: var(--tracking-label);
  }
  :global([data-form-dayhead="circle"]) .n {
    display: grid;
    place-items: center;
    width: var(--h-cal-day-line);
    height: var(--h-cal-day-line);
    margin-top: var(--s-1);
    border-radius: 50%;
  }
  :global([data-form-dayhead="circle"]) .today .n {
    background: var(--cal-today);
    color: var(--text-on-accent);
  }
  :global([data-form-dayhead="circle"]) .today .name {
    color: var(--cal-today);
  }
  :global([data-form-dayhead="circle"]) .sums {
    display: flex;
    align-items: center;
    margin-top: var(--s-1);
  }
  :global([data-form-dayhead="circle"]) [data-state="open"] .sums {
    color: var(--negative);
  }

  /* numeral: a large light numeral and the day's name; its state at the end; done / due; a hairline that fills. */
  :global([data-form-dayhead="numeral"]) .dayhead > .meter {
    position: absolute;
    left: var(--cal-head-inset);
    right: var(--cal-head-inset);
    bottom: var(--s-2);
    height: var(--bw);
    overflow: visible;
    border-radius: 0;
    background: var(--border);
  }
  :global([data-form-dayhead="numeral"]) .dayhead > .meter span {
    height: var(--w-mark);
    margin-top: calc(var(--bw) / -2);
    background: var(--text);
  }
  :global([data-form-dayhead="numeral"]) [data-state="holiday"] .n {
    color: var(--text-disabled);
  }
  :global([data-form-dayhead="numeral"]) .st {
    margin-left: auto;
    font-size: var(--fs-caption);
  }
  :global([data-form-dayhead="numeral"]) .st.open {
    color: var(--accent);
  }
  :global([data-form-dayhead="numeral"]) .st.done {
    color: var(--text-disabled);
  }
  :global([data-form-dayhead="numeral"]) .sums {
    margin-top: var(--s-1);
  }
</style>
