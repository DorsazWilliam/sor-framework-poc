<script lang="ts" module>
  import type { IconName } from "./icons/names";
  export type MenuItem =
    | { label: string; icon?: IconName; checked?: boolean; disabled?: boolean; onselect: () => void }
    | { heading: string }
    | "separator";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { DropdownMenu } from "bits-ui";
  import Icon from "./Icon.svelte";
  import { look } from "./look.svelte";
  import { t } from "../labels/i18n.svelte";

  // A menu, in the look's `menu` form: a list, or a list with a search field on top, focused on open. While a query is
  // typed the menu shows its matching items only; Arrow down goes to the first, Enter selects it. `fit`: at least as
  // wide as its trigger (a select).
  let {
    items,
    trigger,
    align = "end",
    fit = false,
  }: { items: MenuItem[]; trigger: Snippet<[Record<string, unknown>]>; align?: "start" | "end"; fit?: boolean } = $props();

  let query = $state("");
  let search = $state<HTMLInputElement>();
  const searchable = $derived(look.form.menu === "searchable");
  const words = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));
  const shown = $derived(
    words.length
      ? items.filter((it) => typeof it !== "string" && "label" in it && words.every((w) => it.label.toLowerCase().includes(w)))
      : items,
  );

  function keys(e: KeyboardEvent) {
    const first = search?.parentElement?.querySelector<HTMLElement>('[role="menuitem"]:not([data-disabled])');
    if (e.key === "ArrowDown") first?.focus();
    else if (e.key === "Enter") first?.click();
    else {
      // Typed text is the query, not the menu's typeahead; Escape and Tab still close the menu.
      if (e.key !== "Escape" && e.key !== "Tab") e.stopPropagation();
      return;
    }
    e.preventDefault();
  }
</script>

<DropdownMenu.Root onOpenChange={(o) => o && (query = "")}>
  <DropdownMenu.Trigger>
    <!-- A searchable menu's trigger takes no focus from the mouse: the search field has it once the menu is open. -->
    {#snippet child({ props })}{@render trigger(searchable ? { ...props, onmousedown: (e: MouseEvent) => e.preventDefault() } : props)}{/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content
      class={fit ? "popover menu fit" : "popover menu"}
      {align}
      sideOffset={4}
      collisionPadding={8}
      onOpenAutoFocus={(e) => {
        if (!searchable) return;
        e.preventDefault();
        search?.focus();
      }}
    >
      {#if searchable}
        <input class="input menu-search" bind:this={search} bind:value={query} placeholder={t("ui.search_hint")} aria-label={t("ui.search")} onkeydown={keys} />
      {/if}
      {#each shown as it, i (i)}
        {#if it === "separator"}
          <DropdownMenu.Separator class="menu-sep" />
        {:else if "heading" in it}
          <div class="menu-label">{it.heading}</div>
        {:else}
          <DropdownMenu.Item class="menu-item" disabled={it.disabled} onSelect={it.onselect}>
            {#if it.checked !== undefined}
              <span class="check">{#if it.checked}<Icon name="selected" />{/if}</span>
            {:else if it.icon}
              <Icon name={it.icon} />
            {/if}
            {it.label}
          </DropdownMenu.Item>
        {/if}
      {:else}
        <div class="empty">{t("ui.no_results")}</div>
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
