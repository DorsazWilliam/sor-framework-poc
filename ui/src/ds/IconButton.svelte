<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";
  import type { IconName } from "./icons/names";
  import Icon from "./Icon.svelte";
  import Tooltip from "./Tooltip.svelte";

  let { icon, label, ...rest }: HTMLButtonAttributes & { icon: IconName; label: string } = $props();
</script>

<Tooltip text={label}>
  <button type="button" class="btn icon-btn" data-variant="subtle" aria-label={label} {...rest}><Icon name={icon} /></button>
</Tooltip>
