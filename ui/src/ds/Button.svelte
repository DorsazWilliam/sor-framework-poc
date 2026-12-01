<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";
  import type { IconName } from "./icons/names";
  import Icon from "./Icon.svelte";

  let {
    variant = "default",
    icon,
    children,
    ...rest
  }: HTMLButtonAttributes & { variant?: "default" | "primary" | "subtle"; icon?: IconName; children?: Snippet } = $props();
</script>

<button type="button" class="btn" data-variant={variant} {...rest}>
  {#if icon}<Icon name={icon} />{/if}
  {#if children}<span class="label">{@render children()}</span>{/if}
</button>
