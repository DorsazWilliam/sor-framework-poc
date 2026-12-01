<script lang="ts" module>
  import type { IconName } from "../ds/icons/names";

  // A command of the current screen, as the palette lists it: the screen publishes its commands while it is shown.
  export type PaletteCommand = { name: string; label: string; icon: IconName; reasons: string[]; run: () => void };
  export const palette = $state({ commands: [] as PaletteCommand[] });
</script>

<script lang="ts">
  import Dialog from "../ds/Dialog.svelte";
  import Input from "../ds/Input.svelte";
  import Icon from "../ds/Icon.svelte";
  import { screenIcon, screenLabel, session } from "../app/session.svelte";
  import { go } from "../app/router.svelte";
  import { t } from "../labels/i18n.svelte";

  // Ctrl+K / Cmd+K in every look (SPEC §20 Looks): the current screen's commands, then the permitted screens.
  // Arrows move, Enter runs, Escape closes. A disabled command shows the labels of its false conditions.
  type Entry = { key: string; label: string; icon: IconName; hint: string; run?: () => void };

  let open = $state(false);
  let query = $state("");
  let at = $state(0);
  let list = $state<HTMLElement>();

  const entries = $derived<Entry[]>([
    ...palette.commands.map((c) => ({
      key: `c:${c.name}`,
      label: c.label,
      icon: c.icon,
      hint: c.reasons.join(" · "),
      run: c.reasons.length ? undefined : c.run,
    })),
    ...session.meta.screens.map((s) => ({
      key: `s:${s.id}`,
      label: screenLabel(s),
      icon: screenIcon(s),
      hint: t(`g.${s.group}`),
      run: () => go(s.id),
    })),
  ]);
  const words = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));
  const shown = $derived(entries.filter((e) => words.every((w) => e.label.toLowerCase().includes(w))));

  $effect(() => list?.children[at]?.scrollIntoView({ block: "nearest" }));

  function shortcut(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
    e.preventDefault();
    query = "";
    at = 0;
    open = true;
  }

  function keys(e: KeyboardEvent) {
    const n = shown.length;
    if (e.key === "ArrowDown") at = n ? (at + 1) % n : 0;
    else if (e.key === "ArrowUp") at = n ? (at - 1 + n) % n : 0;
    else if (e.key === "Enter") run(shown[at]);
    else return;
    e.preventDefault();
  }

  function run(e?: Entry) {
    if (!e?.run) return;
    open = false;
    e.run();
  }
</script>

<svelte:window onkeydown={shortcut} />

<Dialog bind:open title={t("ui.palette")}>
  <Input
    bind:value={query}
    placeholder={t("ui.palette_hint")}
    aria-label={t("ui.palette_hint")}
    aria-controls="palette-list"
    aria-activedescendant={shown.length ? `palette-${at}` : undefined}
    oninput={() => (at = 0)}
    onkeydown={keys}
  />
  <div class="list" id="palette-list" role="listbox" bind:this={list}>
    {#each shown as e, i (e.key)}
      <div
        class="menu-item"
        id="palette-{i}"
        role="option"
        aria-selected={i === at}
        aria-disabled={!e.run}
        data-highlighted={i === at || undefined}
        data-disabled={e.run ? undefined : ""}
      >
        <Icon name={e.icon} />{e.label}<span class="caption">{e.hint}</span>
      </div>
    {:else}
      <div class="empty">{t("ui.no_results")}</div>
    {/each}
  </div>
</Dialog>

<style>
  .list {
    max-height: 360px;
    margin-top: var(--s-4);
    overflow: auto;
  }
  .caption {
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
