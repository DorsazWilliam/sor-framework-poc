<script lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements";

  // The check of a Material 3 check box (md-checkbox): two legs 2 px thick, drawn over the whole 18 px box.
  let props: SvelteHTMLElements["svg"] = $props();
</script>

<svg viewBox="0 0 18 18" aria-hidden="true" {...props}><path d="M3.5 9 7 12.5 14.5 5" fill="none" stroke="currentColor" stroke-width="2" /></svg>
