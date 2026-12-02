<script lang="ts">
  import { SvelteSet } from "svelte/reactivity";
  import type { Col, Screen, Tile as TileT } from "../api/contract";
  import CommandBar from "../ds/CommandBar.svelte";
  import BarEnd from "../shell/BarEnd.svelte";
  import Params from "./Params.svelte";
  import SavedViews from "./SavedViews.svelte";
  import Tile from "./Tile.svelte";
  import { reads } from "../app/cache.svelte";
  import { defaults } from "../app/params";
  import { keep, route, type ScreenState } from "../app/router.svelte";
  import { screenLabel, session, view } from "../app/session.svelte";
  import { display } from "../app/display";
  import { i18n } from "../labels/i18n.svelte";

  // A screen with tiles (SPEC §20 Dashboard): its params bar feeds every tile whose view has a param of the same
  // name; its state (params, tiles) is in the URL and is what a saved view keeps.
  let { screen }: { screen: Screen } = $props();

  const merge = (s: ScreenState) => ({ params: { ...defaults(screen.defaults, session.me), ...s.params }, tiles: s.tiles ?? screen.tiles });
  const init = merge(route.state);
  let params = $state<Record<string, unknown>>(init.params);
  let tiles = $state.raw<TileT[]>(init.tiles);
  const shown = new SvelteSet<TileT>();

  // Tiles whose view the principal may read (a saved dashboard may name others).
  const permitted = $derived(tiles.filter((x) => view(x.view)));
  const cols = $derived(
    [...new Map(permitted.flatMap((x) => view(x.view)!.params.filter((p) => !x.params?.[p.name]).map((p): [string, Col] => [p.name, p]))).values()],
  );
  const ready = $derived(permitted.every((x) => shown.has(x)));
  // What the tiles show, in a line: the params' values, dates in words, a date following a date read as a span.
  const longDate = $derived(new Intl.DateTimeFormat(`${i18n.lang}-CH`, { day: "numeric", month: "long", year: "numeric" }));
  const subtitle = $derived(
    cols
      .reduce<string[]>((acc, c, i) => {
        const v = params[c.name];
        const x = c.type === "date" && typeof v === "string" ? longDate.format(new Date(`${v}T12:00`)) : display(c, v);
        if (x && c.type === "date" && cols[i - 1]?.type === "date" && acc.length) acc[acc.length - 1] += ` – ${x}`;
        else if (x) acc.push(x);
        return acc;
      }, [])
      .join(" · "),
  );
  // Consecutive number tiles make one run, which shares a row; every other tile is a run of its own.
  const runs = $derived(
    permitted.reduce<[TileT, number][][]>((acc, x, i) => {
      const last = acc.at(-1);
      if (x.form === "number" && last?.[0][0].form === "number") last.push([x, i]);
      else acc.push([[x, i]]);
      return acc;
    }, []),
  );
  const key = ([x, i]: [TileT, number]) => `${i}:${x.title}`;

  const current = (): ScreenState => ({ params: $state.snapshot(params), tiles });
  function apply(s: ScreenState) {
    ({ params, tiles } = merge(s));
  }

  $effect(() => {
    session.status = { rows: 0, selected: 0 };
    session.shown = { screen: screen.id, params: $state.snapshot(params), filter: [] };
    keep({ params: $state.snapshot(params), ...(tiles === screen.tiles ? {} : { tiles }) });
  });
</script>

<section class="dashboard" data-screen={screen.id} data-ready={ready || undefined} data-fresh={(ready && !reads.pending) || undefined}>
  <CommandBar title={screenLabel(screen)} {subtitle}>
    {#snippet tools()}
      <Params {cols} bind:params id={screen.id}>
        <div class="spacer"></div>
        <SavedViews screen={screen.id} {current} {apply} />
      </Params>
    {/snippet}
    {#snippet end()}<BarEnd />{/snippet}
  </CommandBar>
  <div class="tiles">
    {#snippet one([tile]: [TileT, number])}<Tile {tile} {params} onshown={() => shown.add(tile)} />{/snippet}
    {#each runs as run (key(run[0]))}
      {#if run[0][0].form === "number"}
        <div class="row">{#each run as x (key(x))}{@render one(x)}{/each}</div>
      {:else}
        {@render one(run[0])}
      {/if}
    {/each}
  </div>
</section>

<style>
  .dashboard {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-content: start;
    gap: var(--s-5);
    flex: 1;
    padding: var(--panel-pad);
    overflow: auto;
    background: var(--bg-app);
  }
  /* Number tiles that follow each other share one row, in equal parts over the full width. */
  .row {
    grid-column: 1 / -1;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: inherit;
  }
  :global([data-form-tiles="sections"]) .row {
    gap: 0;
  }
  .tiles .row > :global(.tile) {
    grid-column: auto;
  }
  /* tiles: sections: no cards; numbers share a row edge to edge, separated by hairlines; charts are set apart by
     space. */
  :global([data-form-tiles="sections"]) .tiles {
    gap: 0 calc(2 * var(--s-7));
    position: relative;
    left: calc(-1 * var(--s-2));
    margin: var(--inset-content);
    /* the scroll box reaches a little past the edge, so a chart's axis labels set against it are not cut */
    padding: 0 0 0 var(--s-2);
    background: transparent;
  }
  @media (max-width: 1100px) {
    .tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
