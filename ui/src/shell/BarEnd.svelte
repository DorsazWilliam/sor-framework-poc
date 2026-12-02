<script lang="ts">
  import type { Snippet } from "svelte";
  import IconButton from "../ds/IconButton.svelte";
  import UserMenu from "./UserMenu.svelte";
  import { openPalette } from "./Palette.svelte";
  import { look } from "../ds/look.svelte";
  import { t } from "../labels/i18n.svelte";

  // The right end of a screen's top bar (SPEC §20 Shell): what the look's `search` form shows to open the palette
  // (nothing, or an icon with its shortcut), the screen's own controls, the user menu.
  let { children }: { children?: Snippet } = $props();

  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
</script>

{#if look.form.search === "icon"}
  <IconButton icon="search" label={t("ui.search")} onclick={openPalette} />
  <kbd class="kbd">{mac ? "⌘K" : "Ctrl K"}</kbd>
{/if}
{@render children?.()}
<UserMenu />
