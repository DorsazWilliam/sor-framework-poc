<script lang="ts" module>
  // A screen's primary action (SPEC §20 Looks, form `primary`): one per screen, its shortcut N.
  export type PrimaryAction = { label: string; title?: string; disabled?: boolean; command?: string; run: () => void };
</script>

<script lang="ts">
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { look } from "./look.svelte";

  // The primary action drawn at one of the places a screen offers it: among the bar's commands (`bar`), at the end of
  // the screen's header, sized as the primary action, with its shortcut (`header`), or as an extended floating button
  // (`fab`), placed by its parent. A screen offers every place; only the look's form draws, so it shows once.
  let { place, action }: { place: "bar" | "header" | "fab"; action: PrimaryAction } = $props();

  const title = $derived(`${action.title ?? action.label} (N)`);
</script>

{#if look.form.primary === place}
  {#if place === "bar"}
    <Button variant="subtle" icon="create" {title} disabled={action.disabled} data-command={action.command} onclick={action.run}>{action.label}</Button>
  {:else if place === "header"}
    <span class="header">
      <Button variant="primary" icon="create" title={action.title ?? action.label} disabled={action.disabled} data-command={action.command} onclick={action.run}>
        {action.label}<kbd class="kbd">N</kbd>
      </Button>
    </span>
  {:else}
    <button type="button" class="fab" {title} disabled={action.disabled} data-command={action.command} onclick={action.run}>
      <Icon name="create" />{action.label}
    </button>
  {/if}
{/if}

<style>
  .header {
    display: flex;
  }
  .header :global(.btn) {
    height: var(--h-primary);
    border-radius: var(--r-primary);
  }
  .fab {
    display: inline-flex;
    align-items: center;
    gap: var(--s-5);
    height: var(--h-primary);
    padding: 0 var(--s-7) 0 var(--s-6);
    border: 0;
    border-radius: var(--r-primary);
    background: var(--fab-fill);
    box-shadow: var(--shadow-fab);
    color: var(--fab-text);
    font: inherit;
    font-weight: var(--fw-button);
    letter-spacing: var(--tracking-button);
    cursor: pointer;
  }
  .fab:hover {
    background: color-mix(in srgb, var(--fab-fill), var(--fab-text) 8%);
  }
  .fab:disabled {
    background: var(--header);
    box-shadow: none;
    color: var(--text-disabled);
    cursor: default;
  }
  .fab :global(svg) {
    width: var(--icon-nav);
    height: var(--icon-nav);
  }
</style>
