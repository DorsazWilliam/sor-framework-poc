<script lang="ts">
  import { Select } from "bits-ui";
  import Icon from "./Icon.svelte";
  import Menu from "./Menu.svelte";
  import { look } from "./look.svelte";
  import type { Item } from "./types";

  // A choice among items, in the look's `menu` form: a list; the menu of the choices, the chosen one checked (`popup`);
  // or the searchable menu (a search field on top of the items, focused on open) under the same trigger.
  let {
    value = $bindable(""),
    items,
    placeholder = "",
    shown,
    id,
    onValueChange,
  }: { value?: string; items: Item[]; placeholder?: string; shown?: string; id?: string; onValueChange?: (v: string) => void } =
    $props();

  // `shown`: what the closed select says when it is more than the chosen item (several people shown over the chosen one).
  const label = $derived(shown || items.find((i) => i.value === value)?.label);

  function set(v: string) {
    value = v;
    onValueChange?.(v);
  }
</script>

{#snippet current()}
  <span class:muted={!label}>{label || placeholder}</span>
  <Icon name="dropdown" />
{/snippet}

{#if look.form.menu !== "list"}
  <Menu align="start" fit items={items.map((it) => ({ label: it.label, checked: it.value === value, onselect: () => set(it.value) }))}>
    {#snippet trigger(props)}
      <button {...props} type="button" class="input select" {id}>{@render current()}</button>
    {/snippet}
  </Menu>
{:else}
  <Select.Root type="single" bind:value {items} {onValueChange}>
    <Select.Trigger class="input select" {id}>{@render current()}</Select.Trigger>
    <Select.Portal>
      <Select.Content class="popover" sideOffset={4}>
        <Select.Viewport>
          {#each items as it (it.value)}
            <Select.Item class="option" value={it.value} label={it.label}>{it.label || " "}</Select.Item>
          {/each}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
{/if}
