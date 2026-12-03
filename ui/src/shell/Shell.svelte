<script lang="ts">
  import { SvelteMap } from "svelte/reactivity";
  import Icon from "../ds/Icon.svelte";
  import Toaster from "../ds/Toaster.svelte";
  import Palette from "./Palette.svelte";
  import NavCount from "./NavCount.svelte";
  import UserMenu from "./UserMenu.svelte";
  import BarEnd from "./BarEnd.svelte";
  import { screenComponent } from "../screen/components";
  import { groupIcon, screenIcon, screenLabel, session, store, stored } from "../app/session.svelte";
  import { live } from "../app/live.svelte";
  import { go, route } from "../app/router.svelte";
  import { setSheetHost } from "../ds/feedback.svelte";
  import { look } from "../ds/look.svelte";
  import { hue, initials } from "../ds/mark";
  import { t, tn } from "../labels/i18n.svelte";

  let collapsed = $state(false);
  // The content area is the window a sheet hangs from (feedback: alert).
  let content = $state<HTMLElement>();
  setSheetHost(() => content);

  const allowed = session.meta.screens;
  const groups = session.meta.groups
    .map((g) => ({ g, screens: allowed.filter((s) => s.group === g) }))
    .filter((x) => x.screens.length);
  const screen = $derived(allowed.find((s) => s.id === route.screen));

  // Closed groups are remembered; by default long groups start closed. The current screen's group stays open.
  let closed = $state<string[]>(JSON.parse(stored("nav.closed") ?? "null") ?? groups.filter((x) => x.screens.length > 6).map((x) => x.g));
  const isOpen = (g: string) => !closed.includes(g) || screen?.group === g;
  function toggle(g: string) {
    if (collapsed) collapsed = false;
    else closed = isOpen(g) ? [...closed, g] : closed.filter((x) => x !== g);
    store("nav.closed", JSON.stringify(closed));
  }

  $effect(() => {
    if (!screen && allowed.length) go(allowed[0].id);
  });

  // The nav form `rail`: the groups as destinations of a rail (icon, label, indicator); the screens of the current
  // group as tabs above the content. A destination opens the screen last shown in its group, else its first.
  const rail = $derived(look.form.nav === "rail");
  const last = new SvelteMap<string, string>();
  $effect(() => {
    if (screen) last.set(screen.group, screen.id);
  });
  const tabs = $derived(groups.find((x) => x.g === screen?.group)?.screens ?? []);

  // The nav form `flat`: the app's name on top; groups as plain labels (the first one under the app's name has none),
  // a closed group as one item that opens it; a list screen with defaults shows its count; the user at the foot,
  // with the live state on their mark. There is no status bar: a screen says its rows, its bar its selection.
  const flat = $derived(look.form.nav === "flat");
  // The nav form `source`: a desktop source list. The app's mark and name on top, by the button that folds the list
  // to its icons; every group under its label, a closed group as its label and a chevron; the user at the foot, who
  // opens the user menu. The status bar stays.
  const source = $derived(look.form.nav === "source");
  // The nav form `rail` has a top app bar above the rail and the content: the rail's menu button, the app's mark and
  // name, the search field, the user's settings and their mark, whose dot is the live state. There is no status bar: a
  // list's footer says its rows, the contextual bar its selection. The menu button opens every screen of every group
  // in a navigation drawer over the content, closed by a choice, Escape or a click beside it.
  let drawer = $state(false);
  const counted = (s: (typeof allowed)[number]) => !!s.table && !s.component && !s.tiles.length && Object.keys(s.defaults).length > 0;
</script>

<div class="shell" class:collapsed={collapsed && !flat && !rail} class:flat class:appbar={rail}>
  {#if rail}
    <header class="bar">
      <span class="menu"><button type="button" class="fold" aria-label={t("ui.navigation")} aria-expanded={drawer} onclick={() => (drawer = !drawer)}><Icon name="nav-toggle" /></button></span>
      <span class="prod"><span class="app"><Icon name="app" /></span><span class="appname">{t("ui.app_name")}</span></span>
      <BarEnd place="app" />
      <span class="me" data-state={live.state} title="{session.me.name} · {t(`ui.live.${live.state}`)}">{initials(session.me.name)}</span>
    </header>
    {#if drawer}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Escape closes it) -->
      <div class="scrim" onclick={() => (drawer = false)}></div>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbling from a link closes it) -->
      <nav class="navdrawer" aria-label={t("ui.navigation")} onkeydown={(e) => e.key === "Escape" && (drawer = false)}>
        {#each groups as { g, screens } (g)}
          <div class="glabel">{t(`g.${g}`)}</div>
          {#each screens as s (s.id)}
            <a class="item" href="#/{s.id}" aria-current={s.id === route.screen ? "page" : undefined} onclick={() => (drawer = false)}><Icon name={screenIcon(s)} /><span>{screenLabel(s)}</span></a>
          {/each}
        {/each}
      </nav>
    {/if}
  {/if}
  <nav class="rail" aria-label={t("ui.navigation")}>
    {#if source}
      <div class="brand top">
        <span class="app"><Icon name="app" /></span><span class="appname">{t("ui.app_name")}</span>
        <button class="fold" aria-label={t("ui.toggle_nav")} aria-expanded={!collapsed} onclick={() => (collapsed = !collapsed)}><Icon name="nav-toggle" /></button>
      </div>
      {#each groups as { g, screens } (g)}
        <button class="slabel" aria-expanded={isOpen(g)} onclick={() => toggle(g)}>
          <span>{t(`g.${g}`)}</span>{#if !isOpen(g)}<Icon name="nav-closed" />{/if}
        </button>
        {#if isOpen(g)}
          {#each screens as s (s.id)}
            <a class="item" href="#/{s.id}" title={collapsed ? screenLabel(s) : undefined} aria-current={s.id === route.screen ? "page" : undefined}><Icon name={screenIcon(s)} /><span>{screenLabel(s)}</span></a>
          {/each}
        {/if}
      {/each}
      <div class="foot person"><UserMenu as="person" /></div>
    {:else if flat}
      <div class="brand"><span class="app"><Icon name="app" /></span>{t("ui.app_name")}</div>
      {#each groups as { g, screens }, gi (g)}
        {#if isOpen(g)}
          <div class="fgroup">
            {#if gi > 0}<button class="glabel" onclick={() => toggle(g)}>{t(`g.${g}`)}</button>{/if}
            {#each screens as s (s.id)}
              <a class="item" href="#/{s.id}" style:--hue={hue(s.id)} aria-current={s.id === route.screen ? "page" : undefined}>
                <Icon name={screenIcon(s)} /><span>{screenLabel(s)}</span>{#if counted(s)}<NavCount screen={s} />{/if}
              </a>
            {/each}
          </div>
        {:else}
          <button class="item closed" aria-expanded="false" onclick={() => toggle(g)}><Icon name={screenIcon(screens[0])} /><span>{t(`g.${g}`)}</span></button>
        {/if}
      {/each}
      <div class="foot">
        <span class="me" data-state={live.state} title={t(`ui.live.${live.state}`)}>{initials(session.me.name)}</span>
        <span class="name">{session.me.name}{session.me.for ? ` → ${session.me.for.name}` : ""}</span>
        <UserMenu as="gear" />
      </div>
    {:else if rail}
      {#each groups as { g, screens } (g)}
        <a class="dest" href="#/{last.get(g) ?? screens[0].id}" title={t(`g.${g}`)} aria-current={screen?.group === g ? "page" : undefined}>
          <span class="indicator"><Icon name={groupIcon(g, screens[0])} /></span><span class="label">{t(`g.${g}`)}</span>
        </a>
      {/each}
    {:else}
    <button class="toggle" aria-label={t("ui.toggle_nav")} aria-expanded={!collapsed} onclick={() => (collapsed = !collapsed)}>
      <Icon name="nav-toggle" />
    </button>
    {#each groups as { g, screens } (g)}
      <div class="group">
        <button class="ghead" title={t(`g.${g}`)} aria-expanded={!collapsed && isOpen(g)} onclick={() => toggle(g)}>
          <Icon name={screenIcon(screens[0])} /><span>{t(`g.${g}`)}</span>
          {#if !collapsed}<span class="chev"><Icon name={isOpen(g) ? "nav-open" : "nav-closed"} /></span>{/if}
        </button>
        {#if !collapsed && isOpen(g)}
          {#each screens as s (s.id)}
            <a class="item" href="#/{s.id}" aria-current={s.id === route.screen ? "page" : undefined}><Icon name={screenIcon(s)} /><span>{screenLabel(s)}</span></a>
          {/each}
        {/if}
      </div>
    {/each}
    {/if}
  </nav>

  <main bind:this={content}>
    {#if rail}
      <nav class="tabs" aria-label={screen ? t(`g.${screen.group}`) : undefined}>
        {#each tabs as s (s.id)}
          <a class="tab" href="#/{s.id}" data-state={s.id === route.screen ? "active" : undefined} aria-current={s.id === route.screen ? "page" : undefined}>{screenLabel(s)}</a>
        {/each}
      </nav>
    {/if}
    {#if screen}
      {#key `${screen.id}:${route.visit}`}
        {@const C = screenComponent(screen)}
        <C {screen} />
      {/key}
    {/if}
  </main>

  {#if !flat && !rail}
    <footer class="status">
      {#if session.status.note}{@render session.status.note()}{:else}<span>{tn("ui.rows", session.status.rows)}</span>{/if}
      {#if session.status.selected}<span>{tn("ui.selected", session.status.selected)}</span>{/if}
      <span class="live" data-state={live.state}><Icon name="live" />{t(`ui.live.${live.state}`)}</span>
    </footer>
  {/if}
</div>
<Toaster />
<Palette />

<style>
  .shell {
    display: grid;
    grid-template: "rail main" minmax(0, 1fr) "rail status" var(--h-status) / var(--w-nav) minmax(0, 1fr);
    height: 100%;
  }
  .shell.collapsed {
    grid-template-columns: var(--w-nav-collapsed) minmax(0, 1fr);
  }
  .shell.flat {
    grid-template-rows: minmax(0, 1fr) 0;
  }
  .rail {
    grid-area: rail;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    padding: var(--nav-inset);
    overflow-x: hidden;
    overflow-y: auto;
    border-right: var(--bw) solid var(--border);
    background: var(--chrome-nav);
  }
  .rail :global(svg) {
    width: var(--icon-nav);
    height: var(--icon-nav);
  }
  .toggle,
  .ghead,
  .item {
    display: flex;
    align-items: center;
    gap: var(--s-5);
    height: var(--h-nav);
    padding: 0 var(--s-4) 0 var(--s-3);
    border: 0;
    border-radius: var(--r-nav);
    background: transparent;
    color: var(--text);
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
  }
  .toggle {
    width: calc(var(--h-nav) + var(--s-2));
    padding: 0 var(--s-3);
  }
  .group + .group {
    margin-top: var(--s-3);
  }
  .ghead {
    width: 100%;
    color: var(--text-muted);
    font-size: var(--fs-nav-group);
    font-weight: var(--fw-semibold);
  }
  .ghead .chev {
    display: flex;
    margin-left: auto;
  }
  .ghead .chev :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .collapsed .ghead span {
    display: none;
  }
  .item {
    position: relative;
    gap: var(--s-4);
    padding-left: var(--pad-nav-item);
  }
  .item :global(svg) {
    width: var(--icon);
    height: var(--icon);
    color: var(--nav-icon);
  }
  .toggle:hover,
  .item:hover,
  .ghead:hover {
    background: var(--hover);
  }
  .item[aria-current="page"] {
    background: var(--nav-current);
    font-weight: var(--fw-nav-current);
  }
  .item[aria-current="page"] :global(svg) {
    color: var(--mark);
  }
  .item[aria-current="page"]::before {
    content: "";
    position: absolute;
    left: 0;
    top: var(--s-4);
    bottom: var(--s-4);
    width: var(--w-nav-mark);
    border-radius: var(--r-bar);
    background: var(--mark);
  }
  main {
    --sheet-top: var(--h-commandbar);
    position: relative;
    grid-area: main;
    display: flex;
    min-width: 0;
    min-height: 0;
  }
  /* nav: rail: destinations stacked under each other, centred in the rail; the indicator a pill behind the icon. The
     content is a card beside the rail, its first row the tabs of the group's screens. */
  :global([data-form-nav="rail"]) .rail {
    align-items: center;
    gap: var(--s-5);
    border-right: 0;
  }
  .dest {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--s-2);
    width: 100%;
    color: var(--text-muted);
    font-size: var(--fs-nav-group);
    font-weight: var(--fw-semibold);
    letter-spacing: var(--tracking-label);
    text-align: center;
    text-decoration: none;
  }
  .indicator {
    display: grid;
    place-items: center;
    width: 56px;
    height: 32px;
    border-radius: var(--r-nav);
  }
  .dest:hover .indicator {
    background: var(--hover);
  }
  .dest[aria-current="page"] {
    color: var(--text);
    font-weight: var(--fw-nav-current);
  }
  /* A label stays on one line; one longer than the rail is cut (the destination's title gives it whole). */
  .dest .label {
    max-width: 100%;
    padding: 0 var(--s-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dest[aria-current="page"] .indicator {
    background: var(--nav-current);
  }
  /* The card stands apart from the rail by a gutter, as from the window's edges. */
  :global([data-form-nav="rail"]) main {
    flex-direction: column;
    margin: 0 var(--s-6) var(--s-6) var(--s-4);
    border-radius: var(--r-sheet);
    background: var(--surface);
    overflow: hidden;
  }
  /* nav: rail: the top app bar over the rail and the content; the menu button above the rail's destinations, the
     app's mark and name, the search field, the settings and the user's mark at the end. */
  .shell.appbar {
    grid-template: "bar bar" var(--h-appbar) "rail main" minmax(0, 1fr) / var(--w-nav) minmax(0, 1fr);
  }
  .bar {
    grid-area: bar;
    display: flex;
    align-items: center;
    gap: var(--s-5);
    padding: 0 var(--s-6) 0 0;
    background: var(--chrome-nav);
  }
  .bar .menu {
    display: grid;
    flex: none;
    place-items: center;
    width: calc(var(--w-nav) - var(--s-2));
  }
  .bar .fold {
    width: var(--h-search);
    height: var(--h-search);
  }
  .bar :global(svg) {
    width: var(--icon-nav);
    height: var(--icon-nav);
  }
  .prod {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--s-4);
    width: 248px;
    font-size: var(--fs-app);
    line-height: var(--lh-figure);
    white-space: nowrap;
  }
  .prod .app {
    flex: none;
  }
  .prod .app :global(svg) {
    width: var(--icon-app-mark);
    height: var(--icon-app-mark);
  }
  /* The navigation drawer: every group's screens, over the content, from the start of the window. */
  .navdrawer {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: var(--z-overlay);
    display: flex;
    flex-direction: column;
    width: 360px;
    padding: var(--s-5);
    overflow-y: auto;
    border-radius: 0 var(--r-sheet) var(--r-sheet) 0;
    background: var(--bg-overlay);
    box-shadow: var(--shadow-overlay);
  }
  .navdrawer .glabel {
    padding: var(--s-6) var(--s-6) var(--s-4);
    cursor: default;
  }
  .navdrawer .item {
    flex: none;
    padding: 0 var(--s-7) 0 var(--s-6);
    border-radius: calc(var(--h-nav) / 2);
  }
  /* detail: sheet: the content makes room for the sheet beside it. */
  :global([data-form-detail="sheet"]) .shell:has(:global(.drawer.side)) main {
    margin-right: calc(var(--w-drawer) + 2 * var(--s-6));
  }
  main > .tabs {
    flex: none;
    overflow-x: auto;
    scrollbar-width: none;
  }
  main > .tabs .tab {
    display: flex;
    align-items: center;
    flex: none;
    color: var(--text-muted);
    font-weight: var(--fw-button);
    text-decoration: none;
    white-space: nowrap;
  }
  main > .tabs .tab[data-state="active"] {
    color: var(--tab-active);
  }
  /* nav: source: the list's rows reach its edges but for its inset; the mark, name and fold button on the top bar's
     line; a group's label quiet, a closed one with its chevron; the user under a rule at the foot. */
  :global([data-form-nav="source"]) .rail {
    gap: 0;
  }
  .brand.top {
    flex: none;
    height: var(--h-commandbar);
    padding: 0 0 0 var(--s-4);
    font-size: var(--fs-section);
  }
  .appname {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .fold {
    display: grid;
    place-items: center;
    width: var(--h-control);
    height: var(--h-control);
    border: 0;
    border-radius: var(--r-button);
    background: none;
    color: var(--text-muted);
    cursor: pointer;
  }
  .fold:hover {
    background: var(--hover);
  }
  .slabel {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--s-5) var(--s-4) var(--s-2);
    border: 0;
    background: none;
    color: var(--text-disabled);
    font-size: var(--fs-nav-group);
    font-weight: var(--fw-semibold);
    text-align: left;
    cursor: pointer;
  }
  .slabel :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  :global([data-form-nav="source"]) .item {
    flex: none;
    padding: 0 var(--s-4);
  }
  .foot.person {
    margin: auto calc(-1 * var(--s-0)) 0;
    padding: var(--s-5) 0 var(--s-5);
    border-top: var(--bw) solid var(--border);
  }
  .collapsed .appname,
  .collapsed .app,
  .collapsed .slabel,
  .collapsed .item span,
  .collapsed .foot.person :global(.who) {
    display: none;
  }
  .collapsed .brand.top {
    padding: 0;
  }
  /* nav: flat */
  .brand {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    padding: 0 var(--s-4) var(--s-6);
    font-size: var(--fs-section);
    font-weight: var(--fw-semibold);
    white-space: nowrap;
  }
  .app {
    display: grid;
    place-items: center;
    width: var(--w-app-mark);
    height: var(--w-app-mark);
    border-radius: var(--r-app-mark);
    background: var(--app-mark-fill);
    color: var(--app-mark-text);
  }
  .app :global(svg) {
    width: var(--icon-cell);
    height: var(--icon-cell);
  }
  .fgroup {
    display: flex;
    flex-direction: column;
  }
  .glabel {
    padding: var(--s-5) var(--s-4) var(--s-2);
    border: 0;
    background: none;
    color: var(--text-muted);
    font-size: var(--fs-caption);
    font-weight: var(--fw-button);
    text-align: left;
    cursor: pointer;
  }
  .flat .item {
    gap: var(--s-5);
    padding: 0 var(--s-4);
    font: inherit;
  }
  .flat .item :global(svg) {
    color: var(--hue);
  }
  .flat .item[aria-current="page"] :global(svg) {
    color: var(--hue);
  }
  .item.closed {
    margin-top: var(--s-5);
    text-align: left;
  }
  .item.closed :global(svg) {
    color: var(--text-muted);
  }
  .foot {
    display: flex;
    align-items: center;
    gap: var(--s-5);
    margin-top: auto;
    padding: var(--s-6) 0 0 var(--s-4);
    font-weight: var(--fw-button);
  }
  .name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* The user's mark; its dot is the live state. */
  .me {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: var(--w-me);
    height: var(--w-me);
    border-radius: 50%;
    background: var(--me-fill);
    color: var(--me-text);
    font-size: var(--fs-me);
    font-weight: var(--fw-me);
  }
  .me::after {
    content: "";
    position: absolute;
    right: calc(-1 * var(--s-0));
    bottom: calc(-1 * var(--s-0));
    width: var(--dot-status);
    height: var(--dot-status);
    border: var(--bw) solid var(--chrome-nav);
    border-radius: 50%;
    background: var(--warning);
  }
  .me[data-state="live"]::after {
    background: var(--positive);
  }
  .me[data-state="offline"]::after {
    background: var(--negative);
  }
  .status {
    grid-area: status;
    display: flex;
    align-items: center;
    gap: var(--s-7);
    padding: 0 var(--s-6);
    border-top: var(--bw) solid var(--border);
    background: var(--chrome-status);
    font-size: var(--fs-caption);
    color: var(--text-muted);
    font-variant-numeric: tabular-nums;
  }
  .live {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    margin-left: auto;
  }
  .live :global(svg) {
    width: var(--dot-status);
    height: var(--dot-status);
    fill: currentColor;
    color: var(--warning);
  }
  .live[data-state="live"] :global(svg) {
    color: var(--positive);
  }
  .live[data-state="offline"] :global(svg) {
    color: var(--negative);
  }
</style>
