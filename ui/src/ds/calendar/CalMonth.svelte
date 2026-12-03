<script lang="ts">
  import Icon from "../Icon.svelte";
  import { fmtDuration, fmtTime } from "../format";
  import { look } from "../look.svelte";
  import { i18n } from "../../labels/i18n.svelte";
  import { isoWeek, spans, weekday, type CalBlock, type CalDay, type CalLabels } from "./calendar";

  // The month: a cell per day, Monday first, the weekend as wide as the look's `weekend` form allows. A day's activities
  // summed up in the look's `calMonth` form: lines with time and task on a bar of the project's hue (`lines`); a dot
  // (ring: to validate), the task, the time at the end (`dots`); dot, time and task under a centred head (`chips`); a
  // strip of segments as long as each activity, its first two tasks, "+ n" (`strip`). As many lines as the cell holds,
  // then "n more". Full days of absence in a row are one bar across their days, over the first line. A click on a day opens
  // its week.
  let { days, blocks, today, labels, onday }: { days: CalDay[]; blocks: CalBlock[]; today: string; labels: CalLabels; onday: (date: string) => void } =
    $props();

  const form = $derived(look.form.calMonth);
  const narrow = $derived(look.form.weekend === "narrow" || look.form.weekend === "folded");
  const weeks = $derived(Array.from({ length: days.length / 7 }, (_, w) => days.slice(w * 7, w * 7 + 7)));
  const byDay = $derived(
    new Map(days.map((d) => [d.date, blocks.filter((b) => b.date === d.date && !b.allDay).sort((a, b) => a.start - b.start)])),
  );
  const bars = $derived(weeks.map((w) => spans(blocks, w.map((d) => d.date))));
  const spanned = $derived(new Set(bars.flat().flatMap((s) => days.slice(days.findIndex((d) => d.date === s.from)).slice(0, s.days).map((d) => d.date))));
  const lead = $derived(form === "strip" ? 1 : 0);
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${i18n.lang}-CH`, o).format(new Date(`${iso}T12:00`));
  const head = (iso: string) =>
    form === "lines" ? fmt(iso, { weekday: "long" }) : form === "chips" ? fmt(iso, { weekday: "short" }).toUpperCase() : fmt(iso, { weekday: "short" });
  // A month's first day carries the month's name.
  const num = (iso: string) => (iso.endsWith("-01") && form !== "strip" ? fmt(iso, { day: "numeric", month: "short" }) : String(+iso.slice(8)));
  const sums = (d: CalDay) => (d.due || d.done ? `${fmtDuration(d.done)} / ${fmtDuration(d.due)}` : "");

  // How many lines a cell holds, and where its lines start: measured on the first cell (its head, a line), again when
  // the days or their activities change.
  let fit = $state(4);
  let itemsTop = $state(0);
  let gridEl = $state<HTMLDivElement>();
  $effect(() => {
    if (!gridEl) return;
    void byDay;
    const measure = () => {
      const cell = gridEl!.querySelector<HTMLElement>(".cell");
      const line = gridEl!.querySelector<HTMLElement>(".item");
      if (!cell || !line) return;
      const top = cell.querySelector<HTMLElement>(".items")?.offsetTop ?? 0;
      itemsTop = top;
      fit = Math.max(1, Math.floor((cell.clientHeight - top) / line.offsetHeight));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(gridEl);
    measure();
    return () => ro.disconnect();
  });
  // A day under a bar has a line less.
  const shown = (list: CalBlock[], date: string) => {
    const n = fit - (spanned.has(date) ? 1 : 0);
    return form === "strip" ? list.slice(0, 2) : list.length > n ? list.slice(0, Math.max(0, n - 1)) : list;
  };
</script>

<div class="month" class:narrow style:--lead={form === "strip" ? "var(--w-cal-weeknum)" : ""}>
  <div class="names">
    {#if form === "strip"}<span></span>{/if}
    {#each days.slice(0, 7) as d (d.date)}<span class:weekend={weekday(d.date) >= 5}>{head(d.date)}</span>{/each}
  </div>
  <div class="weeks" bind:this={gridEl} style:--weeks={weeks.length}>
    {#each weeks as w, wi (w[0].date)}
      {#if form === "strip"}<span class="wn" style:grid-area="{wi + 1} / 1">S{isoWeek(w[0].date)}</span>{/if}
      {#each w as d, k (d.date)}
        {@const list = byDay.get(d.date) ?? []}
        {@const we = weekday(d.date) >= 5}
        <button
          type="button"
          class="cell"
          class:out={!d.inMonth}
          class:weekend={we}
          class:today={d.date === today}
          class:locked={d.locked}
          class:holiday={!!d.holiday}
          class:short={d.due > 0 && d.done < d.due && d.date <= today}
          class:spanned={spanned.has(d.date)}
          style:grid-area="{wi + 1} / {lead + k + 1}"
          data-date={d.date}
          onclick={() => onday(d.date)}
        >
          <span class="head">
            <span class="n">{num(d.date)}</span>
            {#if d.locked}<span class="lock" title={labels.locked}><Icon name="day-locked" /></span>{/if}
            {#if form === "lines" && (d.open || d.validated) && !d.locked}<span class="st" class:open={d.open > 0}><Icon name={d.open ? "to-validate" : "validated"} /></span>{/if}
            {#if !(we && form === "strip")}<span class="sums">{sums(d)}</span>{/if}
          </span>
          {#if d.holiday}<span class="holiday-band"><Icon name="holiday" />{d.holiday}</span>{/if}
          {#if form === "strip" && list.length}
            <span class="strip">{#each list as b (b.key)}<i data-state={b.state} style:--hue="var(--cal-hue-{b.hue})" style:flex={b.dur}></i>{/each}</span>
          {/if}
          <span class="items">
            {#each shown(list, d.date) as b (b.key)}
              <span class="item" data-state={b.state} style:--hue={b.person ? `var(--cal-person-${b.person.hue})` : `var(--cal-hue-${b.hue})`}>
                {#if form === "strip"}
                  <span class="task">{b.title}</span>
                {:else if form === "dots"}
                  <i class="dot"></i><span class="task">{b.title}</span><span class="time">{fmtTime(b.start)}</span>
                {:else}
                  <i class="dot"></i><span class="time">{fmtTime(b.start)}</span><span class="task">{b.title}</span>
                {/if}
              </span>
            {/each}
            {#if list.length > shown(list, d.date).length}
              {@const n = list.length - shown(list, d.date).length}
              <span class="more">{form === "strip" ? `+ ${n}` : labels.more(n)}</span>
            {/if}
          </span>
          {#if form === "strip" && d.locked}<span class="foot"><Icon name="day-locked" />{labels.locked}</span>{/if}
          {#if form === "strip" && d.open}<i class="open-dot"></i>{/if}
        </button>
      {/each}
      {#each bars[wi] as s (s.key)}
        <button
          type="button"
          class="span"
          data-state={s.state}
          style:grid-area="{wi + 1} / {lead + weekday(s.from) + 1} / {wi + 2} / span {s.days}"
          style:margin-top="{itemsTop}px"
          style:--hue={s.person ? `var(--cal-person-${s.person.hue})` : `var(--cal-hue-${s.hue})`}
          title={[s.title, s.sub, labels.days(s.days)].filter(Boolean).join("\n")}
          onclick={() => onday(s.from)}
        >
          <i class="bar"></i><span class="label">{s.title}{#if s.days > 1}<span class="count">{` · ${labels.days(s.days)}`}</span>{/if}</span>
        </button>
      {/each}
    {/each}
  </div>
</div>

<style>
  .month {
    --we: var(--cal-month-weekend-fr);
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
    padding: var(--pad-cal-month);
  }
  .month:not(.narrow) {
    --we: 1fr;
  }
  .names,
  .weeks {
    display: grid;
    grid-template-columns: var(--lead,) repeat(5, minmax(0, 1fr)) repeat(2, minmax(0, var(--we)));
  }
  .names {
    border-bottom: var(--cal-month-names-rule);
    color: var(--cal-month-name);
    font-size: var(--fs-cal-month-name);
    font-weight: var(--fw-cal-month-name);
    letter-spacing: var(--tracking-cal-month-name);
  }
  .names span {
    padding: var(--pad-cal-month-name);
    border-left: var(--cal-month-rule);
    text-align: var(--cal-month-align);
    overflow: hidden;
    white-space: nowrap;
  }
  .names span:first-child {
    border-left: 0;
  }
  .weeks {
    flex: 1;
    grid-template-rows: repeat(var(--weeks), minmax(0, 1fr));
    min-height: 0;
  }
  .wn {
    align-self: start;
    justify-self: center;
    margin-top: var(--s-5);
    color: var(--text-disabled);
    font-size: var(--fs-caption);
    writing-mode: vertical-rl;
    transform: rotate(180deg);
  }
  .cell {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding: var(--pad-cal-cell);
    overflow: hidden;
    border: 0;
    border-top: var(--cal-month-rule);
    border-left: var(--cal-month-rule);
    background: var(--cal-bg);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .cell:hover {
    background: var(--hover);
  }
  .cell.weekend,
  .cell.out {
    background: var(--cal-month-off);
  }
  .cell.holiday {
    background: var(--cal-month-holiday);
  }
  .cell.locked {
    background: var(--cal-month-locked);
  }
  .cell.today {
    background: var(--cal-month-today);
    box-shadow: var(--cal-month-today-mark);
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    flex: none;
    min-height: var(--h-cal-cell-head);
    white-space: nowrap;
  }
  .n {
    font-size: var(--fs-cal-cell);
    font-weight: var(--fw-cal-cell);
    line-height: var(--lh-cal-cell);
    letter-spacing: var(--tracking-cal-day);
  }
  .out .n {
    color: var(--text-disabled);
    font-weight: normal;
  }
  .today .n {
    color: var(--cal-today);
  }
  .sums {
    margin-left: auto;
    color: var(--text-muted);
    font-size: var(--fs-cal-sums);
  }
  .short .sums {
    color: var(--cal-short);
  }
  .lock,
  .st {
    display: flex;
    color: var(--text-muted);
  }
  .st {
    color: var(--positive);
  }
  .st.open {
    color: var(--warning);
  }
  .cell :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .holiday-band {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    flex: none;
    height: var(--h-cal-item);
    margin: var(--s-0) 0;
    padding: 0 var(--s-3);
    border-radius: var(--r-cal-band);
    background: var(--cal-band-fill);
    color: var(--cal-band-text);
    font-size: var(--fs-caption);
    font-weight: var(--fw-cal-band);
  }
  .holiday-band :global(svg) {
    display: var(--cal-band-icon);
  }
  /* A bar of full days of absence: over the first line of its days, the label on the hue's tint (in `strip` a thin bar
     with the label under it, as the strip of the day's activities). */
  .span {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: var(--s-3);
    align-self: start;
    min-width: 0;
    height: var(--h-cal-item);
    margin: 0 var(--s-2);
    padding: var(--pad-cal-item);
    overflow: hidden;
    border: 0;
    border-radius: var(--r-cal-item);
    background: color-mix(in srgb, var(--hue) var(--cal-tint), var(--cal-tint-base));
    color: color-mix(in srgb, var(--hue) var(--cal-ink), var(--cal-ink-base));
    font: inherit;
    font-size: var(--fs-cal-item);
    font-weight: var(--fw-cal-band);
    white-space: nowrap;
    text-align: left;
    cursor: pointer;
  }
  .span[data-state="open"] {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw) var(--hue);
  }
  .span .bar {
    display: none;
  }
  .span .label {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .span .count {
    font-weight: normal;
  }
  .spanned .items {
    padding-top: calc(var(--h-cal-item) + var(--cal-item-gap));
  }
  :global([data-form-calmonth="strip"]) .span {
    flex-direction: column;
    align-items: stretch;
    gap: var(--s-2);
    height: auto;
    padding: 0;
    background: transparent;
    box-shadow: none;
    color: var(--text-muted);
    font-weight: normal;
  }
  :global([data-form-calmonth="strip"]) .span .bar {
    display: block;
    height: var(--h-cal-strip);
    border-radius: var(--r-cal-dot);
    background: var(--hue);
  }
  :global([data-form-calmonth="strip"]) .span[data-state="open"] .bar {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw) var(--hue);
  }
  .items {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .item {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    flex: none;
    height: var(--h-cal-item);
    margin-bottom: var(--cal-item-gap);
    padding: var(--pad-cal-item);
    overflow: hidden;
    border-radius: var(--r-cal-item);
    font-size: var(--fs-cal-item);
    white-space: nowrap;
  }
  .task {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .time {
    color: var(--text-muted);
  }
  .dot {
    flex: none;
    width: var(--dot-cal-item);
    height: var(--h-cal-dot);
    border-radius: var(--r-cal-dot);
    background: var(--hue);
  }
  .item[data-state="open"] .dot {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw-cal-open) var(--hue);
  }
  .more {
    padding: var(--pad-cal-item);
    color: var(--cal-more);
    font-size: var(--fs-cal-item);
    font-weight: var(--fw-cal-more);
  }

  /* lines: the time and the task on a tint of the project's hue, after its bar; to validate: an outline, a hatched bar. */
  :global([data-form-calmonth="lines"]) .item {
    background: color-mix(in srgb, var(--hue) var(--cal-month-tint), var(--cal-bg));
  }
  :global([data-form-calmonth="lines"]) .item[data-state="open"] {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw) var(--hue);
  }
  :global([data-form-calmonth="lines"]) .item[data-state="open"] .dot {
    box-shadow: none;
    background: repeating-linear-gradient(135deg, var(--hue) 0 var(--cal-hatch), transparent var(--cal-hatch) calc(2 * var(--cal-hatch)));
  }
  :global([data-form-calmonth="lines"]) .n {
    padding: var(--pad-cal-today);
    border-radius: var(--r-badge);
  }
  :global([data-form-calmonth="lines"]) .today .n {
    background: var(--cal-today);
    color: var(--text-on-accent);
  }

  /* dots: the head ends on the day's number (today in a filled circle); lock and sums lead. */
  :global([data-form-calmonth="dots"]) .head .n {
    order: 9;
    margin-left: auto;
  }
  :global([data-form-calmonth="dots"]) .head .sums {
    margin-left: 0;
    color: var(--text-disabled);
  }
  :global([data-form-calmonth="dots"]) .short .sums {
    color: var(--cal-short);
  }
  :global([data-form-calmonth="dots"]) .today .n,
  :global([data-form-calmonth="chips"]) .today .n {
    display: grid;
    place-items: center;
    min-width: var(--h-cal-cell-head);
    height: var(--h-cal-cell-head);
    border-radius: 50%;
    background: var(--cal-today);
    color: var(--text-on-accent);
  }
  :global([data-form-calmonth="dots"]) .time {
    color: var(--text-disabled);
  }

  /* chips: number and sums centred over the lines. */
  :global([data-form-calmonth="chips"]) .head {
    flex-wrap: wrap;
    justify-content: center;
    row-gap: 0;
  }
  :global([data-form-calmonth="chips"]) .head .sums {
    flex-basis: 100%;
    margin: 0;
    text-align: center;
  }

  /* strip: a large light numeral, the sums at its end; the day's activities as one strip of segments. */
  .strip {
    display: flex;
    gap: var(--s-1);
    flex: none;
    height: var(--h-cal-strip);
    margin: var(--s-4) 0;
  }
  .strip i {
    border-radius: var(--r-cal-dot);
    background: var(--hue);
  }
  .strip i[data-state="open"] {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw) var(--hue);
  }
  :global([data-form-calmonth="strip"]) .item {
    padding: 0;
  }
  :global([data-form-calmonth="strip"]) .more {
    padding: 0;
    color: var(--text-disabled);
  }
  :global([data-form-calmonth="strip"]) .weekend .head {
    justify-content: center;
  }
  :global([data-form-calmonth="strip"]) .weekend .n {
    font-size: var(--fs-cal-cell-small);
  }
  :global([data-form-calmonth="strip"]) .weekend {
    border-left-color: var(--hairline);
  }
  :global([data-form-calmonth="strip"]) .weekend .holiday-band {
    display: none;
  }
  :global([data-form-calmonth="strip"]) .holiday-band {
    background: transparent;
    padding: 0;
    color: var(--text-muted);
    font-size: var(--fs-body);
    font-weight: normal;
    font-style: italic;
  }
  .foot {
    position: absolute;
    right: var(--s-5);
    bottom: var(--s-4);
    display: flex;
    align-items: center;
    gap: var(--s-2);
    color: var(--text-disabled);
    font-size: var(--fs-caption);
  }
  .open-dot {
    position: absolute;
    right: var(--s-5);
    bottom: var(--s-5);
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: var(--accent);
  }
  .foot ~ .open-dot {
    display: none;
  }
</style>
