<script lang="ts">
  import type { Agg, Col, Filter, Row, Tile } from "../api/contract";
  import NumberChart from "../chart/Number.svelte";
  import Bar from "../chart/Bar.svelte";
  import Line from "../chart/Line.svelte";
  import Donut from "../chart/Donut.svelte";
  import Progress from "../chart/Progress.svelte";
  import Heatmap from "../chart/Heatmap.svelte";
  import Table from "../chart/Table.svelte";
  import { num, type Axis, type Series } from "../chart/chart";
  import { follow } from "../app/cache.svelte";
  import { display } from "../app/display";
  import { resolve } from "../app/params";
  import { go } from "../app/router.svelte";
  import { colLabel, screenIcon, session, view } from "../app/session.svelte";
  import { fmtDate, fmtNumber, isoDate } from "../ds/format";
  import Icon from "../ds/Icon.svelte";
  import { hue } from "../ds/mark";
  import { look } from "../ds/look.svelte";
  import { has, i18n, t } from "../labels/i18n.svelte";

  // A tile (SPEC §20 Dashboard): its view read through the cache with its wrap, drawn. The first group is the axis,
  // the second the series; without a second group, each aggregate is a series.
  // `cols`: the columns of the dashboard's twelve it takes.
  let { tile, params, cols = 12, onshown }: { tile: Tile; params: Record<string, unknown>; cols?: number; onshown: () => void } = $props();

  type Group = NonNullable<NonNullable<Tile["wrap"]>["group"]>[number];
  const v = $derived(view(tile.view)!);
  const wrap = $derived(tile.wrap ?? {});
  const [g0, g1] = $derived(wrap.group ?? []);
  const aggs = $derived(wrap.agg ?? []);
  // The screen's params the view has, then the tile's own.
  const own = $derived({
    ...Object.fromEntries(v.params.filter((p) => p.name in params).map((p) => [p.name, params[p.name]])),
    ...Object.fromEntries(Object.entries(tile.params ?? {}).map(([k, e]) => [k, resolve(e, session.me)])),
  });

  let rows = $state.raw<Row[] | null>(null);
  let failed = $state(false);
  $effect(() =>
    follow(
      [[tile.view, { ...wrap, params: own }]],
      ([r]) => {
        rows = r;
        failed = false;
        onshown();
      },
      () => {
        failed = true;
        onshown();
      },
    ),
  );

  const colOf = (name: string) => v.columns.find((c) => c.name === name)!;
  const keyOf = (g: Group) => (typeof g === "string" ? g : `${g.col}_${g.by}`);
  const aggKey = (a: Agg) => (a.fn === "count" ? "count" : `${a.fn}_${a.col}`);
  // An aggregate has the format of its column; a count is a plain number.
  const aggCol = (a: Agg): Col => (a.fn === "count" ? { name: "count", type: "int8", format: "", nullable: false } : { ...colOf(a.col), name: aggKey(a) });
  const aggLabel = (a: Agg) => (a.fn === "count" ? t("ui.count") : colLabel(a.col));
  const month = $derived(new Intl.DateTimeFormat(`${i18n.lang}-CH`, { month: "short", year: "2-digit" }));
  const period: Record<string, (iso: string) => string> = {
    day: fmtDate,
    week: (iso) => fmtDate(iso).slice(0, 5),
    month: (iso) => month.format(new Date(`${iso}T00:00`)),
    year: (iso) => iso.slice(0, 4),
  };
  const fmtOf = (g: Group) => (x: unknown) =>
    x == null ? "—" : typeof g === "string" ? display(colOf(g), x) || String(x) : period[g.by](String(x));
  const series = (c: Col, key: string, label: string): Series => ({
    key, label, fmt: (n) => display(c, n), tick: (n) => (c.format === "money" ? fmtNumber(n) : display(c, n)), unit: c.format === "min" ? 60 : 1,
  });

  const axis = $derived<Axis | undefined>(g0 ? { key: keyOf(g0), fmt: fmtOf(g0) } : undefined);
  // Rows by axis value, one key per series: the second group's values pivoted, or the aggregates.
  const data = $derived.by(() => {
    if (!rows) return null;
    if (!g1 || !g0) return { rows, series: aggs.map((a) => series(aggCol(a), aggKey(a), aggLabel(a))) };
    const [k0, k1, a] = [keyOf(g0), keyOf(g1), aggs[0]];
    const values = [...new Set(rows.map((r) => r[k1]))];
    const wide = new Map<unknown, Row>();
    for (const r of rows) wide.set(r[k0], { ...(wide.get(r[k0]) ?? { [k0]: r[k0] }), [`s${values.indexOf(r[k1])}`]: r[aggKey(a)] });
    return { rows: [...wide.values()], series: values.map((x, i) => series(aggCol(a), `s${i}`, fmtOf(g1)(x))) };
  });
  // A table shows the groups and the aggregates, or the view's columns but those its params fix.
  const table = $derived<[Col, string][]>(
    g0 || aggs.length
      ? [
          ...(wrap.group ?? []).map((g): [Col, string] => {
            const c = colOf(typeof g === "string" ? g : g.col);
            return [{ ...c, name: keyOf(g) }, colLabel(c.name)];
          }),
          ...aggs.map((a): [Col, string] => [aggCol(a), aggLabel(a)]),
        ]
      : v.columns.filter((c) => c.name !== "id" && !(c.name in own)).map((c): [Col, string] => [c, colLabel(c.name)]),
  );

  // The linked screen, with the tile's params and filter that its view has; a mark adds its axis value (a plain column).
  const target = $derived(session.meta.screens.find((s) => s.id === tile.link));
  function open(extra: Filter[] = []) {
    const tv = target && view(target.views[0]);
    if (!target || !tv) return;
    const hasCol = (c: string) => tv.columns.some((x) => x.name === c);
    go(target.id, {
      params: Object.fromEntries(Object.entries(own).filter(([k]) => tv.params.some((p) => p.name === k))),
      wrap: { filter: [...(wrap.filter ?? []), ...extra].filter((f) => !("col" in f) || hasCol(f.col)) },
    });
  }
  const pick = $derived(
    target && typeof g0 === "string" ? (r: Row) => open([r[g0] == null ? { col: g0, op: "null" } : { col: g0, op: "eq", value: r[g0] }]) : undefined,
  );
  const title = $derived(has(tile.title) ? t(tile.title) : tile.title);
  // The row of the period that holds today, on a time axis.
  const current = $derived.by(() => {
    if (!data || !g0 || typeof g0 === "string") return undefined;
    const today = isoDate(new Date());
    const i = data.rows.findLastIndex((r) => String(r[keyOf(g0)]) <= today);
    return i < 0 ? undefined : i;
  });
  // tiles: icons: a number leads with the icon of the screen it opens, on a filled square of that screen's hue;
  // inline: the icon leads the number's title, its secondary figure follows the figure on its line.
  const iconed = $derived(look.form.tiles === "icons" && tile.form === "number");
  const inline = $derived(look.form.tiles === "inline" && tile.form === "number");
</script>

<article class="tile" class:figure={tile.form === "number"} class:iconed class:inline style:--cols={cols} data-tile={tile.title} data-state={failed ? "error" : !data ? "loading" : data.rows.length ? "shown" : "empty"}>
  {#if iconed}<span class="tile-icon" style:--hue={hue(target?.id ?? tile.title)}><Icon name={target ? screenIcon(target) : "board"} /></span>{/if}
  <header>
    {#if inline}<Icon name={target ? screenIcon(target) : "board"} />{/if}
    {#if target}<button class="title link" onclick={() => open()}>{title}</button>{:else}<h3 class="title">{title}</h3>{/if}
  </header>
  {#if failed}
    <p class="note">{t("ui.tile_error")}</p>
  {:else if !data}
    <div class="skeleton"></div>
  {:else if !data.rows.length}
    <p class="note">{t("ui.no_data")}</p>
  {:else if tile.form === "number"}
    {@const [a, b] = data.series}
    <NumberChart value={a.fmt(num(data.rows[0], a.key))} secondary={b && `${b.label} ${b.fmt(num(data.rows[0], b.key))}`} />
  {:else if tile.form === "table" || !axis}
    <Table rows={data.rows} columns={table.map(([c]) => c)} label={(c) => table.find(([x]) => x === c)![1]} {title} onpick={pick} />
  {:else if tile.form === "bar"}
    <Bar rows={data.rows} x={axis} series={data.series} {title} horizontal={tile.horizontal} stacked={tile.stacked} target={tile.target} {current} onpick={pick} height={look.size.chart} />
  {:else if tile.form === "line"}
    <Line rows={data.rows} x={axis} series={data.series} {title} onpick={pick} height={look.size.chart} />
  {:else if tile.form === "donut"}
    <Donut rows={data.rows} x={axis} value={data.series[0]} {title} onpick={pick} height={look.size.donut} />
  {:else if tile.form === "progress"}
    <Progress rows={data.rows} x={axis} actual={data.series[0]} target={data.series[1]} {title} onpick={pick} />
  {:else if tile.form === "heatmap"}
    <Heatmap rows={data.rows} x={axis} value={data.series[0]} {title} onpick={pick} />
  {/if}
</article>

<style>
  .tile {
    grid-column: span var(--cols);
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    min-width: 0;
    padding: var(--pad-tile);
    border: var(--tile-rule);
    border-radius: var(--r-tile);
    background: var(--card);
    box-shadow: var(--shadow-card);
  }
  .tile.figure {
    grid-column: auto;
    border: var(--figure-rule);
    background: var(--figure-fill);
  }
  /* tiles: inline: the number's title leads with its icon, in small type; the secondary figure on the figure's line. */
  .inline header {
    display: flex;
    align-items: center;
    gap: var(--s-4);
  }
  .inline header :global(svg) {
    color: var(--accent);
  }
  .inline .title {
    color: var(--text-muted);
    font-size: var(--fs-grid-head);
    font-weight: var(--fw-button);
  }
  .inline :global(.number) {
    flex-direction: row;
    align-items: baseline;
    gap: var(--s-5);
  }
  .inline :global(.secondary) {
    font-size: var(--fs-grid-head);
  }
  /* tiles: icons: the icon, then the label over the figure; the secondary figure at the end, on the figure's line. */
  :global([data-form-tiles="icons"]) .iconed {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    column-gap: var(--s-5);
    row-gap: 0;
  }
  .tile-icon {
    display: grid;
    grid-row: 1 / 3;
    place-items: center;
    width: var(--tile-icon);
    height: var(--tile-icon);
    border-radius: var(--r-tile-icon);
    background: var(--hue);
    color: var(--text-on-fill);
  }
  .tile-icon :global(svg) {
    width: calc(var(--tile-icon) * 0.56);
    height: calc(var(--tile-icon) * 0.56);
  }
  .iconed header {
    grid-column: 2 / 4;
  }
  .iconed .title {
    color: var(--text-muted);
    font-size: var(--fs-grid-head);
    font-weight: var(--fw-button);
  }
  .iconed :global(.number) {
    display: contents;
  }
  .iconed :global(.secondary) {
    align-self: end;
    font-size: var(--fs-grid-head);
  }
  @media (max-width: 1100px) {
    .tile {
      grid-column: span min(var(--cols), 2);
    }
  }
  :global([data-form-tiles="sections"]) .tile {
    padding: var(--s-6) var(--s-7) var(--s-7);
    border: 0;
    border-bottom: var(--bw) solid var(--border);
    border-radius: 0;
    background: transparent;
    box-shadow: calc(-1 * var(--bw)) 0 0 var(--border);
  }
  /* tiles: sections: a chart is a section of the page, against its edges, set apart by space; numbers share a row
     framed by rules, each but the first after a rule. */
  :global([data-form-tiles="sections"]) .tile:not(.figure) {
    padding: var(--s-6) 0 var(--s-7);
    border-bottom: 0;
    box-shadow: none;
  }
  /* tiles: sections: a number reads under a quiet label, the first of a row against the list's edge. */
  :global([data-form-tiles="sections"]) .figure {
    gap: var(--s-2);
    padding: var(--s-6) var(--s-7);
    border-top: var(--bw) solid var(--border);
  }
  :global([data-form-tiles="sections"]) .figure:first-child {
    padding-left: 0;
    box-shadow: none;
  }
  :global([data-form-tiles="sections"]) .figure .title {
    color: var(--text-muted);
    font-size: var(--fs-caption);
    font-weight: var(--fw-button);
  }
  .title {
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text);
    font: inherit;
    font-size: var(--fs-section);
    font-weight: var(--fw-semibold);
    text-align: left;
  }
  .link {
    cursor: pointer;
  }
  .link:hover {
    color: var(--accent);
    text-decoration: underline;
  }
  .note {
    margin: 0;
    color: var(--text-muted);
  }
  .skeleton {
    height: 48px;
    border-radius: var(--r-input);
    background: var(--surface-subtle);
  }

</style>
