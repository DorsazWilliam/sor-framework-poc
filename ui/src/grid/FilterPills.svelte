<script lang="ts" module>
  import type { Col, ColFilter, Filter } from "../api/contract";

  // The list shown and its filter, for a filter adder outside the screen (filters: chips, in the search field).
  export const filtering = $state<{ current: { columns: Col[]; label: (c: Col) => string; get: () => Filter[]; set: (f: Filter[]) => void } | null }>({
    current: null,
  });
</script>

<script lang="ts">
  import { Popover } from "bits-ui";
  import GridFilter, { filterText } from "./GridFilter.svelte";
  import Icon from "../ds/Icon.svelte";
  import { look } from "../ds/look.svelte";
  import { t } from "../labels/i18n.svelte";

  // The grid's column filters as pills (filters `sentence`, `chips`): one pill per filter (its column and value; a
  // click edits it, × removes it), then "+ Filter": pick a column, then its editor. In `chips` the list's references
  // the list shows (`shown`) are filter chips of their own (the column, a click opens its editor; selected while it
  // filters, with its value),
  // and so are the conditions given (`conditions`: on, the list keeps the rows where the condition holds); the "+
  // Filter" is the search field's end button (`add`: that button alone).
  let {
    columns,
    label,
    filter = $bindable(),
    shown = [],
    conditions = [],
    add = false,
  }: { columns: Col[]; label: (c: Col) => string; filter: Filter[]; shown?: Col[]; conditions?: Col[]; add?: boolean } = $props();

  let editing = $state<string | null>(null); // column whose editor is open; "" = choosing a column
  let picked = $state<Col | null>(null);

  const chips = $derived(look.form.filters === "chips");
  const refs = $derived(chips && !add ? shown.filter((c) => c.ref && c.ref !== "file") : []);
  const own = (name: string) => filter.find((f): f is ColFilter => "col" in f && f.col === name);
  const pills = $derived(
    add ? [] : filter.flatMap((f) => {
      const c = "col" in f ? columns.find((x) => x.name === f.col) : undefined;
      return c && !refs.some((r) => r.name === c.name) && !conditions.some((r) => r.name === c.name) ? [{ c, f: f as ColFilter }] : [];
    }),
  );

  function set(c: Col, f: ColFilter | null) {
    filter = [...filter.filter((x) => !("col" in x) || x.col !== c.name), ...(f ? [f] : [])];
    editing = null;
    picked = null;
  }
</script>

{#each refs as c (c.name)}
  {@const f = own(c.name)}
  <span class="pill" class:on={f}>
    <Popover.Root open={editing === c.name} onOpenChange={(o) => (editing = o ? c.name : null)}>
      <Popover.Trigger class="pill-text">
        {#if f}<Icon name="selected" />{label(c)} : <b>{filterText(c, f)}</b>{:else}{label(c)}<Icon name="dropdown" />{/if}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content class="popover pill-editor" align="start" sideOffset={4}>
          <GridFilter col={c} filter={f} onchange={(x) => set(c, x)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
    {#if f}<button type="button" class="pill-x" aria-label={t("ui.close")} onclick={() => set(c, null)}><Icon name="close" /></button>{/if}
  </span>
{/each}
{#each add ? [] : conditions as c (c.name)}
  {@const on = !!own(c.name)}
  <button type="button" class="pill" class:on aria-pressed={on} onclick={() => set(c, on ? null : { col: c.name, op: "eq", value: true })}>
    {#if on}<Icon name="selected" />{/if}{label(c)}
  </button>
{/each}
{#each pills as { c, f } (c.name)}
  <span class="pill on">
    <Popover.Root open={editing === c.name} onOpenChange={(o) => (editing = o ? c.name : null)}>
      <Popover.Trigger class="pill-text">{label(c)} : <b>{filterText(c, f)}</b></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content class="popover pill-editor" align="start" sideOffset={4}>
          <GridFilter col={c} filter={f} onchange={(x) => set(c, x)} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
    <button type="button" class="pill-x" aria-label={t("ui.close")} onclick={() => set(c, null)}><Icon name="close" /></button>
  </span>
{/each}
{#if add || !chips}
<Popover.Root open={editing === ""} onOpenChange={(o) => ((editing = o ? "" : null), (picked = null))}>
  {#if add}
    <Popover.Trigger class="btn icon-btn" data-variant="subtle" aria-label={t("ui.filter")} title={t("ui.filter")}><Icon name="filter" /></Popover.Trigger>
  {:else}
    <Popover.Trigger class="pill"><Icon name="create" />{t("ui.filter")}</Popover.Trigger>
  {/if}
  <Popover.Portal>
    <Popover.Content class="popover pill-editor" align="end" sideOffset={4}>
      {#if picked}
        <div class="menu-label">{label(picked)}</div>
        <GridFilter col={picked} onchange={(x) => set(picked!, x)} />
      {:else}
        {#each columns as c (c.name)}
          <button type="button" class="menu-item" onclick={() => (picked = c)}>{label(c)}</button>
        {/each}
      {/if}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
{/if}

<style>
  .pill,
  :global(.pill) {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    height: var(--h-compact);
    padding: 0 var(--s-4);
    border: var(--bw) solid var(--border);
    border-radius: var(--r-badge);
    background: transparent;
    color: var(--text-muted);
    font-size: var(--fs-caption);
    white-space: nowrap;
    cursor: pointer;
  }
  .pill.on {
    padding-right: var(--s-2);
    border-color: transparent;
    background: var(--hover);
    color: var(--text);
  }
  /* filters: chips: a filter is a filter chip: the label size, selected (tonal) while it filters. */
  :global([data-form-filters="chips"]) :global(.pill) {
    color: var(--text-muted);
    font-size: var(--fs-body);
    font-weight: var(--fw-button);
  }
  :global([data-form-filters="chips"]) :global(.pill-text) {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
  }
  :global([data-form-filters="chips"]) .pill.on {
    background: var(--accent-subtle);
    color: var(--text);
  }
  :global(.pill) :global(svg),
  .pill-x :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  :global(.pill-text) {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  :global(.pill-text b) {
    font-weight: var(--fw-button);
  }
  .pill-x {
    display: grid;
    place-items: center;
    padding: var(--s-1);
    border: 0;
    border-radius: 50%;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  .pill-x:hover {
    background: var(--pressed);
  }
  :global(.pill-editor) {
    width: 260px;
  }
  :global(.pill-editor .menu-item) {
    width: 100%;
    border: 0;
    background: none;
    text-align: left;
  }
  :global(.pill-editor .menu-item:hover) {
    background: var(--hover);
  }
</style>
