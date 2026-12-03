<script lang="ts">
  import { Checkbox, Switch } from "bits-ui";
  import Icon from "./Icon.svelte";
  import { look } from "./look.svelte";

  // A boolean field, in the look's `boolean` form: a check box, or a switch (which has no indeterminate state).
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

{#if look.form.boolean === "switch"}
  <Switch.Root class="switch" bind:checked {id} aria-label={label} {onCheckedChange}>
    <Switch.Thumb class="switch-thumb"><Icon name="checked" /></Switch.Thumb>
  </Switch.Root>
{:else}
  <Checkbox.Root class="checkbox" bind:checked {indeterminate} {id} aria-label={label} {onCheckedChange}>
    {#snippet children({ checked, indeterminate })}
      {#if indeterminate}<Icon name="indeterminate" />{:else if checked}<Icon name="box-checked" />{/if}
    {/snippet}
  </Checkbox.Root>
{/if}
