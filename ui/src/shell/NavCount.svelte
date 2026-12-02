<script lang="ts">
  import type { Screen } from "../api/contract";
  import { follow } from "../app/cache.svelte";
  import { defaults } from "../app/params";
  import { screenView, session } from "../app/session.svelte";
  import { fmtNumber } from "../ds/format";

  // The number of rows a list screen shows: over the period of the screen shown (the params of the same name), else
  // its defaults; with its own filter when it is the screen shown, else its wrap's. Read and kept fresh like a total.
  let { screen }: { screen: Screen } = $props();

  const v = $derived(screenView(screen));
  let n = $state<number | null>(null);

  $effect(() => {
    const here = session.shown.screen === screen.id;
    const filter = (here ? session.shown.filter : (screen.wrap?.filter ?? [])).filter((f) => !("col" in f) || v.columns.some((c) => c.name === f.col));
    const period = Object.fromEntries(v.params.filter((p) => p.name in session.shown.params).map((p) => [p.name, session.shown.params[p.name]]));
    const body = { params: { ...defaults(screen.defaults, session.me), ...period }, filter, agg: [{ col: v.columns[0].name, fn: "count" as const }] };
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
