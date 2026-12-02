<script lang="ts">
  import type { Screen } from "../api/contract";
  import { follow } from "../app/cache.svelte";
  import { defaults } from "../app/params";
  import { screenView, session } from "../app/session.svelte";
  import { fmtNumber } from "../ds/format";

  // The number of rows a list screen shows in its default state (its defaults and its wrap's filter), read and kept
  // fresh like the list's own total.
  let { screen }: { screen: Screen } = $props();

  const v = $derived(screenView(screen));
  let n = $state<number | null>(null);

  $effect(() => {
    const filter = (screen.wrap?.filter ?? []).filter((f) => !("col" in f) || v.columns.some((c) => c.name === f.col));
    const body = { params: defaults(screen.defaults, session.me), filter, agg: [{ col: v.columns[0].name, fn: "count" as const }] };
    return follow([[v.name, body]], ([rows]) => (n = (rows[0]?.count as number) ?? 0), () => (n = null));
  });
</script>

{#if n != null}<span class="count">{fmtNumber(n)}</span>{/if}

<style>
  .count {
    margin-left: auto;
    font-size: var(--fs-caption);
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }
</style>
