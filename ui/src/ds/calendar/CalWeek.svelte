<script lang="ts">
  import type { Snippet } from "svelte";
  import { tick } from "svelte";
  import Icon from "../Icon.svelte";
  import { fmtDuration, fmtTime } from "../format";
  import { look } from "../look.svelte";
  import { i18n } from "../../labels/i18n.svelte";
  import CalBlock from "./CalBlock.svelte";
  import DayHead from "./DayHead.svelte";
  import { addDays, lanes, spans, weekday, type CalBlock as Block, type CalDay, type CalLabels } from "./calendar";

  // The week: a head per day, the all-day row (public holidays, and full days of absence as one bar across their days),
  // the hours of the day in columns, blocks in their lanes, the current time.
  // The weekend in the look's `weekend` form: hidden or folded in one slim column while it holds nothing, narrow, or
  // as wide as a weekday. Gestures in 15-minute steps: drag on free slots to create, drag a block to move it (across
  // days), drag its bottom edge to resize it; a click on a slot creates, on a block opens it. The keyboard moves a slot
  // cursor (30 minutes, a day) or goes from block to block; a digit typed on a slot opens a block at that start.
  type Cursor = { date: string; min: number };
  let {
    days,
    blocks,
    today,
    now,
    labels,
    selected = null,
    cursor = $bindable(null),
    canCreate,
    card,
    oncreate,
    onmove,
    onresize,
    onopen,
    onedit,
    onduplicate,
    ondelete,
    onescape,
  }: {
    days: CalDay[];
    blocks: Block[];
    today: string;
    now: number;
    labels: CalLabels;
    selected?: string | null;
    cursor?: Cursor | null;
    canCreate: (date: string) => boolean;
    card?: Snippet<["left" | "right"]>;
    oncreate: (date: string, start: number, dur: number | null, typed?: string) => void;
    onmove: (key: string, date: string, start: number) => void;
    onresize: (key: string, dur: number) => void;
    onopen: (key: string) => void;
    onedit: (key: string) => void;
    onduplicate: (key: string) => void;
    ondelete: (key: string) => void;
    onescape: () => void;
  } = $props();

  const STEP = 15;
  const SLOT = 30;
  const CLICK = 60; // the length of a block created by a click
  const WORK = [480, 1080]; // the working hours a look may shade outside of
  const hours = Array.from({ length: 24 }, (_, h) => h);

  const weekendForm = $derived(look.form.weekend);
  const hoursForm = $derived(look.form.hours);
  const band = $derived(look.form.holiday === "band");
  const nowForm = $derived(look.form.nowLine);
  const busy = (d: CalDay) => blocks.some((b) => b.date === d.date);
  // The weekend is drawn as its own columns unless the form hides or folds it while it holds nothing.
  const weekend = $derived(days.filter((d) => weekday(d.date) >= 5));
  const quiet = $derived(!weekend.some(busy));
  const folded = $derived(quiet && weekendForm === "folded");
  const cols = $derived(days.filter((d) => weekday(d.date) < 5 || !(quiet && (weekendForm === "hidden" || weekendForm === "folded"))));
  const template = $derived(
    cols.map((d) => (weekday(d.date) >= 5 && weekendForm === "narrow" ? "minmax(0, var(--cal-weekend-fr))" : "minmax(0, 1fr)")).join(" ") +
      (folded ? " var(--w-cal-fold)" : ""),
  );
  const timed = $derived(blocks.filter((b) => !b.allDay));
  const bars = $derived(spans(blocks, cols.map((d) => d.date)));
  const holidayRow = $derived((band && cols.some((d) => d.holiday)) || bars.length > 0);
  const laid = $derived(new Map(cols.map((d) => [d.date, lanes(timed.filter((b) => b.date === d.date))])));

  const hourLabel = (h: number) => (hoursForm === "bare" ? String(h) : hoursForm === "plain" ? `${h}:00` : fmtTime(h * 60));
  const dayLabel = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${i18n.lang}-CH`, o).format(new Date(`${iso}T12:00`));

  let scroller = $state<HTMLDivElement>();
  let grid = $state<HTMLDivElement>();
  // The first time the week is laid out, it opens on the morning.
  $effect(() => {
    if (scroller && grid) tick().then(() => scroller && grid && (scroller.scrollTop = (grid.offsetHeight / 24) * 7));
  });

  // ---- gestures ----
  type Drag =
    | { kind: "create"; date: string; from: number; to: number; moved: boolean }
    | { kind: "move"; key: string; date: string; start: number; offset: number; moved: boolean; x: number; y: number }
    | { kind: "resize"; key: string; dur: number; moved: boolean };
  let drag = $state<Drag | null>(null);

  const colAt = (x: number) =>
    [...(grid?.querySelectorAll<HTMLElement>(".col[data-date]") ?? [])].find((c) => {
      const r = c.getBoundingClientRect();
      return x >= r.left && x < r.right;
    });
  function minuteAt(y: number) {
    const r = grid!.getBoundingClientRect();
    return Math.max(0, Math.min(1440, ((y - r.top) / r.height) * 1440));
  }
  const snap = (m: number, step = STEP) => Math.round(m / step) * step;
  const floor = (m: number, step = STEP) => Math.floor(m / step) * step;
  const byKey = (k: string) => blocks.find((b) => b.key === k);

  function down(e: PointerEvent) {
    if (e.button !== 0 || drag) return;
    const col = (e.target as Element).closest<HTMLElement>(".col[data-date]");
    if (!col || (e.target as Element).closest(".block, .card")) return;
    const date = col.dataset.date!;
    if (!canCreate(date)) return;
    const m = floor(minuteAt(e.clientY));
    drag = { kind: "create", date, from: m, to: m + STEP, moved: false };
    cursor = { date, min: floor(m, SLOT) };
    track(e);
  }

  function blockDown(e: PointerEvent, b: Block, edge: boolean) {
    if (e.button !== 0 || drag) return;
    e.stopPropagation();
    if (b.movable && edge) drag = { kind: "resize", key: b.key, dur: b.dur, moved: false };
    else drag = { kind: "move", key: b.key, date: b.date, start: b.start, offset: minuteAt(e.clientY) - b.start, moved: false, x: e.clientX, y: e.clientY };
    track(e);
  }

  function track(e: PointerEvent) {
    e.preventDefault();
    const move = (ev: PointerEvent) => {
      const d = drag;
      if (!d) return;
      if (d.kind === "create") {
        const m = minuteAt(ev.clientY);
        d.to = Math.max(d.from + STEP, Math.ceil(m / STEP) * STEP);
        d.moved ||= d.to > d.from + STEP;
      } else if (d.kind === "move") {
        const b = byKey(d.key);
        if (!b?.movable) return;
        if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 4) return;
        d.moved = true;
        d.start = Math.max(0, Math.min(1440 - b.dur, snap(minuteAt(ev.clientY) - d.offset)));
        const col = colAt(ev.clientX);
        if (col?.dataset.date) d.date = col.dataset.date;
      } else {
        const b = byKey(d.key)!;
        d.dur = Math.max(STEP, Math.min(1440 - b.start, snap(minuteAt(ev.clientY)) - b.start));
        d.moved = true;
      }
    };
    const up = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      const d = drag;
      drag = null;
      if (!d) return;
      if (d.kind === "create") oncreate(d.date, d.from, d.moved ? d.to - d.from : CLICK);
      else if (d.kind === "move") {
        const b = byKey(d.key);
        if (!d.moved || !b) onopen(d.key);
        else if ((d.date !== b.date || d.start !== b.start) && canCreate(d.date)) onmove(d.key, d.date, d.start);
      } else if (d.moved && d.dur !== byKey(d.key)?.dur) onresize(d.key, d.dur);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
  }

  // What a drag shows: a ghost where the block goes (with the time it spans: a card block, in the `card` form, says
  // from → to · its length), or the slots being swept.
  const tip = (b: Block) =>
    look.form.calBlock === "card" ? `${fmtTime(b.start)} → ${fmtTime(b.start + b.dur)} · ${fmtDuration(b.dur)}` : `${fmtTime(b.start)} – ${fmtTime(b.start + b.dur)}`;
  const ghost = $derived.by(() => {
    const d = drag;
    if (!d || !d.moved || d.kind === "create") return null;
    const b = byKey(d.key);
    if (!b) return null;
    return d.kind === "move" ? { ...b, date: d.date, start: d.start, ok: canCreate(d.date) } : { ...b, dur: d.dur, ok: true };
  });

  // ---- keyboard ----
  const inDay = (date: string) => timed.filter((b) => b.date === date).sort((a, b) => a.start - b.start);
  const colDates = $derived(cols.map((c) => c.date));

  async function focusBlock(key: string) {
    await tick();
    grid?.querySelector<HTMLElement>(`.block[data-key="${CSS.escape(key)}"]:not(.ghost)`)?.focus();
  }
  async function focusGrid() {
    await tick();
    grid?.focus();
  }
  function stepDay(date: string, n: number) {
    const i = colDates.indexOf(date);
    return colDates[Math.max(0, Math.min(colDates.length - 1, (i < 0 ? 0 : i) + n))];
  }

  function keys(e: KeyboardEvent) {
    if (e.defaultPrevented || (e.target as Element).closest(".card")) return;
    const el = (e.target as Element).closest<HTMLElement>(".block[data-key]");
    const b = el ? byKey(el.dataset.key!) : undefined;
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey;
    if (b) {
      if (e.key === "Enter" && plain) b.editable ? onedit(b.key) : onopen(b.key);
      else if (e.key === " " && plain) onopen(b.key);
      else if (e.ctrlKey && e.key.toLowerCase() === "d") onduplicate(b.key);
      else if (e.ctrlKey && e.key === "Delete") ondelete(b.key);
      else if (plain && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        const list = inDay(b.date);
        const next = list[list.indexOf(b) + (e.key === "ArrowUp" ? -1 : 1)];
        if (next) focusBlock(next.key);
        else {
          cursor = { date: b.date, min: e.key === "ArrowUp" ? Math.max(0, floor(b.start, SLOT) - SLOT) : Math.min(1440 - SLOT, Math.ceil((b.start + b.dur) / SLOT) * SLOT) };
          focusGrid();
        }
      } else if (plain && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        const date = stepDay(b.date, e.key === "ArrowLeft" ? -1 : 1);
        const near = inDay(date).sort((x, y) => Math.abs(x.start - b.start) - Math.abs(y.start - b.start))[0];
        if (near) focusBlock(near.key);
        else {
          cursor = { date, min: floor(b.start, SLOT) };
          focusGrid();
        }
      } else if (e.key === "Escape" && plain) onescape();
      else return;
      e.preventDefault();
      return;
    }
    const c = cursor ?? { date: colDates.includes(today) ? today : colDates[0], min: 480 };
    if (plain && e.key === "ArrowUp") cursor = { ...c, min: Math.max(0, c.min - SLOT) };
    else if (plain && e.key === "ArrowDown") cursor = { ...c, min: Math.min(1440 - SLOT, c.min + SLOT) };
    else if (plain && e.key === "ArrowLeft") cursor = { ...c, date: stepDay(c.date, -1) };
    else if (plain && e.key === "ArrowRight") cursor = { ...c, date: stepDay(c.date, 1) };
    else if (plain && e.key === "Tab" && !e.shiftKey && cursor) {
      // Tab goes to the block under the cursor, else the next one in the day
      const next = inDay(c.date).find((x) => x.start + x.dur > c.min);
      if (!next) return;
      focusBlock(next.key);
    } else if (plain && e.key === "Enter" && canCreate(c.date)) oncreate(c.date, c.min, null);
    else if (plain && /^[0-9]$/.test(e.key) && canCreate(c.date)) oncreate(c.date, c.min, null, e.key);
    else if (e.key === "Escape" && plain) onescape();
    else return;
    e.preventDefault();
    if (!cursor) cursor = c;
    reveal();
  }
  // The cursor's slot is kept in view.
  async function reveal() {
    await tick();
    grid?.querySelector(".cursor")?.scrollIntoView({ block: "nearest" });
  }

  // ---- the detail card: beside its block, on the side with room; it follows its block as the grid scrolls, kept
  // inside the rows in view (and no taller than they are) ----
  let place = $state<{ left: number; top: number; side: "left" | "right"; room: number } | null>(null);
  let cardEl = $state<HTMLDivElement>();
  $effect(() => {
    void selected;
    void blocks;
    void cardEl;
    tick().then(position);
  });
  function position() {
    const el = selected && scroller?.querySelector<HTMLElement>(`[data-key="${CSS.escape(selected)}"]:not(.ghost)`);
    if (!el || !grid || !scroller || !cardEl) return (place = null);
    const g = grid.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const w = cardEl.offsetWidth;
    const h = cardEl.offsetHeight;
    const gap = 8;
    const right = r.right + gap + w <= g.right;
    const side = right ? "right" : "left";
    const left = right ? r.right - g.left + gap : Math.max(0, r.left - g.left - gap - w);
    // In the grid's coordinates the rows in view run from the scroll offset (the heads stick above them) to the
    // scroller's height less the heads.
    const lo = scroller.scrollTop + gap;
    const room = scroller.clientHeight - grid.offsetTop - 2 * gap;
    const hi = lo + room - Math.min(h, room);
    const top = Math.max(lo, Math.min(hi, r.top - g.top - h / 3));
    place = { left, top, side, room };
  }
</script>

<div class="week" style:--cols={template}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="scroller" bind:this={scroller} onscroll={() => selected && position()}>
    <div class="heads">
      <div class="corner"></div>
      {#each cols as d (d.date)}<DayHead day={d} today={d.date === today} {labels} />{/each}
      {#if folded}
        <div class="fold-head">
          {#each weekend as d (d.date)}<span>{dayLabel(d.date, { weekday: "short" })} {new Date(`${d.date}T12:00`).getDate()}</span>{/each}
          <span class="tn">0:00</span>
        </div>
      {/if}
      {#if holidayRow}
        <div class="allday-label" style:grid-area="2 / 1">{labels.allDay}</div>
        {#each cols as d, i (d.date)}
          <div class="allday" style:grid-area="2 / {i + 2}">{#if d.holiday && band}<span class="holiday-band"><Icon name="holiday" />{d.holiday}</span>{/if}</div>
        {/each}
        {#if folded}<div class="allday" style:grid-area="2 / {cols.length + 2}"></div>{/if}
        {#each bars as s (s.key)}
          {@const label = s.days > 1 ? `${s.title} · ${labels.days(s.days)}` : s.title}
          <button
            type="button"
            class="span"
            class:selected={s.key === selected}
            data-key={s.key}
            data-state={s.state}
            style:grid-area="2 / {colDates.indexOf(s.from) + 2} / 3 / span {s.days}"
            style:--hue={s.person ? `var(--cal-person-${s.person.hue})` : `var(--cal-hue-${s.hue})`}
            title={[label, s.sub].filter(Boolean).join("\n")}
            onclick={() => onopen(s.key)}
          >
            {#if s.person}<b class="who">{s.person.initials}</b>{/if}<span>{label}</span>
          </button>
        {/each}
      {/if}
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="grid"
      bind:this={grid}
      role="grid"
      aria-label={labels.people}
      tabindex="0"
      onpointerdown={down}
      onkeydown={keys}
    >
      <div class="gutter">
        {#each hours as h (h)}{#if h}<span class="hour" style:--h={h}>{hourLabel(h)}</span>{/if}{/each}
        <span class="noon-label">{labels.noon}</span>
        {#if nowForm === "gutter" && colDates.includes(today)}<span class="now-label" style:--now={now}>{fmtTime(now)}</span>{/if}
      </div>
      <div class="lines">
        {#each hours as h (h)}{#if h}<span class="hour-rule" style:--h={h}></span>{/if}<span class="half-rule" style:--h={h}></span>{/each}
        <span class="off" style:--from={0} style:--to={WORK[0]}></span>
        <span class="off" style:--from={WORK[1]} style:--to={1440}></span>
        <span class="noon"></span>
      </div>
      {#each cols as d (d.date)}
        <div
          class="col"
          data-date={d.date}
          class:weekend={weekday(d.date) >= 5}
          class:holiday={!!d.holiday}
          class:locked={d.locked}
          class:today={d.date === today}
        >
          {#if d.holiday && !band}
            <div class="holiday-card"><span class="big">{d.holiday}</span><span>{labels.holiday}</span></div>
          {/if}
          {#each laid.get(d.date) ?? [] as { b, col, n } (b.key)}
            <CalBlock
              {b}
              lane={col}
              lanes={n}
              selected={b.key === selected}
              origin={!!ghost && ghost.key === b.key}
              toValidate={labels.toValidate.toLowerCase()}
              onpointerdown={(e, edge) => blockDown(e, b, edge)}
            />
          {/each}
          {#if ghost && ghost.date === d.date}
            <CalBlock b={ghost} ghost toValidate={labels.toValidate.toLowerCase()} />
            <span class="tip" class:no={!ghost.ok} style:--start={ghost.start + ghost.dur}>{tip(ghost)}</span>
          {/if}
          {#if drag?.kind === "create" && drag.date === d.date}
            <span class="sweep" style:--from={drag.from} style:--to={drag.to}></span>
          {/if}
          {#if cursor && cursor.date === d.date}<span class="cursor" style:--from={cursor.min} style:--to={cursor.min + SLOT}></span>{/if}
          {#if d.date === today}
            <span class="now" style:--now={now}><i></i>{#if nowForm === "pill"}<b>{fmtTime(now)}</b>{/if}</span>
          {/if}
        </div>
      {/each}
      {#if folded}<div class="col fold"></div>{/if}
      {#if nowForm === "gutter" && colDates.includes(today)}<span class="now-all" style:--now={now}></span>{/if}
      {#if card && selected}
        <div class="card-host" bind:this={cardEl} style:left="{place?.left ?? 0}px" style:top="{place?.top ?? 0}px" style:--cal-card-room={place ? `${place.room}px` : undefined} style:opacity={place ? 1 : 0}>
          {@render card(place?.side ?? "right")}
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .week {
    position: relative;
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  .scroller {
    flex: 1;
    min-width: 0;
    overflow-y: auto;
    overflow-x: hidden;
  }
  .heads,
  .grid {
    display: grid;
    grid-template-columns: var(--w-cal-gutter) var(--cols);
    padding-right: var(--cal-grid-end);
  }
  .heads {
    position: sticky;
    top: 0;
    z-index: 12;
    border-bottom: var(--cal-heads-rule);
    background: var(--cal-bg);
  }
  .allday-label {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    height: var(--h-cal-allday);
    padding-right: var(--s-3);
    border-top: var(--cal-allday-rule);
    color: var(--text-muted);
    font-size: var(--fs-cal-allday);
    visibility: var(--cal-allday-label);
  }
  .allday {
    position: relative;
    height: var(--h-cal-allday);
    border-top: var(--cal-allday-rule);
  }
  .holiday-band {
    position: absolute;
    inset: var(--cal-band-inset);
    display: flex;
    align-items: center;
    gap: var(--s-3);
    padding: 0 var(--s-3);
    overflow: hidden;
    border-radius: var(--r-cal-band);
    background: var(--cal-band-fill);
    color: var(--cal-band-text);
    font-size: var(--fs-caption);
    font-weight: var(--fw-cal-band);
    white-space: nowrap;
  }
  .holiday-band :global(svg) {
    display: var(--cal-band-icon);
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  /* A full day of absence, or several in a row: one bar in its hue's tint across its days. */
  .span {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-width: 0;
    min-height: var(--h-cal-item);
    margin: var(--cal-band-inset);
    padding: 0 var(--s-3);
    overflow: hidden;
    border: 0;
    border-radius: var(--r-cal-band);
    background: color-mix(in srgb, var(--hue) var(--cal-tint), var(--cal-tint-base));
    color: color-mix(in srgb, var(--hue) var(--cal-ink), var(--cal-ink-base));
    font: inherit;
    font-size: var(--fs-caption);
    font-weight: var(--fw-cal-band);
    white-space: nowrap;
    text-align: left;
    cursor: pointer;
  }
  .span[data-state="open"] {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw) var(--hue);
  }
  .span.selected {
    box-shadow: inset 0 0 0 var(--focus-w) var(--hue);
  }
  .span > span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .fold-head {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: var(--s-4);
    color: var(--text-disabled);
    font-size: var(--fs-caption);
    line-height: var(--lh);
  }
  .fold-head .tn {
    margin-top: var(--s-3);
    text-align: center;
  }
  .grid {
    position: relative;
    height: calc(24 * var(--h-cal-hour));
    outline: none;
  }
  .gutter {
    position: relative;
  }
  .hour,
  .noon-label,
  .now-label {
    position: absolute;
    right: var(--cal-gutter-pad);
    top: calc(var(--h) * var(--h-cal-hour));
    color: var(--cal-hour-text);
    font-size: var(--fs-caption);
    line-height: normal;
    transform: translateY(-50%);
  }
  .noon-label {
    top: calc(12.5 * var(--h-cal-hour));
    display: var(--cal-noon-label);
    font-style: italic;
  }
  .now-label {
    top: calc(var(--now) * var(--h-cal-hour) / 60);
    z-index: 4;
    padding: 0 var(--s-1);
    background: var(--cal-bg);
    color: var(--cal-now);
    font-weight: var(--fw-semibold);
  }
  .lines {
    position: absolute;
    left: var(--cal-rule-start);
    right: var(--cal-grid-end);
    top: 0;
    bottom: 0;
    pointer-events: none;
  }
  .hour-rule,
  .half-rule {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--h) * var(--h-cal-hour));
    border-top: var(--cal-hour-rule);
  }
  .half-rule {
    left: calc(var(--w-cal-gutter) - var(--cal-rule-start));
    top: calc((var(--h) + 0.5) * var(--h-cal-hour));
    border-top: var(--cal-half-rule);
  }
  .off,
  .noon {
    position: absolute;
    left: calc(var(--w-cal-gutter) - var(--cal-rule-start));
    right: 0;
    top: calc(var(--from) * var(--h-cal-hour) / 60);
    height: calc((var(--to) - var(--from)) * var(--h-cal-hour) / 60);
    background: var(--cal-off-hours);
  }
  .noon {
    top: calc(12 * var(--h-cal-hour));
    height: var(--h-cal-hour);
    background: var(--cal-noon);
  }
  .col {
    position: relative;
    min-width: 0;
    border-left: var(--cal-col-rule);
  }
  .col.weekend {
    background: var(--cal-weekend-fill);
  }
  .col.holiday {
    background: var(--cal-holiday-fill);
  }
  .col.locked {
    background: var(--cal-locked-fill);
  }
  .col.fold {
    background: var(--cal-fold-fill);
  }
  .holiday-card {
    position: absolute;
    inset: calc(var(--h-cal-hour) * 8) var(--cal-inset-l) calc(var(--h-cal-hour) * 5);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: var(--r-cal-band);
    background: var(--surface-subtle);
    color: var(--text-disabled);
    font-size: var(--fs-caption);
  }
  .holiday-card .big {
    color: var(--text-muted);
    font-size: var(--fs-cal-holiday);
  }
  .sweep,
  .cursor {
    position: absolute;
    left: var(--cal-inset-l);
    right: var(--cal-inset-r);
    top: calc(var(--from) * var(--h-cal-hour) / 60);
    height: calc((var(--to) - var(--from)) * var(--h-cal-hour) / 60);
    border-radius: var(--r-cal-block);
    background: var(--cal-sweep);
    pointer-events: none;
  }
  .cursor {
    background: transparent;
    box-shadow: inset 0 0 0 var(--focus-w) var(--cal-cursor);
    opacity: 0.5;
  }
  .grid:focus-visible .cursor {
    opacity: 1;
  }
  .tip {
    position: absolute;
    left: var(--cal-inset-l);
    top: calc(var(--start) * var(--h-cal-hour) / 60 + var(--s-3));
    z-index: 10;
    padding: var(--pad-cal-tip);
    border-radius: var(--r-cal-tip);
    background: var(--cal-tip-fill);
    box-shadow: var(--cal-tip-shadow);
    color: var(--cal-tip-text);
    font-size: var(--fs-caption);
    font-weight: var(--fw-semibold);
    white-space: nowrap;
    pointer-events: none;
  }
  .tip.no {
    background: var(--negative);
    color: var(--text-on-accent);
  }
  .now {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(var(--now) * var(--h-cal-hour) / 60);
    z-index: 4;
    border-top: var(--cal-now-rule) solid var(--cal-now);
    pointer-events: none;
  }
  .now i {
    position: absolute;
    left: calc(var(--dot-cal-now) / -2);
    top: calc((var(--dot-cal-now) + var(--cal-now-rule)) / -2);
    width: var(--dot-cal-now);
    height: var(--dot-cal-now);
    border-radius: 50%;
    background: var(--cal-now);
  }
  .now b {
    position: absolute;
    right: 0;
    top: 0;
    padding: var(--pad-cal-pill);
    border-radius: var(--r-badge);
    background: var(--cal-now);
    color: var(--text-on-accent);
    font-size: var(--fs-caption);
    font-weight: var(--fw-semibold);
    transform: translateY(-50%);
  }
  .now-all {
    position: absolute;
    left: var(--w-cal-gutter);
    right: 0;
    top: calc(var(--now) * var(--h-cal-hour) / 60);
    z-index: 3;
    border-top: var(--bw) solid color-mix(in srgb, var(--cal-now) var(--cal-now-faint), transparent);
    pointer-events: none;
  }
  .card-host {
    position: absolute;
    z-index: 20;
  }
</style>
