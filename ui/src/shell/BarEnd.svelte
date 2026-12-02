<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../ds/Icon.svelte";
  import IconButton from "../ds/IconButton.svelte";
  import UserMenu from "./UserMenu.svelte";
  import FilterPills, { filtering } from "../grid/FilterPills.svelte";
  import { openPalette } from "./Palette.svelte";
  import { look } from "../ds/look.svelte";
  import { t } from "../labels/i18n.svelte";

  // The right end of a screen's top bar (SPEC §20 Shell): what the look's `search` form shows to open the palette
  // (nothing, a field, or an icon with its shortcut), the screen's own controls, the user menu (unless the nav has it).
  // The nav form `rail` has an app bar of its own (`place` "app"): the search and the user's settings are there, not on
  // a screen's bar. In the filters form `chips`, the search field ends with the button that adds a filter to the list
  // shown, its shortcut in its title.
  let { children, place = "screen" }: { children?: Snippet; place?: "screen" | "app" } = $props();

  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const shortcut = mac ? "⌘K" : "Ctrl K";
  const here = $derived((place === "app") === (look.form.nav === "rail"));
  const adder = $derived(look.form.filters === "chips" ? filtering.current : null);
</script>

{#if here && look.form.search === "field" && look.form.filters === "chips"}
  <div class="search-field">
    <button type="button" class="search-open" title="{t('ui.search')} ({shortcut})" onclick={openPalette}><Icon name="search" /><span>{t("ui.search")}</span></button>
    {#if adder}
      {@const f = adder}
      <FilterPills add columns={f.columns} label={f.label} bind:filter={() => f.get(), (v) => f.set(v)} />
    {/if}
  </div>
{:else if here && look.form.search === "field"}
  <button type="button" class="search-field" aria-label={t("ui.search")} onclick={openPalette}>
    <Icon name="search" /><span>{t("ui.search")}</span><kbd>{shortcut}</kbd>
  </button>
{:else if here && look.form.search === "icon"}
  <IconButton icon="search" label={t("ui.search")} onclick={openPalette} />
  <kbd class="kbd">{shortcut}</kbd>
{/if}
{#if place === "app"}<span class="grow"></span>{/if}
{@render children?.()}
<!-- nav: flat, source: the user is at the foot of the nav; rail: their settings are on the app bar. -->
{#if here && look.form.nav !== "flat" && look.form.nav !== "source"}<UserMenu as={place === "app" ? "gear" : "name"} />{/if}

<style>
  /* search: field: a field in the top bar; it opens the palette. */
  .search-field {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    width: var(--w-search);
    height: var(--h-search);
    padding: 0 var(--s-4);
    border: 0;
    border-radius: var(--r-search);
    background: var(--search-fill);
    color: var(--text-muted);
    cursor: text;
  }
  .search-field kbd {
    margin-left: auto;
    font: inherit;
    font-size: var(--fs-caption);
  }
  /* The field of the filters form `chips`: its text opens the palette, its end button adds a filter. */
  div.search-field {
    flex: 0 1 auto;
    min-width: 0;
    padding: 0 var(--s-2) 0 var(--s-6);
    font-size: var(--fs-search);
  }
  .search-open {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--s-5);
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    letter-spacing: var(--tracking-label);
    text-align: left;
    cursor: text;
  }
  .grow {
    flex: 1;
  }
</style>
