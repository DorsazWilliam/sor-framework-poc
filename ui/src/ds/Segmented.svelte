<script lang="ts">
  import type { Item } from "./types";

  // A segmented control: one choice among a few, each a segment of one track; the chosen one is a raised control.
  let { items, value, label, onchange }: { items: Item[]; value: string; label: string; onchange: (v: string) => void } = $props();
</script>

<div class="segmented" role="radiogroup" aria-label={label}>
  {#each items as it (it.value)}
    <button type="button" role="radio" aria-checked={it.value === value} onclick={() => onchange(it.value)}>{it.label}</button>
  {/each}
</div>
