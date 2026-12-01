<script lang="ts">
  import { Checkbox } from "bits-ui";
  import Icon from "./Icon.svelte";

  let {
    checked = $bindable(false),
    indeterminate = false,
    id,
    label,
    onCheckedChange,
  }: {
    checked?: boolean;
    indeterminate?: boolean;
    id?: string;
    label?: string;
    onCheckedChange?: (v: boolean) => void;
  } = $props();
</script>

<Checkbox.Root class="checkbox" bind:checked {indeterminate} {id} aria-label={label} {onCheckedChange}>
  {#snippet children({ checked, indeterminate })}
    {#if indeterminate}<Icon name="indeterminate" />{:else if checked}<Icon name="checked" />{/if}
  {/snippet}
</Checkbox.Root>
