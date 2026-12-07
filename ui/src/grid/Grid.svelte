<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import type { Col, ColFilter, Filter, Row, Sort } from "../api/contract";
  import type { Source } from "./source.svelte";
  import GridFilter from "./GridFilter.svelte";
  import Badge from "../ds/Badge.svelte";
  import Tooltip from "../ds/Tooltip.svelte";
  import Icon from "../ds/Icon.svelte";
  import IconButton from "../ds/IconButton.svelte";
  import Select from "../ds/Select.svelte";
  import { defaultWidth, display, isNumeric } from "../app/display";
  import { linkOf, store, stored } from "../app/session.svelte";
  import { fmtNumber } from "../ds/format";
  import { look } from "../ds/look.svelte";
  import { hue, initials } from "../ds/mark";
  import { i18n, t, tn } from "../labels/i18n.svelte";

  let {
    source,
    columns: given,
    label,
    widths = $bindable({}),
    sort = $bindable([]),
    filter = $bindable([]),
    selection = $bindable(new Map()),
    ready = $bindable(false),
    flags,
    onopen,
    cell,
    fill,
    subject,
    fit = false,
  }: {
    source: Source;
    columns: Col[];
    label: (c: Col) => string;
    widths?: Record<string, number>;
    sort?: Sort[];
    filter?: Filter[];
    selection?: Map<number, Row>;
    ready?: boolean;
    flags?: Map<number, string[]>;
    onopen?: (row: Row) => void;
    cell?: Snippet<[Row, Col]>;
    // the columns that take the list's free width; the column that says what a row is about
    fill?: string[];
    subject?: string;
    // a list narrower than its columns (a child list in a detail): its text, ref and enum columns give up width, down
    // to their header label, before it scrolls sideways
    fit?: boolean;
  } = $props();

  const OVERSCAN = 8;

  let gridEl = $state<HTMLDivElement>();
  let viewport = $state<HTMLDivElement>();
  let scrollTop = $state(0);
  let scrollLeft = $state(0);
  let height = $state(0);
  let active = $state(-1);
  let anchor = -1;

  // In the list form `sections`, group rows are section titles; a date group reads as a long date. The columns grouped
  // by are the section's title, not columns.
  const sections = $derived(look.form.list === "sections");
  const columns = $derived(sections ? given.filter((c) => !source.q.group.includes(c.name)) : given);
  // A column's width (SPEC §20 Looks): the user's, else its type's, widened to hold its header label on the lines the
  // look gives it; the fill columns share the list's free width, each up to what its widest value on the list shown
  // needs; what is left goes to the row's subject column (else the first fill column).
  let viewWidth = $state(0);
  let headNeed = $state.raw<Record<string, number>>({});
  let valueNeed = $state.raw<Record<string, number>>({});
  const base = (c: Col) =>
    widths[c.name] ?? Math.max(defaultWidth(c), headNeed[c.name] ?? 0, fill?.includes(c.name) || !look.size.headLines ? 0 : (valueNeed[c.name] ?? 0));
  let labelNeed = $state.raw<Record<string, number>>({});
  const extra = $derived.by(() => {
    const free = viewWidth - columns.reduce((s, c) => s + base(c), look.size.check);
    if (fit && free < 0) {
      const room = new Map(
        columns.filter((c) => widths[c.name] == null && !isNumeric(c) && c.type !== "bool" && c.type !== "date" && c.type !== "timestamptz")
          .map((c) => [c.name, Math.max(0, base(c) - (labelNeed[c.name] ?? base(c)))]),
      );
      const sum = [...room.values()].reduce((a, b) => a + b, 0);
      return new Map([...room].map(([k, v]) => [k, sum ? -Math.floor(v * Math.min(1, -free / sum)) : 0]));
    }
    const grow = columns.filter((c) => fill?.includes(c.name) && widths[c.name] == null);
    if (free <= 0 || !grow.length) return new Map<string, number>();
    const want = new Map(grow.map((c) => [c.name, Math.max(0, (valueNeed[c.name] ?? 0) - base(c))]));
    const sum = [...want.values()].reduce((a, b) => a + b, 0);
    const out = new Map([...want].map(([k, v]) => [k, sum ? Math.floor(v * Math.min(1, free / sum)) : 0]));
    // What is left goes to the row's subject, else to the first fill column: no empty band, numbers and dates at
    // their own width at the end.
    const rest = free - [...out.values()].reduce((a, b) => a + b, 0);
    const to = (grow.find((c) => c.name === subject) ?? grow[0]).name;
    out.set(to, out.get(to)! + rest);
    return out;
  });
  const w = (c: Col) => base(c) + (extra.get(c.name) ?? 0);
  const total = $derived(columns.reduce((s, c) => s + w(c), look.size.check));
  // The filter row is the grid's in the filter form `fields`; in `sentence` the filters are pills above the list.
  const filterRow = $derived(look.form.filters === "fields");
  const longDate = $derived(new Intl.DateTimeFormat(`${i18n.lang}-CH`, { weekday: "long", day: "numeric", month: "long" }));
  // The list form `pages` shows one page of lines (a group row is a line), the page following the active row; `scroll`
  // and `sections` show them all. The page size is a preference of the workstation. Entries [start, end) are shown,
  // laid out from y0.
  const paged = $derived(look.form.list === "pages");
  const sizes = [25, 50, 100];
  let size = $state(sizes.find((n) => String(n) === stored("page.size")) ?? sizes[0]);
  let page = $state(0);
  const pages = $derived(Math.max(1, Math.ceil(source.length / size)));
  const start = $derived(paged ? Math.min(page, pages - 1) * size : 0);
  const end = $derived(paged ? Math.min(source.length, start + size) : source.length);
  const y0 = $derived(source.top(start));
  const height0 = $derived(paged ? (end > start ? source.top(end - 1) + source.heightOf(end - 1) - y0 : 0) : source.height);
  // Rows show between the header rows and the total row; in `pages` the totals are in the page footer.
  const bodyH = $derived(Math.max(0, height - (filterRow ? 2 : 1) * look.size.head - (paged ? 0 : look.size.total)));
  const first = $derived(Math.max(start, source.indexAt(y0 + scrollTop)));
  const last = $derived(Math.min(end - 1, source.indexAt(y0 + scrollTop + bodyH)));
  const visible = $derived.by(() => {
    const out: number[] = [];
    for (let i = Math.max(start, first - OVERSCAN); i <= Math.min(end - 1, last + OVERSCAN); i++) out.push(i);
    return out;
  });

  $effect(() => {
    void source;
    untrack(() => {
      active = -1;
      anchor = -1;
      page = 0;
      if (viewport) viewport.scrollTop = 0;
    });
  });

  function turn(p: number) {
    page = Math.max(0, Math.min(pages - 1, p));
    if (viewport) viewport.scrollTop = 0;
  }

  function setSize(n: number) {
    store("page.size", String(n));
    page = Math.floor(start / n);
    size = n;
  }
  $effect(() => source.ensure(first - 40, last + 80));
  $effect(() => {
    ready = source.ready && (source.length === 0 || !!source.entry(first));
  });

  // What the header labels and the values need, measured in their own font once laid out (again when a font loads): a
  // label on up to `head-lines` lines, the widest value of the list shown (the page, else the rows read first). A
  // cell's padding and the header's sort mark are counted in. A look without header lines keeps the types' widths, but
  // for its fill columns.
  const pen = document.createElement("canvas").getContext("2d")!;
  let fonts = $state(0);
  $effect(() => {
    const loaded = () => fonts++;
    document.fonts.addEventListener("loadingdone", loaded);
    return () => document.fonts.removeEventListener("loadingdone", loaded);
  });
  function measure(el: Element) {
    const cs = getComputedStyle(el);
    pen.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    pen.letterSpacing = cs.letterSpacing;
    return (x: string) => pen.measureText(x).width;
  }
  // The scroll box's inner width; a scroll bar that comes or goes changes it without resizing the box: its header,
  // as wide as that inner width at least, tells.
  function inner(el: HTMLElement) {
    const ro = new ResizeObserver(() => (viewWidth = el.clientWidth));
    ro.observe(el);
    ro.observe(el.firstElementChild!);
    return () => ro.disconnect();
  }
  const padX = (el: Element) => parseFloat(getComputedStyle(el).paddingLeft) + parseFloat(getComputedStyle(el).paddingRight);
  $effect(() => {
    const lines = look.size.headLines;
    void fonts;
    const heads = [...(gridEl?.querySelectorAll<HTMLElement>(".hrow .hbtn") ?? [])];
    if (!lines || heads.length !== columns.length) return void (headNeed = {});
    const cs = getComputedStyle(heads[0]);
    const mark = parseFloat(cs.getPropertyValue("--icon-sm")) + parseFloat(cs.columnGap);
    const tw = measure(heads[0].querySelector("span") ?? heads[0]);
    const fit = (text: string) => {
      const words = text.split(" ");
      if (lines < 2 || words.length < 2) return tw(text);
      return Math.min(...words.slice(1).map((_, i) => Math.max(tw(words.slice(0, i + 1).join(" ")), tw(words.slice(i + 1).join(" ")))));
    };
    headNeed = Object.fromEntries(columns.map((c) => [c.name, Math.ceil(fit(label(c)) + padX(heads[0]) + mark)]));
  });
  $effect(() => {
    void fonts;
    const heads = [...(gridEl?.querySelectorAll<HTMLElement>(".hrow .hbtn") ?? [])];
    if (!fit || heads.length !== columns.length) return void (labelNeed = {});
    const cs = getComputedStyle(heads[0]);
    const mark = parseFloat(cs.getPropertyValue("--icon-sm")) + parseFloat(cs.columnGap);
    const tw = measure(heads[0].querySelector("span") ?? heads[0]);
    labelNeed = Object.fromEntries(columns.map((c) => [c.name, Math.ceil(tw(label(c)) + padX(heads[0]) + mark)]));
  });
  $effect(() => {
    void fonts;
    // the entries first: the effect runs again when they are read, and their rows laid out
    const entries: ReturnType<Source["entry"]>[] = [];
    for (let i = start; i < (paged ? end : Math.min(source.length, 200)); i++) entries.push(source.entry(i));
    void columns;
    const body = gridEl?.querySelector(".body");
    const row = body?.querySelector(".row[data-id]");
    const group = body?.querySelector(".row.group");
    if (!row && !group) return void (valueNeed = {});
    // A column's cell, on a row, else on a group row (its aggregate); what it shows of an entry.
    const cellOf = (i: number) => row?.children[i + 1] ?? (i >= lead ? group?.children[i - lead + 1] : undefined);
    const shows = (c: Col, i: number, e: ReturnType<Source["entry"]>) =>
      e?.kind === "row" ? display(c, e.row[c.name]) : e?.kind === "group" && i >= lead && aggKey(c) ? display({ ...c, ref: undefined, enum: undefined }, e.row[aggKey(c)!]) : "";
    const need = Object.fromEntries(columns.flatMap((c, i) => {
      const cell = cellOf(i);
      if (!cell || c.type === "bool" || c.ref === "file") return [];
      const tw = measure(cell);
      return [[c.name, Math.ceil(Math.max(0, ...entries.map((e) => tw(String(shows(c, i, e) ?? ""))))) + padX(cell) + 1]];
    }));
    // A group row's label spans the leading columns: the first one takes what the label needs past the others.
    const label = group?.querySelector<HTMLElement>(".lead > span");
    if (label && lead > 0) {
      const lw = measure(label);
      const cs = getComputedStyle(label.parentElement!);
      const after = ((label.nextElementSibling as HTMLElement | null)?.offsetWidth ?? 0) + parseFloat(cs.columnGap) + parseFloat(cs.paddingRight);
      const widest = Math.max(0, ...entries.map((e) => (e?.kind === "group" ? lw(source.q.group.map((g) => groupLabel(g, e.row[g])).join(" · ")) : 0)));
      const others = columns.slice(1, lead).reduce((s, c) => s + defaultWidth(c), look.size.check);
      need[columns[0].name] = Math.max(need[columns[0].name] ?? 0, Math.ceil(label.offsetLeft + widest + after - others) + 1);
    }
    valueNeed = need;
  });

  const aggKey = (c: Col) => {
    const a = source.q.agg.find((x) => x.col === c.name);
    return a && (a.fn === "count" ? "count" : `${a.fn}_${a.col}`);
  };
  // Leading columns without an aggregate are merged into one label cell on group and total rows.
  const lead = $derived.by(() => {
    const i = columns.findIndex((c) => aggKey(c));
    return i < 0 ? columns.length : i;
  });
  // The summed columns the list shows, the main one first (the page footer's totals).
  const sums = $derived(columns.filter((c) => aggKey(c) && aggKey(c) !== "count").sort((a, b) => +(b.name === main) - +(a.name === main)));
  const leadWidth = $derived(columns.slice(0, lead).reduce((s, c) => s + w(c), look.size.check));
  // The columns that stay put when the list scrolls sideways, with the check column: those a group row's label spans
  // (before the first aggregate), else the first; where each starts.
  const pinned = $derived(lead < columns.length ? lead : 1);
  const pinAt = $derived(columns.slice(0, pinned).reduce<number[]>((at, c, i) => [...at, i ? at[i - 1] + w(columns[i - 1]) : look.size.check], []));

  const idOf = (r: Row) => r.id as number | undefined;
  // The selection form `fill` has no check boxes: a click selects, Ctrl/Cmd and Shift add, Ctrl/Cmd+A selects all.
  const checks = $derived(look.form.selection !== "fill");

  // The selection form `lead`: a mark leads each row, the initials of its first column referencing a user, else of its
  // first column; its colour is one of the chart colours, chosen from the initials.
  const markCol = $derived(columns.find((c) => c.ref === "user") ?? columns[0]);
  const markOf = (r: Row) => initials(String(display(markCol, r[markCol.name]) ?? ""));
  // A cell's kind, which a look may weigh: a column with a total, a free text, another number.
  // The main measure: the first summed column.
  const main = $derived(source.q.agg.find((a) => a.fn !== "count")?.col);
  const kind = (c: Col) =>
    c.name === subject ? "subject"
    : c.name === main ? "agg"
    : isNumeric(c) ? "figure"
    : c.type === "text" && !c.ref && !c.enum ? "free"
    : c.type === "date" ? "date"
    : undefined;

  function groupLabel(g: string, v: unknown) {
    const c = given.find((x) => x.name === g) ?? { name: g, type: "text", format: "", nullable: true };
    if (sections && c.type === "date" && typeof v === "string") {
      const s = longDate.format(new Date(`${v}T12:00`));
      return s[0].toUpperCase() + s.slice(1);
    }
    return display(c, v) || "—";
  }
  const allSelected = $derived(selection.size > 0 && selection.size >= (source.totals?.count as number));

  function rowsBetween(a: number, b: number) {
    const out = new Map<number, Row>();
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) {
      const e = source.entry(i);
      if (e?.kind === "row" && idOf(e.row) != null) out.set(idOf(e.row)!, e.row);
    }
    return out;
  }

  function select(i: number, mode: "only" | "toggle" | "range") {
    const e = source.entry(i);
    active = i;
    if (mode === "range" && anchor >= 0) {
      selection = rowsBetween(anchor, i);
      return;
    }
    anchor = i;
    if (e?.kind !== "row" || idOf(e.row) == null) return;
    const id = idOf(e.row)!;
    if (mode === "toggle") {
      const next = new Map(selection);
      if (!next.delete(id)) next.set(id, e.row);
      selection = next;
    } else selection = new Map([[id, e.row]]);
  }

  async function selectAll() {
    if (allSelected) selection = new Map();
    else selection = new Map((await source.all()).filter((r) => idOf(r) != null).map((r) => [idOf(r)!, r]));
  }

  function reveal(i: number) {
    if (!viewport) return;
    if (i < start || i >= end) turn(Math.floor(i / size));
    const y = source.top(i) - y0;
    if (y < scrollTop) viewport.scrollTop = y;
    else if (y + look.size.row > scrollTop + bodyH) viewport.scrollTop = y + look.size.row - bodyH;
  }

  function move(i: number, e: KeyboardEvent) {
    i = Math.max(0, Math.min(source.length - 1, i));
    if (e.ctrlKey || e.metaKey) active = i;
    else select(i, e.shiftKey ? "range" : "only");
    reveal(i);
  }

  function keydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (target.closest(".grid-head") || target.closest("input, textarea, [contenteditable]")) return;
    const page = Math.max(1, Math.floor(bodyH / look.size.row) - 1);
    const cur = source.entry(active);
    const keys: Record<string, () => void> = {
      ArrowDown: () => move(active + 1, e),
      ArrowUp: () => move(active - 1, e),
      PageDown: () => move(active + page, e),
      PageUp: () => move(active - page, e),
      Home: () => move(0, e),
      End: () => move(source.length - 1, e),
      " ": () => select(active, "toggle"),
      Enter: () => (cur?.kind === "group" ? source.toggle(cur.key) : cur && onopen?.(cur.row)),
      ArrowRight: () => cur?.kind === "group" && !cur.open && source.toggle(cur.key),
      ArrowLeft: () => cur?.kind === "group" && cur.open && source.toggle(cur.key),
      a: () => (e.ctrlKey || e.metaKey) && selectAll(),
    };
    const fn = keys[e.key];
    if (!fn) return;
    e.preventDefault();
    fn();
  }

  function clickRow(i: number, e: MouseEvent) {
    select(i, e.shiftKey ? "range" : e.ctrlKey || e.metaKey ? "toggle" : "only");
  }

  function sortBy(c: Col, e: MouseEvent) {
    const cur = sort.find((s) => s.col === c.name);
    const next = !cur ? { col: c.name, dir: "asc" as const } : cur.dir === "asc" ? { col: c.name, dir: "desc" as const } : null;
    const rest = e.shiftKey ? sort.filter((s) => s.col !== c.name) : [];
    sort = next ? [...rest, next] : rest;
  }

  function setFilter(c: Col, f: ColFilter | null) {
    filter = [...filter.filter((x) => !("col" in x) || x.col !== c.name), ...(f ? [f] : [])];
  }

  function titleIfTruncated(e: MouseEvent) {
    const c = (e.target as HTMLElement).closest<HTMLElement>(".cell");
    const t = c?.querySelector<HTMLElement>(".text") ?? c;
    if (c && t) c.title = t.scrollWidth > t.clientWidth ? c.innerText : "";
  }

  function resize(c: Col, e: PointerEvent) {
    const grip = e.currentTarget as HTMLElement;
    const x0 = e.clientX;
    const w0 = w(c);
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove = (m) => (widths = { ...widths, [c.name]: Math.max(40, w0 + m.clientX - x0) });
    grip.onpointerup = () => (grip.onpointermove = null);
    e.stopPropagation();
  }
</script>

{#snippet value(c: Col, v: unknown)}
  {#if c.type === "bool"}
    {#if v}<Icon name="checked" />{/if}
  {:else if c.ref === "file"}
    {#if v != null}<Icon name="attachment" />{/if}
  {:else if linkOf(c, v)}
    <a class="text link" href={linkOf(c, v)}>{display(c, v)}</a>
  {:else}
    <span class="text">{display(c, v)}</span>
  {/if}
{/snippet}

{#snippet aggCells(r: Row)}
  {#each columns.slice(lead) as c (c.name)}
    {@const k = aggKey(c)}
    {@const v = k ? r[k] : undefined}
    <div class="cell num" class:main={c.name === main} class:neg={typeof v === "number" && v < 0} style:width="{w(c)}px">
      {#if k}{display({ ...c, ref: undefined, enum: undefined }, v)}{/if}
    </div>
  {/each}
{/snippet}

<!-- The grid is the one focus target of its body: a row or its check box gives the focus to the grid, which drives the
     active row; a row that leaves the window or the page takes no focus with it. -->
<div
  class="grid"
  class:scrolled={scrollTop > 0}
  class:sideways={scrollLeft > 0}
  class:lines={look.size.headLines > 1}
  role="grid"
  tabindex="0"
  bind:this={gridEl}
  aria-rowcount={source.length}
  aria-multiselectable="true"
  onkeydown={keydown}
>
  <div
    class="viewport"
    bind:this={viewport}
    bind:clientHeight={height}
    {@attach inner}
    onscroll={(e) => ((scrollTop = e.currentTarget.scrollTop), (scrollLeft = e.currentTarget.scrollLeft))}
  >
    <div class="grid-head" style:width="{total}px">
      <div class="hrow" role="row">
        <div class="cell check" role="columnheader">
          {#if checks && look.form.selection !== "lead"}<button class="checkbox" tabindex="-1" aria-label={t("ui.select_all")} data-state={allSelected ? "checked" : selection.size ? "indeterminate" : "unchecked"} onclick={selectAll}>
            {#if allSelected}<Icon name="box-checked" />{:else if selection.size}<Icon name="indeterminate" />{/if}
          </button>{/if}
        </div>
        {#each columns as c, ci (c.name)}
          {@const s = sort.findIndex((x) => x.col === c.name)}
          <div class="cell hcell" class:pin={ci < pinned} style:--pin={ci < pinned ? `${pinAt[ci]}px` : undefined} role="columnheader" aria-sort={s < 0 ? "none" : sort[s].dir === "asc" ? "ascending" : "descending"} style:width="{w(c)}px">
            <button class="hbtn" class:num={isNumeric(c)} class:sorted={s >= 0} title={c.description ?? label(c)} onclick={(e) => sortBy(c, e)}>
              <span>{label(c)}</span>
              {#if s >= 0}
                <Icon name={sort[s].dir === "asc" ? "sort-up" : "sort-down"} />
                {#if sort.length > 1}<sup>{s + 1}</sup>{/if}
              {/if}
            </button>
            <div class="grip" role="separator" aria-orientation="vertical" onpointerdown={(e) => resize(c, e)}></div>
          </div>
        {/each}
      </div>
      {#if filterRow}
        <div class="frow" role="row">
          <div class="cell check"></div>
          {#each columns as c, ci (c.name)}
            <div class="cell fcell" class:pin={ci < pinned} style:--pin={ci < pinned ? `${pinAt[ci]}px` : undefined} style:width="{w(c)}px">
              <span class="ficon" aria-hidden="true"><Icon name="filter" /></span>
              <GridFilter col={c} filter={filter.find((f): f is ColFilter => "col" in f && f.col === c.name)} onchange={(f) => setFilter(c, f)} />
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <!-- svelte-ignore a11y_mouse_events_have_key_events (a native title only, for truncated cells) -->
    <div class="body" role="rowgroup" style:height="{height0}px" style:width="{total}px" onmouseover={titleIfTruncated} onfocusin={() => gridEl?.focus({ preventScroll: true })}>
      {#each visible as i (i)}
        {@const e = source.entry(i)}
        {#if e?.kind === "group"}
          <!-- svelte-ignore a11y_click_events_have_key_events (keys are handled by the grid) -->
          <div
            class="row group"
            class:active={i === active}
            role="row"
            tabindex="-1"
            aria-expanded={e.open}
            style:transform="translateY({source.top(i) - y0}px)"
            onclick={() => {
              active = i;
              source.toggle(e.key);
            }}
          >
            <div class="cell lead" style:width="{leadWidth}px">
              <Icon name={e.open ? "group-open" : "group-closed"} />
              <span>{source.q.group.map((g) => groupLabel(g, e.row[g])).join(" · ")}</span>
              <Badge>{fmtNumber(e.count)}</Badge>
            </div>
            {@render aggCells(e.row)}
          </div>
        {:else if e}
          {@const id = idOf(e.row)}
          {@const sel = id != null && selection.has(id)}
          {@const flag = id != null ? flags?.get(id) : undefined}
          <!-- svelte-ignore a11y_click_events_have_key_events (keys are handled by the grid) -->
          <div
            class="row"
            class:alt={i % 2 === 1}
            class:selected={sel}
            class:active={i === active}
            class:flagged={flag}
            role="row"
            tabindex="-1"
            aria-selected={sel}
            data-id={id}
            style:transform="translateY({source.top(i) - y0}px)"
            onclick={(ev) => clickRow(i, ev)}
            ondblclick={() => onopen?.(e.row)}
          >
            <div class="cell check" style:--depth={e.depth}>
              {#if look.form.selection === "lead"}
                {@const m = markOf(e.row)}
                <span class="mark" style:--hue={hue(m)} aria-hidden="true">{m}</span>
              {/if}
              {#if checks}
                <button class="checkbox" tabindex="-1" aria-label={t("ui.select")} data-state={sel ? "checked" : "unchecked"} onclick={(ev) => { ev.stopPropagation(); select(i, "toggle"); }}>
                  {#if sel}<Icon name="box-checked" />{/if}
                </button>
              {/if}
            </div>
            {#each columns as c, ci (c.name)}
              {@const v = e.row[c.name]}
              <div class="cell" class:pin={ci < pinned} style:--pin={ci < pinned ? `${pinAt[ci]}px` : undefined} class:num={isNumeric(c)} class:neg={typeof v === "number" && v < 0 && isNumeric(c)} data-kind={kind(c)} style:width="{w(c)}px">
                {#if cell}{@render cell(e.row, c)}{:else if ci === 0 && flag}
                  <!-- feedback: alert, snackbar: the message shows apart from the list; a refused row leads with its sign. -->
                  <Tooltip text={flag.join(", ")}><span class="flag">{#if look.form.feedback === "alert" || look.form.feedback === "snackbar"}<Icon name="refused" />{/if}{@render value(c, v)}</span></Tooltip>
                {:else}{@render value(c, v)}{/if}
              </div>
            {/each}
          </div>
        {:else}
          <div class="row loading" style:transform="translateY({source.top(i) - y0}px)"><div class="cell" style:width="{total}px"><span class="skeleton"></span></div></div>
        {/if}
      {/each}
      {#if source.ready && source.length === 0}<div class="empty-state">{t("ui.no_rows")}</div>{/if}
    </div>

    {#if !paged}
      <div class="total" role="row" style:width="{total}px">
        <div class="cell lead" style:width="{leadWidth}px">
          {#if sections}{t("ui.total")} · {tn("ui.rows", (source.totals?.count as number) ?? 0)}{:else}{t("ui.total")}<Badge>{fmtNumber((source.totals?.count as number) ?? 0)}</Badge>{/if}
        </div>
        {#if source.totals}{@render aggCells(source.totals)}{/if}
      </div>
    {/if}
  </div>
  {#if paged}
    <!-- list: pages: the footer holds the totals (the main one first, the others by their label) and the rows, then the
         page size, the range and the way through the pages. -->
    {@const tot = source.totals}
    <footer class="pager">
      <span class="sums">
        {#each sums as c (c.name)}
          {@const k = aggKey(c)!}
          <span class="sum" class:main={c.name === main}>{c.name === main ? t("ui.total") : label(c)}<b class="num">{tot ? display({ ...c, ref: undefined, enum: undefined }, tot[k]) : ""}</b></span>
        {/each}
        <span class="muted">{tn("ui.rows", (tot?.count as number) ?? 0)}</span>
      </span>
      <span class="muted">{t("ui.rows_per_page")}</span>
      <Select items={sizes.map((n) => ({ value: String(n), label: String(n) }))} value={String(size)} onValueChange={(v) => setSize(+v)} />
      <span class="range muted">{t("ui.page_range", { from: fmtNumber(source.length ? start + 1 : 0), to: fmtNumber(end), n: fmtNumber(source.length) })}</span>
      <span class="turn">
        <IconButton icon="first" label={t("ui.first_page")} disabled={start === 0} onclick={() => turn(0)} />
        <IconButton icon="previous" label={t("ui.previous_page")} disabled={start === 0} onclick={() => turn(page - 1)} />
        <IconButton icon="next" label={t("ui.next_page")} disabled={end >= source.length} onclick={() => turn(page + 1)} />
        <IconButton icon="last" label={t("ui.last_page")} disabled={end >= source.length} onclick={() => turn(pages - 1)} />
      </span>
    </footer>
  {/if}
</div>

<style>
  .grid {
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    padding: var(--inset-content);
    font-size: var(--fs-grid);
    background: var(--surface);
    outline: none;
    user-select: none;
  }
  .grid:focus-visible .row.active {
    outline: var(--bw) solid var(--accent);
    outline-offset: calc(-1 * var(--bw));
  }
  /* A selected row may reach past the list's edges by the look's bleed: the scroll box takes it in its padding. */
  .viewport {
    position: relative;
    flex: 1;
    margin: 0 calc(-1 * var(--row-bleed));
    padding: 0 var(--row-bleed);
    overflow: auto;
    scroll-padding-inline: var(--row-bleed);
    font-variant-numeric: tabular-nums;
  }
  .grid-head {
    position: sticky;
    top: 0;
    z-index: 2;
    min-width: 100%;
    background: var(--grid-head);
  }
  .hrow,
  .frow,
  .row {
    display: flex;
    height: var(--h-row);
  }
  .hrow {
    height: var(--h-grid-header);
    border-bottom: var(--grid-head-rule-rest);
    background: inherit;
    font-size: var(--fs-grid-head);
  }
  .grid.scrolled .hrow {
    border-bottom: var(--grid-head-rule);
  }
  .frow {
    height: var(--h-grid-header);
    border-bottom: var(--filter-row-rule);
    background: var(--filter-row);
  }
  .cell {
    display: flex;
    align-items: center;
    flex: none;
    gap: var(--s-2);
    padding: var(--cell-pad);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .cell.num {
    justify-content: flex-end;
  }
  /* A cut value ends as the look says: clipped by its cell, or within its text box, with an ellipsis. */
  .text {
    min-width: 0;
    overflow: var(--cell-text-clip);
    text-overflow: var(--cell-overflow);
  }
  .link {
    color: var(--accent);
  }
  .link:hover {
    text-decoration: underline;
  }
  .cell.check {
    position: relative;
    width: var(--w-check);
    padding: 0 0 0 var(--check-inset-head);
  }
  /* Once the list scrolls sideways, the check column and the leading columns stay put, on their row's own fill. */
  .grid.sideways .cell.check,
  .grid.sideways .cell.pin {
    position: sticky;
    z-index: 1;
    background: inherit;
  }
  .grid.sideways .cell.pin {
    left: var(--pin);
  }
  .grid.sideways .cell.check {
    left: 0;
    border-radius: inherit;
  }
  .row .cell.check {
    padding-left: calc(var(--check-inset) + var(--depth) * var(--group-indent));
  }
  .checkbox {
    width: var(--checkbox-sm);
    height: var(--checkbox-sm);
  }
  /* Row checkboxes show at rest as the look says, and on hover, on selected rows and on the keyboard row (Space
     selects). */
  .row .checkbox {
    opacity: var(--check-rest);
  }
  .row:hover .checkbox,
  .row.selected .checkbox,
  .grid:focus-visible .row.active .checkbox {
    opacity: 1;
  }
  .hcell {
    position: relative;
    padding: 0;
  }
  .hbtn {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    width: 100%;
    height: 100%;
    padding: var(--cell-pad);
    border: 0;
    background: transparent;
    color: var(--grid-head-text);
    font-weight: var(--fw-grid-head);
    text-align: left;
    cursor: pointer;
  }
  .hbtn span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  /* A label on the lines the look gives a header (its column is as wide as the label needs on them). */
  .grid.lines .hbtn span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    white-space: normal;
  }
  .grid.lines .hbtn.num span {
    text-align: right;
  }
  .hbtn.num {
    justify-content: flex-end;
  }
  .hbtn:hover {
    background: var(--hover);
  }
  .hbtn :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
    color: var(--sort-mark);
  }
  .hbtn sup {
    display: var(--sort-rank);
    font-size: var(--fs-sup);
    color: var(--sort-mark);
  }
  .hbtn.sorted {
    color: var(--grid-head-sorted);
  }
  .grip {
    position: absolute;
    right: 0;
    top: var(--s-2);
    bottom: var(--s-2);
    width: 5px;
    border-right: var(--col-rule);
    cursor: col-resize;
  }
  .grip:hover {
    border-right: var(--w-mark) solid var(--accent);
  }
  .fcell {
    position: relative;
    padding: 0 var(--s-1);
  }
  /* A filter field may lead with the filter's icon while it is empty; at rest it has the look's fill. */
  .ficon {
    position: absolute;
    left: calc(var(--s-1) + var(--s-3));
    display: flex;
    color: var(--text-disabled);
    pointer-events: none;
  }
  .fcell .ficon :global(svg) {
    width: var(--icon-filter);
    height: var(--icon-filter);
  }
  .fcell:not(:has(input:placeholder-shown)) .ficon {
    visibility: hidden;
  }
  .fcell :global(.input) {
    height: var(--h-filter);
    padding: 0 var(--s-3) 0 var(--pad-filter);
    border-color: transparent;
    border-radius: var(--r-filter);
    background: var(--filter-fill);
    box-shadow: none;
    font-size: var(--fs-filter);
  }
  .fcell :global(.combo) {
    padding-left: var(--pad-filter);
  }
  .fcell :global(.input:focus),
  .fcell :global(.input:focus-within) {
    box-shadow: var(--input-focus-shadow);
  }
  .fcell :global(.input:hover),
  .fcell :global(.input:focus),
  .fcell :global(.input:focus-within) {
    border-color: var(--border);
    background: var(--control);
  }
  .fcell :global(.field-btn) {
    width: 18px;
    visibility: hidden;
  }
  .fcell:hover :global(.field-btn),
  .fcell:focus-within :global(.field-btn) {
    visibility: visible;
  }
  /* A choice in the filter row keeps a plain mark. */
  .fcell :global(.select > svg) {
    padding: 0;
    background: transparent;
    color: var(--text-muted);
  }
  .fcell :global(.select .muted) {
    color: var(--text-disabled);
  }
  .body {
    position: relative;
    min-width: 100%;
  }
  /* A row's fill: a state's tint over its base, opaque, so the columns that stay put cover what scrolls under them. */
  .row {
    --base: var(--surface);
    --tint: transparent;
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    border-bottom: var(--grid-rule);
    background: linear-gradient(var(--tint), var(--tint)), var(--base);
    cursor: default;
  }
  .row.alt {
    --tint: var(--row-alt);
  }
  .row:hover {
    --tint: var(--hover);
  }
  .row.selected {
    --tint: var(--selection);
    border-radius: var(--r-row);
  }
  /* A selected row's fill reaches past the list's edges by the look's bleed, into the scroll box's padding. */
  .row.selected::after {
    content: "";
    position: absolute;
    inset: 0 calc(-1 * var(--row-bleed));
    z-index: -1;
    border-radius: inherit;
    background: inherit;
  }
  /* Contiguous selected rows read as one block. */
  .row.selected:has(+ .row.selected) {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
  .row.selected + .row.selected {
    border-top-left-radius: 0;
    border-top-right-radius: 0;
  }
  .row.flagged {
    --tint: var(--flag-fill);
    box-shadow: inset var(--w-flag) 0 0 var(--flag-bar);
  }
  .row.group {
    --base: var(--bg-app);
    --tint: transparent;
    height: var(--h-group);
    font-weight: var(--fw-semibold);
    cursor: pointer;
  }
  /* A group row's chevron and label: where the look sets them. */
  .row.group .lead {
    padding-left: var(--group-inset);
    gap: var(--group-gap);
  }
  .row.group :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
    color: var(--text-muted);
  }
  .lead {
    position: sticky;
    left: 0;
    z-index: 1;
    gap: var(--s-3);
    background: inherit;
  }
  .lead span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cell :global(svg) {
    width: var(--icon-cell);
    height: var(--icon-cell);
  }
  .flag {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    color: var(--flag-text);
  }
  .flag :global(svg) {
    color: var(--warning-sign);
  }
  :global([data-form-selection="fill"]) .row.selected .flag :global(svg) {
    color: var(--warning-on-fill);
  }
  /* feedback: inline: the message is in the list's callout; the row keeps a dot of the accent. */
  :global([data-form-feedback="inline"]) .row.flagged {
    --tint: var(--selection);
    box-shadow: none;
  }
  :global([data-form-feedback="inline"]) .flag {
    display: inline-flex;
    align-items: center;
    gap: var(--s-3);
    color: inherit;
  }
  :global([data-form-feedback="inline"]) .flag::after {
    content: "";
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: var(--accent);
  }
  .skeleton {
    display: block;
    width: 40%;
    height: var(--h-skeleton);
    border-radius: calc(var(--h-skeleton) / 2);
    background: var(--header);
  }
  .total {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: flex;
    height: var(--h-total);
    min-width: 100%;
    border-top: var(--total-rule);
    background: var(--surface);
    font-weight: var(--fw-semibold);
  }
  /* The total row's count, in the look's way. */
  .total :global(.badge) {
    background: var(--count-fill);
    color: var(--count-text);
    font-weight: var(--fw-count);
  }
  /* The main total may be wider than its column: it reaches left over the empty cells before it. */
  .total .num.main {
    overflow: visible;
    font-size: var(--fs-total);
  }
  /* A look weighs a row's cells by kind. */
  .row:not(.group) [data-kind="agg"] {
    font-weight: var(--fw-cell-agg);
  }
  .row:not(.group) [data-kind="subject"] {
    font-weight: var(--fw-cell-subject);
  }
  .row:not(.group) [data-kind="free"] {
    color: var(--cell-text-free);
  }
  .row:not(.group) [data-kind="figure"]:not(.neg) {
    color: var(--cell-text-num);
  }
  .row:not(.group) [data-kind="date"] {
    color: var(--cell-text-date);
  }

  /* selection: lead: the row's mark, replaced by a round check box on hover, on the keyboard row and when selected. */
  .mark {
    position: absolute;
    left: calc((var(--w-check) - var(--w-lead)) / 2);
    display: grid;
    place-items: center;
    width: var(--w-lead);
    height: var(--w-lead);
    border-radius: 50%;
    background: color-mix(in srgb, var(--hue) 14%, var(--surface));
    color: color-mix(in srgb, var(--hue) 60%, var(--text));
    font-size: var(--fs-lead);
    font-weight: var(--fw-title);
    letter-spacing: 0;
  }
  /* The header has no box to select all (Ctrl/Cmd+A does): the first column's label starts over the marks. */
  :global([data-form-selection="lead"]) .hrow .check + .hcell {
    overflow: visible;
  }
  :global([data-form-selection="lead"]) .hrow .check + .hcell .hbtn {
    width: calc(100% + var(--w-check));
    margin-left: calc(-1 * var(--w-check));
    padding-left: 0;
  }
  :global([data-form-selection="lead"]) .row .cell.check {
    padding-left: calc((var(--w-check) - var(--checkbox-sm)) / 2);
  }
  :global([data-form-selection="lead"]) .checkbox {
    border-radius: 50%;
  }
  :global([data-form-selection="lead"]) .row:hover .mark,
  :global([data-form-selection="lead"]) .row.selected .mark,
  :global([data-form-selection="lead"]) .grid:focus-visible .row.active .mark {
    visibility: hidden;
  }

  /* selection: fill: a selected row is filled like a filled control, inset from the list's edges; contiguous selected
     rows make one block (the radius rules above). */
  :global([data-form-selection="fill"]) .row.selected {
    --base: transparent;
    --tint: transparent;
    color: var(--text-on-fill);
  }
  :global([data-form-selection="fill"]) .row.selected::before {
    content: "";
    position: absolute;
    inset: 0 var(--s-3) calc(-1 * var(--bw));
    z-index: -1;
    border-radius: inherit;
    background: var(--selection-fill);
  }
  :global([data-form-selection="fill"]) .row.selected .neg,
  :global([data-form-selection="fill"]) .row.selected .flag,
  :global([data-form-selection="fill"]) .row.selected [data-kind] {
    color: inherit;
  }

  /* list: sections: a group row is a section title, its count and chevron shown on hover. */
  :global([data-form-list="sections"]) .row.group {
    --base: var(--surface);
    align-items: flex-end;
    padding-bottom: var(--s-3);
    border-bottom-color: transparent;
    color: var(--text-muted);
    font-size: var(--fs-caption);
  }
  /* The total row's label is a quiet line: the total, then the rows it counts. */
  :global([data-form-list="sections"]) .total .lead {
    color: var(--text-muted);
    font-weight: normal;
  }
  :global([data-form-list="sections"]) .total {
    align-items: center;
  }
  :global([data-form-list="sections"]) .total .num.main {
    position: relative;
    z-index: 2;
  }
  /* The section titles and the total row start at the list's left edge. */
  :global([data-form-list="sections"]) .row.group .lead,
  :global([data-form-list="sections"]) .total .lead {
    padding-left: 0;
  }
  :global([data-form-list="sections"]) .row.group .lead :global(svg) {
    order: 1;
  }
  :global([data-form-list="sections"]) .row.group :global(.badge),
  :global([data-form-list="sections"]) .row.group :global(svg) {
    visibility: hidden;
  }
  :global([data-form-list="sections"]) .row.group:hover :global(.badge),
  :global([data-form-list="sections"]) .row.group:hover :global(svg) {
    visibility: visible;
  }
  /* list: pages: the page footer under the list: page size, range, previous and next. */
  :global([data-form-list="pages"]) .grid {
    flex-direction: column;
  }
  .pager {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: flex-end;
    gap: var(--s-4);
    height: var(--h-footer);
    padding: 0 var(--s-6) 0 var(--s-7);
    border-top: var(--bw) solid var(--border);
    background: var(--surface);
    font-variant-numeric: tabular-nums;
  }
  .pager :global(.select) {
    width: auto;
    height: var(--h-compact);
    padding: 0 0 0 var(--s-2);
    border-color: transparent;
    background: transparent;
    box-shadow: none;
  }
  /* The totals that fit, each whole: one line high, a total that does not fit wraps out of sight. */
  .sums {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--s-7);
    min-width: 0;
    height: 1lh;
    overflow: hidden;
    white-space: nowrap;
  }
  .sum {
    display: flex;
    gap: var(--s-4);
    color: var(--text-muted);
  }
  .sum b {
    color: var(--text);
    font-weight: var(--fw-semibold);
  }
  .sum.main {
    color: var(--text);
  }
  .sum.main b {
    font-weight: var(--fw-total);
  }
  .range {
    margin: 0 var(--s-6) 0 var(--s-5);
  }
  .turn {
    display: flex;
  }
  .turn :global(.btn:disabled svg) {
    color: var(--border);
  }
  .empty-state {
    padding: var(--s-8);
    color: var(--text-muted);
    text-align: center;
  }
  .neg {
    color: var(--negative);
  }
</style>
