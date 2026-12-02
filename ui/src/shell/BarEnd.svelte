<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "../ds/Icon.svelte";
  import IconButton from "../ds/IconButton.svelte";
  import UserMenu from "./UserMenu.svelte";
  import { openPalette } from "./Palette.svelte";
  import { look } from "../ds/look.svelte";
  import { t } from "../labels/i18n.svelte";

  // The right end of a screen's top bar (SPEC §20 Shell): what the look's `search` form shows to open the palette
  // (nothing, a field, or an icon with its shortcut), the screen's own controls, the user menu (unless the nav has it).
  let { children }: { children?: Snippet } = $props();

  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const shortcut = mac ? "⌘K" : "Ctrl K";
</script>

{#if look.form.search === "field"}
  <button type="button" class="search-field" aria-label={t("ui.search")} onclick={openPalette}>
    <Icon name="search" /><span>{t("ui.search")}</span><kbd>{shortcut}</kbd>
  </button>
{:else if look.form.search === "icon"}
  <IconButton icon="search" label={t("ui.search")} onclick={openPalette} />
  <kbd class="kbd">{shortcut}</kbd>
{/if}
{@render children?.()}
<!-- nav: flat, source: the user is at the foot of the nav. -->
{#if look.form.nav !== "flat" && look.form.nav !== "source"}<UserMenu />{/if}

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
</style>
