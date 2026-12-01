<script lang="ts">
  import { Popover } from "bits-ui";
  import type { Col, ColFilter, Filter } from "../api/contract";
  import GridFilter, { filterText } from "./GridFilter.svelte";
  import Icon from "../ds/Icon.svelte";
  import { t } from "../labels/i18n.svelte";

  // The grid's column filters as pills, in the filter form `sentence`: one pill per filter (its column and value; a
  // click edits it, × removes it), then "+ Filter": pick a column, then its editor.
  let {
    columns,
    label,
    filter = $bindable(),
  }: { columns: Col[]; label: (c: Col) => string; filter: Filter[] } = $props();

  let editing = $state<string | null>(null); // column whose editor is open; "" = choosing a column
  let picked = $state<Col | null>(null);

  const pills = $derived(
    filter.flatMap((f) => {
      const c = "col" in f ? columns.find((x) => x.name === f.col) : undefined;
      return c ? [{ c, f: f as ColFilter }] : [];
    }),
  );

  function set(c: Col, f: ColFilter | null) {
    filter = [...filter.filter((x) => !("col" in x) || x.col !== c.name), ...(f ? [f] : [])];
    editing = null;
    picked = null;
  }
</script>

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
<Popover.Root open={editing === ""} onOpenChange={(o) => ((editing = o ? "" : null), (picked = null))}>
  <Popover.Trigger class="pill"><Icon name="create" />{t("ui.filter")}</Popover.Trigger>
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
