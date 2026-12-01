<script lang="ts">
  import type { IconName } from "./icons/names";
  import { look } from "./look.svelte";

  // The icon of an app name in the current look's icon set.
  let { name }: { name: IconName } = $props();

  const I = $derived(look.icons[name]);
</script>

<I class="icon" />
