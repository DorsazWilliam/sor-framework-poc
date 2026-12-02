<script lang="ts">
  import type { Snippet } from "svelte";
  import type { IconName } from "./icons/names";
  import Icon from "./Icon.svelte";
  import { look } from "./look.svelte";

  // A labelled field. In the labels form `properties` its label leads with the icon of its kind, and a free text
  // (`free`) is a note: its label above, the field across the panel, framed.
  let {
    label,
    id,
    error,
    icon,
    free = false,
    children,
  }: { label: string; id: string; error?: string; icon?: IconName; free?: boolean; children: Snippet } = $props();

  const properties = $derived(look.form.labels === "properties");
</script>

<div class="field" class:free={properties && free}>
  <label for={id} title={label}>{#if properties && icon && !free}<Icon name={icon} />{/if}<span>{label}</span></label>
  <div>{@render children()}</div>
  {#if error}<div class="field-error">{error}</div>{/if}
</div>
