<script lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements";

  // The bar of an indeterminate Material 3 check box (md-checkbox): 10 × 2 px, centred in the 18 px box.
  let props: SvelteHTMLElements["svg"] = $props();
</script>

<svg viewBox="0 0 18 18" aria-hidden="true" {...props}><path d="M4 9h10" fill="none" stroke="currentColor" stroke-width="2" /></svg>
