<script lang="ts">
  import { untrack } from "svelte";
  import type { Command, Filter, Row, Screen, Sort, Wrap } from "../api/contract";
  import CommandBar from "../ds/CommandBar.svelte";
  import Button from "../ds/Button.svelte";
  import Tooltip from "../ds/Tooltip.svelte";
  import Select from "../ds/Select.svelte";
  import Drawer from "../ds/Drawer.svelte";
  import Dialog from "../ds/Dialog.svelte";
  import Grid from "../grid/Grid.svelte";
  import { Source } from "../grid/source.svelte";
  import Params from "./Params.svelte";
  import Detail from "./Detail.svelte";
  import CommandDialog from "./CommandDialog.svelte";
  import RunDialog from "./RunDialog.svelte";
  import SavedViews from "./SavedViews.svelte";
  import Icon from "../ds/Icon.svelte";
  import IconButton from "../ds/IconButton.svelte";
  import Callouts from "../ds/Callouts.svelte";
  import FilterPills, { filtering } from "../grid/FilterPills.svelte";
  import Menu, { type MenuItem } from "../ds/Menu.svelte";
  import { reading, typed } from "../grid/reading";
  import BarEnd from "../shell/BarEnd.svelte";
  import { palette } from "../shell/Palette.svelte";
  import { region } from "../ds/feedback.svelte";
  import { look } from "../ds/look.svelte";
  import { evaluate, execute } from "./commands";
  import { colLabel, command, screenIcon, screenLabel, screenView, session, store, stored, table } from "../app/session.svelte";
  import { display, isNumeric, paramLine } from "../app/display";
  import { lookup } from "../app/lookups.svelte";
  import { reads, watch } from "../app/cache.svelte";
  import { defaults, linkWrap } from "../app/params";
  import { keep, route, type ScreenState } from "../app/router.svelte";
  import { has as hasLabel, i18n, t, tn } from "../labels/i18n.svelte";

  // Renders any Screen of the meta: params, grid on its first permitted view, commands, detail drawer.
  // A child screen (in a drawer tab) keeps no URL state; its `link` values fill params or filter the view.
  let { screen, link, parent }: { screen: Screen; link?: Record<string, unknown>; parent?: Row } = $props();

  const nested = $derived(link !== undefined);
  const v = $derived(screenView(screen));
  const tbl = $derived(screen.table ? table(screen.table) : undefined);
  // Through its JSON: a parent re-render with the same values does not reset the grid.
  const linkJson = $derived(JSON.stringify(link ?? {}));
  const linked = $derived(linkWrap(v, JSON.parse(linkJson)));

  // The screen's wrap keeps the columns of the view chosen (SPEC §19): a screen lists several views.
  const has = (col: string) => v.columns.some((c) => c.name === col);
  // The grid groups by plain columns (a date by period is for tiles).
  const columnsOf = (g: Wrap["group"] = []) => g.filter((x): x is string => typeof x === "string" && has(x));
  const wrap = $derived({
    filter: (screen.wrap?.filter ?? []).filter((f) => !("col" in f) || has(f.col)),
    sort: (screen.wrap?.sort ?? []).filter((s) => has(s.col)),
    group: columnsOf(screen.wrap?.group),
    agg: (screen.wrap?.agg ?? []).filter((a) => a.fn === "count" || has(a.col)),
  });
  // The list form `sections` opens a list whose state and screen say nothing of the group grouped by its first date
  // column, groups open (SPEC §20 Looks).
  const sections = $derived(look.form.list === "sections");
  const firstDate = () => v.columns.find((c) => c.type === "date")?.name;
  const defaultGroup = () => (screen.wrap?.group ? wrap.group : sections && firstDate() ? [firstDate()!] : []);
  // Full state from a partial one (URL or saved view; ignored for a child screen) over the screen's defaults and wrap.
  const merge = (given: ScreenState) => {
    const s = link ? {} : given;
    return {
      params: { ...defaults(screen.defaults, session.me), ...s.params, ...linked.params },
      filter: s.wrap?.filter ?? wrap.filter,
      sort: s.wrap?.sort ?? wrap.sort,
      group: s.wrap?.group ? columnsOf(s.wrap.group) : defaultGroup(),
      widths: s.widths ?? {},
      columns: s.columns,
    };
  };
  const init = merge(route.state);

  let params = $state<Record<string, unknown>>(init.params);
  let filter = $state<Filter[]>(init.filter);
  let sort = $state<Sort[]>(init.sort);
  let group = $state<string[]>(init.group);
  let widths = $state<Record<string, number>>(init.widths);
  let chosen = $state<string[] | undefined>(init.columns);
  let selection = $state.raw(new Map<number, Row>());
  let flags = $state.raw(new Map<number, string[]>());
  let ready = $state(false);
  let detail = $state<{ id: number | null } | null>(null);
  // The detail form `inspector`: a column the user shows or hides (a preference of the workstation), showing the row
  // selected alone or the row being created; `drawer`: opened on a row, following a single selection.
  const inspector = $derived(look.form.detail === "inspector");
  let shownInspector = $state(stored("inspector") === "open");
  const inspecting = $derived(inspector && shownInspector);
  const showInspector = (on: boolean) => (store("inspector", on ? "open" : "closed"), (shownInspector = on));
  let dialog = $state<Command | null>(null);
  let drawerWidth = $state(420);

  const source = $derived(
    new Source({
      view: v.name,
      ...$state.snapshot({ params, sort, group }),
      filter: [...linked.filter, ...$state.snapshot(filter)],
      agg: wrap.agg,
      count: v.columns[0].name,
    }, sections),
  );
  const rows = $derived([...selection.values()].map((r) => source.byId(r.id) ?? r));
  const ids = $derived(rows.map((r) => r.id as number));
  const cmds = $derived(
    [...new Set([...(tbl ? ["create", "update", "delete"].map((k) => `${tbl.name}.${k}`) : []), ...screen.commands])]
      .map(command)
      .filter((c): c is Command => !!c),
  );
  // Where a command shows (SPEC §20 Looks): the creation of the screen's table is the primary action, in the bar, in the
  // screen's header (form `header`, the button shows N) or as a floating button over the list (form `fab`), with the
  // shortcut N outside the bar. The commands on the selection are in the bar, or in a bar of their own while rows are
  // selected: over the list (form `floating`, each with the first letter of its label that no command before it took as
  // shortcut, N being the primary action's) or in place of the screen's header (form `contextual`).
  const primary = $derived(
    !nested && look.form.primary !== "bar" ? cmds.find((c) => c.kind === "create" && c.table === tbl?.name) : undefined,
  );
  const onSelection = $derived(nested || look.form.actions === "bar" ? [] : cmds.filter((c) => c.ids && c !== primary));
  const floating = $derived.by(() => {
    if (look.form.actions !== "floating") return [];
    const used = new Set<string>(primary ? ["n"] : []);
    return onSelection.map((c) => {
      const key = [...label(c).toLowerCase()].find((ch) => /\p{L}/u.test(ch) && !used.has(ch));
      if (key) used.add(key);
      return { c, key };
    });
  });
  const contextual = $derived(look.form.actions === "contextual" && onSelection.length > 0 && selection.size > 0);
  // The selection's main command: the first of the screen's own commands on its table's rows. The contextual bar
  // shows the table's update and delete and the main command, filled; the others are in its "more" menu. The update
  // is left out while the detail shows the row selected: its form is open.
  const mainCmd = $derived(onSelection.find((c) => c.kind === "custom" && c.table === tbl?.name));
  const inBar = (c: Command) => c === mainCmd || ((c.kind === "update" || c.kind === "delete") && c.table === tbl?.name);
  const shownCmds = $derived(onSelection.filter((c) => inBar(c) && !(c.kind === "update" && detail?.id != null && ids.length === 1 && ids[0] === detail.id)));
  const moreItems = $derived<MenuItem[]>(
    onSelection.filter((c) => !inBar(c)).map((c) => ({ label: label(c), icon: c.kind, disabled: !evaluate(c, rows, parent).enabled, onselect: () => invoke(c) })),
  );
  // The conditions of the main command's rows, which the filter chips offer (filters: chips).
  const conditions = $derived(
    look.form.filters === "chips" && tbl && mainCmd?.when ? (tbl.actions[mainCmd.when] ?? []).flatMap((k) => v.columns.filter((c) => c.name === k)) : [],
  );
  const barCmds = $derived(cmds.filter((c) => c !== primary && !onSelection.includes(c)));
  const here = region();
  // `id` and the conditions of the view's root tables stay in the rows (commands read them) but are not displayed; nor
  // are the columns of a child screen's link, the parent's (SPEC §19).
  const hidden = $derived(new Set(["id", ...v.roots.flatMap((r) => table(r)?.conditions ?? []), ...Object.keys(screen.link ?? {})]));
  const columns = $derived(v.columns.filter((c) => !hidden.has(c.name)));
  // The columns the list shows (SPEC §20 Looks, `columns`): the user's choice, else the view's declared order, or the
  // reading order with the columns no one types in hidden (they stay one click away).
  const main = $derived(wrap.agg.find((a) => a.fn !== "count")?.col);
  const arranged = $derived(
    look.form.columns === "reading" ? reading(columns, tbl, main) : look.form.columns === "typed" ? typed(columns, tbl) : { columns, hidden: [], fill: [] },
  );
  const all = $derived([...arranged.columns, ...arranged.hidden]);
  const listed = $derived(chosen ? all.filter((c) => chosen!.includes(c.name)) : arranged.columns);
  const columnItems = $derived<MenuItem[]>(
    all.map((c) => ({
      label: colLabel(c.name, tbl?.name),
      checked: listed.includes(c),
      onselect: () => (chosen = all.filter((x) => (x === c) !== listed.includes(x)).map((x) => x.name)),
    })),
  );
  const shownParams =$derived(v.params.filter((p) => !(link && p.name in link)));
  const groupItems = $derived([
    { value: "", label: t("ui.no_grouping") },
    ...columns.filter((c) => !isNumeric(c) && c.type !== "bool").map((c) => ({ value: c.name, label: colLabel(c.name, tbl?.name) })),
  ]);
  // A duplicate starts the creation with the values of the row it copies (the ones a person types in).
  let copy = $state<Row>({});
  const initial = $derived({
    ...(tbl ? Object.fromEntries(tbl.columns.flatMap((c) => {
      const v = link?.[c.name] ?? params[c.name];
      return v === undefined ? [] : [[c.name, v]];
    })) : {}),
    ...copy,
  });
  function duplicate(r: Row) {
    copy = Object.fromEntries((tbl?.columns ?? []).filter((c) => c.name !== "id" && !c.guarded && r[c.name] !== undefined).map((c) => [c.name, r[c.name]]));
    detail = { id: null };
  }

  // The grid keeps showing the previous result until the new query has its first answer.
  let shown = $state.raw<Source>();
  $effect(() => {
    if (source.ready || !shown) shown = source;
  });

  // What the list shows, in a line: its rows, then (heading `toolbar`) what its params say, or the total of its first
  // summed column, in its unit (else after its label).
  const subtitle = $derived.by(() => {
    const tot = shown?.totals;
    if (!tot) return undefined;
    if (look.form.heading === "toolbar") return [tn("ui.rows", (tot.count as number) ?? 0), paramLine(shownParams, params)].filter(Boolean).join(" · ");
    const a = wrap.agg.find((x) => x.fn !== "count");
    const c = a && v.columns.find((x) => x.name === a.col);
    const value = a && c && display({ ...c, ref: undefined, enum: undefined }, tot[`${a.fn}_${a.col}`]);
    const sum = c && value ? (hasLabel(`ui.unit.${c.format}`) ? `${value} ${t(`ui.unit.${c.format}`)}` : `${colLabel(c.name, tbl?.name)} ${value}`) : "";
    return [tn("ui.rows", (tot.count as number) ?? 0), sum].filter(Boolean).join(" · ");
  });

  $effect(() => {
    void source;
    selection = new Map();
    flags = new Map();
  });

  $effect(() => {
    const s = source;
    s.refresh();
    return watch(v.roots, () => s.refresh());
  });

  $effect(() => {
    if (nested) return;
    session.status = { rows: (shown?.totals?.count as number) ?? 0, selected: selection.size };
    session.shown = $state.snapshot({ screen: screen.id, params, filter });
    keep($state.snapshot({ params, wrap: { filter, sort, group }, widths, columns: chosen }));
  });

  // The search field's filter adder acts on the list shown (filters: chips).
  $effect(() => {
    if (nested) return;
    filtering.current = { columns, label: (c) => colLabel(c.name, tbl?.name), get: () => filter, set: (f) => (filter = f) };
    return () => (filtering.current = null);
  });

  // The palette lists the commands of the screen shown (a child screen's commands stay in its tab).
  $effect(() => {
    if (nested) return;
    palette.commands = cmds.map((c) => ({
      name: c.name,
      label: t(`cmd.${c.name}`),
      icon: c.kind,
      reasons: evaluate(c, rows, parent).reasons,
      run: () => invoke(c),
    }));
    return () => (palette.commands = []);
  });

  $effect(() => {
    if (inspector) {
      const one = rows.length === 1 ? (rows[0].id as number) : null;
      if (untrack(() => detail?.id !== one)) detail = one == null ? null : { id: one };
    } else if (detail?.id != null && rows.length === 1 && rows[0].id !== detail.id) detail = { id: rows[0].id as number };
  });

  const current = (): ScreenState => $state.snapshot({ params, wrap: { filter, sort, group }, widths, columns: chosen });
  function apply(s: ScreenState) {
    ({ params, filter, sort, group, widths, columns: chosen } = merge(s));
  }

  function flag(r: { id: number; conditions: string[] }[]) {
    flags = new Map(r.map((x) => [x.id, x.conditions.map((k) => t(`cond.${k}`))]));
  }

  function invoke(c: Command) {
    flags = new Map();
    if (c.kind === "create" || c.kind === "update") {
      copy = {};
      detail = { id: c.kind === "create" ? null : ids[0] };
      if (inspector) showInspector(true);
    }
    else if (c.kind === "custom" && !c.rootless && !c.input.length) execute(c, { ids }, flag, here);
    else dialog = c;
  }

  // Shortcuts of the primary action and the floating commands: a plain letter typed outside a field and outside an
  // open dialog or menu; Escape empties the selection the floating bar acts on.
  function shortcut(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || target.closest("input, textarea, [contenteditable], [role=dialog], [role=menu], [role=listbox]")) return;
    if (e.key === "Escape" && onSelection.length && selection.size) return (selection = new Map());
    const k = e.key.toLowerCase();
    const c = k === "n" ? primary : selection.size ? floating.find((f) => f.key === k)?.c : undefined;
    if (!c || !evaluate(c, rows, parent).enabled) return;
    e.preventDefault();
    invoke(c);
  }

  function open(r: Row) {
    if (!tbl || r.id == null) return;
    detail = { id: r.id as number };
    if (inspector) showInspector(true);
  }

  // The row the detail shows, as the list has it: the path to it (the screen, then its first date), a line of when it
  // is (that date in full, its first time span), and its deletion.
  const opened = $derived(detail?.id != null ? (rows.find((r) => r.id === detail!.id) ?? shown?.byId(detail.id) ?? null) : null);
  const dateCol = $derived(v.columns.find((c) => c.type === "date"));
  const spanCol = $derived(v.columns.find((c) => c.format === "tod" && c.type === "int4range"));
  const longDate = $derived(new Intl.DateTimeFormat(`${i18n.lang}-CH`, { weekday: "long", day: "numeric", month: "long" }));
  const when = $derived.by(() => {
    const d = opened && dateCol && opened[dateCol.name];
    if (typeof d !== "string") return undefined;
    const day = longDate.format(new Date(`${d}T12:00`));
    const span = spanCol && opened![spanCol.name] != null ? display(spanCol, opened![spanCol.name]) : "";
    return [day[0].toUpperCase() + day.slice(1), span].filter(Boolean).join(" · ");
  });
  const crumb = $derived({
    icon: screenIcon(screen),
    label: screenLabel(screen),
    item: opened && dateCol && opened[dateCol.name] ? display(dateCol, opened[dateCol.name]) : undefined,
  });
  const remove = $derived(cmds.find((c) => c.kind === "delete" && c.table === tbl?.name));
  const create = $derived(cmds.find((c) => c.kind === "create" && c.table === tbl?.name));

  // The bar names the screen's table: its CRUD commands show the verb only (full name in the title).
  const crud = new Set(["create", "update", "delete"]);
  const ownCrud = (c: Command) => crud.has(c.kind) && c.table === tbl?.name;
  function label(c: Command) {
    return t(crud.has(c.kind) && c.table === tbl?.name ? `cmd.${c.kind}` : `cmd.${c.name}`);
  }
</script>

<svelte:window onkeydown={nested ? undefined : shortcut} />

<!-- The inspector's toggle and the create button of the primary form `header`. -->
{#snippet tools()}
  {#if inspector && tbl}
    <IconButton icon="details" label={t("ui.inspector")} aria-pressed={inspecting} onclick={() => showInspector(!inspecting)} />
  {/if}
{/snippet}
{#snippet createButton()}
  {#if primary && look.form.primary === "header"}
    {@const s = evaluate(primary, rows, parent)}
    <span class="create">
      <Tooltip text={s.enabled ? "" : s.reasons.join(" · ")}>
        <Button variant="primary" icon="create" disabled={!s.enabled} data-command={primary.name} title={t(`cmd.${primary.name}`)} onclick={() => invoke(primary!)}>
          {label(primary)}<kbd class="kbd">N</kbd>
        </Button>
      </Tooltip>
    </span>
  {/if}
{/snippet}

{#snippet commandButtons()}
  {#each barCmds as c, i (c.name)}
    {@const s = evaluate(c, rows, parent)}
    <!-- heading: toolbar: the table's commands and the others are two groups, set apart by a rule. -->
    {#if look.form.heading === "toolbar" && !nested && i > 0 && ownCrud(c) !== ownCrud(barCmds[i - 1])}<span class="sep" role="separator"></span>{/if}
    <Tooltip text={s.enabled ? "" : s.reasons.join(" · ")}>
      <Button variant="subtle" icon={c.kind} disabled={!s.enabled} data-command={c.name} title={s.enabled ? t(`cmd.${c.name}`) : undefined} onclick={() => invoke(c)}>
        {label(c)}
      </Button>
    </Tooltip>
  {/each}
{/snippet}

<section class="screen" class:nested data-screen={screen.id} data-ready={ready || undefined} data-fresh={(ready && !reads.pending) || undefined}>
  {#if nested}
    <div class="subbar">{@render commandButtons()}</div>
  {:else if contextual}
    <!-- actions: contextual: while rows are selected, their count and commands take the place of the header's title and
         commands; the search and the user menu stay. -->
    <div class="contextual">
      <CommandBar title={tn("ui.selected", selection.size)}>
        {#snippet lead()}<IconButton icon="close" label={t("ui.clear_selection")} onclick={() => (selection = new Map())} />{/snippet}
        {#each shownCmds as c (c.name)}
          {@const s = evaluate(c, rows, parent)}
          <Tooltip text={s.enabled ? "" : s.reasons.join(" · ")}>
            <Button variant={c === mainCmd ? "primary" : "subtle"} icon={c.kind} disabled={!s.enabled} data-command={c.name} title={s.enabled ? t(`cmd.${c.name}`) : undefined} onclick={() => invoke(c)}>
              {label(c)}
            </Button>
          </Tooltip>
        {/each}
        {#snippet end()}
          {#if moreItems.length}
            <Menu items={moreItems} align="end">
              {#snippet trigger(props)}<IconButton icon="more" label={t("ui.more")} {...props} />{/snippet}
            </Menu>
          {/if}
          <BarEnd />
        {/snippet}
      </CommandBar>
    </div>
  {:else if look.form.heading !== "tab"}
    <CommandBar title={screenLabel(screen)} {subtitle}>
      {@render commandButtons()}
      {#snippet end()}
        {@render tools()}
        <BarEnd>{@render createButton()}</BarEnd>
      {/snippet}
    </CommandBar>
  {/if}

  {#if !nested || shownParams.length || filter.length}
    <Params cols={shownParams} bind:params id={screen.id} {nested}>
      {#if !nested}
        <label class="param wide">
          <span>{t("ui.group_by")}</span>
          <Select id="group-{screen.id}" items={groupItems} bind:value={() => group[0] ?? "", (g) => (group = g ? [g] : [])} />
        </label>
      {/if}
      <!-- filters: chips: the filter chips follow the params; sentence: the pills are at the end. -->
      {#if look.form.filters === "chips"}
        <FilterPills {columns} shown={listed} {conditions} label={(c) => colLabel(c.name, tbl?.name)} bind:filter />
      {/if}
      <div class="spacer"></div>
      {#if look.form.filters === "sentence"}
        <FilterPills {columns} label={(c) => colLabel(c.name, tbl?.name)} bind:filter />
      {/if}
      {#if filter.length}
        <Button variant="subtle" icon="clear-filters" onclick={() => (filter = [])}>{t("ui.clear_filters")}</Button>
      {/if}
      {#if !nested && (chosen || arranged.hidden.length)}
        <Menu items={columnItems} align="end">
          {#snippet trigger(props)}<IconButton icon="columns" label={t("ui.columns")} {...props} />{/snippet}
        </Menu>
      {/if}
      {#if !nested}<SavedViews screen={screen.id} {current} {apply} />{/if}
      <!-- heading: tab: the screen's tab names it; no row holds a lone control: the screen's commands and tools end
           the chip row. -->
      {#if !nested && look.form.heading === "tab"}{@render commandButtons()}{@render tools()}{@render createButton()}{/if}
    </Params>
  {/if}

  <div class="feedback"><Callouts region={here} /></div>
  <div class="content">
    <div class="list">
      {#if floating.length && selection.size}
        <div class="floating" role="toolbar" aria-label={tn("ui.selected", selection.size)}>
          <span class="count">{tn("ui.selected", selection.size)}</span>
          {#each floating as { c, key } (c.name)}
            {@const s = evaluate(c, rows, parent)}
            <Tooltip text={s.enabled ? "" : s.reasons.join(" · ")}>
              <button type="button" class="fbtn" data-command={c.name} disabled={!s.enabled} onclick={() => invoke(c)}>
                <Icon name={c.kind} />{label(c)}{#if key}<kbd>{key.toUpperCase()}</kbd>{/if}
              </button>
            </Tooltip>
          {/each}
          <button type="button" class="fbtn" aria-label={t("ui.clear_selection")} title={t("ui.clear_selection")} onclick={() => (selection = new Map())}>
            <Icon name="close" />
          </button>
        </div>
      {/if}
      {#if primary && look.form.primary === "fab"}
        {@const s = evaluate(primary, rows, parent)}
        <div class="fab">
          <Tooltip text={s.enabled ? "" : s.reasons.join(" · ")}>
            <button type="button" class="fab-btn" disabled={!s.enabled} data-command={primary.name} title={`${t(`cmd.${primary.name}`)} (N)`} onclick={() => invoke(primary!)}>
              <Icon name="create" />{label(primary)}
            </button>
          </Tooltip>
        </div>
      {/if}
      <Grid
        source={shown ?? source}
        columns={listed}
        fill={arranged.fill}
        subject={tbl?.subject}
        fit={nested}
        label={(c) => colLabel(c.name, tbl?.name)}
        bind:widths
        bind:sort
        bind:filter
        bind:selection
        bind:ready
        {flags}
        onopen={open}
      />
    </div>
    {#if tbl && !nested && (inspector ? inspecting : detail)}
      <Drawer
        title={!detail ? t("ui.inspector") : detail.id == null ? t("ui.new_row", { table: t(`t.${tbl.name}`) }) : (lookup(tbl.name, detail.id) ?? "")}
        subtitle={when}
        {crumb}
        bind:width={drawerWidth}
        onclose={() => (inspector ? showInspector(false) : (detail = null))}
      >
        {#snippet actions()}
          {#if create && opened}
            {@const one = opened}
            <IconButton icon="duplicate" label={t("ui.duplicate")} disabled={!evaluate(create, [], parent).enabled} onclick={() => duplicate(one)} />
          {/if}
          {#if remove && opened}
            {@const one = opened}
            {@const s = evaluate(remove, [one], parent)}
            <IconButton icon="delete" label={t(`cmd.${remove.name}`)} disabled={!s.enabled} data-command={remove.name}
              onclick={() => ((selection = new Map([[one.id as number, one]])), invoke(remove))} />
          {/if}
        {/snippet}
        {#if detail}
          <Detail {screen} {tbl} id={detail.id} {initial} onsaved={(id) => (detail = { id })} />
        {:else}
          <p class="none">{selection.size ? tn("ui.selected", selection.size) : t("ui.no_selection")}</p>
        {/if}
      </Drawer>
    {/if}
  </div>
</section>

{#if detail && tbl && nested}
  <Dialog open title={t(`t.${tbl.name}`)} icon={detail.id == null ? "create" : "update"}>
    <Detail {screen} {tbl} id={detail.id} {initial} tabs={false} {parent} onsaved={() => (detail = null)} />
  </Dialog>
{/if}

{#if dialog?.kind === "run"}
  <RunDialog cmd={dialog} initial={params} onclose={() => (dialog = null)} />
{:else if dialog}
  <CommandDialog cmd={dialog} ids={dialog.ids ? ids : []} onclose={() => (dialog = null)} onRejected={flag} />
{/if}

<style>
  .screen {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  /* heading: title: the detail is a column of the screen, beside its header too. */
  :global([data-form-heading="title"]) .screen:not(.nested) {
    display: grid;
    grid-template: auto auto auto minmax(0, 1fr) / minmax(0, 1fr) auto;
  }
  :global([data-form-heading="title"]) .screen:not(.nested) > :global(*) {
    grid-column: 1;
  }
  :global([data-form-heading="title"]) .screen:not(.nested) .content {
    display: contents;
  }
  :global([data-form-heading="title"]) .screen:not(.nested) .list {
    grid-area: 4 / 1;
  }
  :global([data-form-heading="title"]) .screen:not(.nested) .content > :global(.drawer) {
    grid-area: 1 / 2 / -1;
  }
  .subbar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-1);
    padding: var(--s-2) var(--s-2);
    border-bottom: var(--bw) solid var(--border);
  }
  .content {
    display: flex;
    flex: 1;
    min-height: 0;
  }
  /* The list: the grid, and the floating bar centred over it. */
  .list {
    position: relative;
    display: flex;
    flex: 1;
    min-width: 0;
  }
  .none {
    margin: auto;
    color: var(--text-muted);
  }
  .feedback:has(:global(.callout)) {
    padding: var(--inset-content);
    padding-bottom: var(--s-4);
  }
  /* actions: floating: an inverse bar centred over the bottom of the list. */
  .floating {
    position: absolute;
    left: 50%;
    bottom: calc(var(--h-total) + var(--s-7));
    z-index: 3;
    display: flex;
    align-items: center;
    gap: var(--s-1);
    padding: var(--s-2) var(--s-2) var(--s-2) var(--s-5);
    transform: translateX(-50%);
    border-radius: var(--r-dialog);
    background: var(--inverse);
    box-shadow: var(--shadow-overlay);
    color: var(--text-inverse);
    white-space: nowrap;
  }
  .count {
    margin-right: var(--s-4);
    font-weight: var(--fw-semibold);
  }
  .fbtn {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    height: var(--h-control);
    padding: 0 var(--s-4);
    border: 0;
    border-radius: var(--r-button);
    background: transparent;
    color: inherit;
    font-weight: var(--fw-button);
    cursor: pointer;
  }
  .fbtn:hover {
    background: color-mix(in srgb, var(--text-inverse) 14%, transparent);
  }
  .fbtn:disabled {
    opacity: 0.4;
    cursor: default;
  }
  /* primary: header: the create button, sized as the primary action. */
  .create {
    display: flex;
  }
  .create :global(.btn) {
    height: var(--h-primary);
    border-radius: var(--r-primary);
  }
  /* primary: fab: an extended floating button at the bottom right of the list, above its total row (and the page
     footer in the list form pages). */
  .fab {
    position: absolute;
    right: var(--s-7);
    bottom: calc(var(--h-total) + var(--s-7));
    z-index: 3;
  }
  :global([data-form-list="pages"]) .fab {
    bottom: calc(var(--h-footer) + var(--s-7));
  }
  .fab-btn {
    display: flex;
    align-items: center;
    gap: var(--s-5);
    height: var(--h-primary);
    padding: 0 var(--s-7) 0 var(--s-6);
    border: 0;
    border-radius: var(--r-primary);
    background: var(--fab-fill);
    box-shadow: var(--shadow-fab);
    color: var(--fab-text);
    font-weight: var(--fw-button);
    letter-spacing: var(--tracking-button);
    cursor: pointer;
  }
  .fab-btn:hover {
    background: color-mix(in srgb, var(--fab-fill), var(--fab-text) 8%);
  }
  .fab-btn:disabled {
    background: var(--header);
    box-shadow: none;
    color: var(--text-disabled);
    cursor: default;
  }
  .fab-btn :global(svg) {
    width: var(--icon-nav);
    height: var(--icon-nav);
  }
  /* actions: contextual: the header becomes a bar on the tonal fill, the count as its title, the clear button first. */
  .contextual {
    flex: none;
    height: var(--h-commandbar);
    padding: var(--s-2) var(--s-6) 0;
    background: var(--chrome-bar);
  }
  .contextual :global(.commandbar) {
    height: var(--h-contextual);
    padding: 0 var(--s-4);
    border: 0;
    border-radius: calc(var(--h-contextual) / 2);
    background: var(--accent-subtle);
  }
  .contextual :global(.commandbar h1) {
    font-size: var(--fs-section);
    font-weight: var(--fw-semibold);
  }
  .contextual :global(.commandbar .commands) {
    justify-content: flex-end;
  }
  .contextual :global(.btn[data-variant="subtle"]) {
    color: var(--text);
    font-weight: var(--fw-button);
  }
  /* The most a shortcut fades and still reads at 4.5:1 on the bar. */
  .fbtn kbd {
    font: inherit;
    font-size: var(--fs-caption);
    opacity: 0.6;
  }
</style>
