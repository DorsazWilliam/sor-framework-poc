<script lang="ts">
  import type { Lang } from "../api/contract";
  import Menu, { type MenuItem } from "../ds/Menu.svelte";
  import Button from "../ds/Button.svelte";
  import IconButton from "../ds/IconButton.svelte";
  import { changeLang, session, setLook, setTheme } from "../app/session.svelte";
  import { look } from "../ds/look.svelte";
  import { lookNames } from "../ds/looks";
  import { clear } from "../app/cache.svelte";
  import { initials } from "../ds/mark";
  import { i18n, t } from "../labels/i18n.svelte";

  // The menu opens from the user's name (top bar), from a settings button (foot of the nav, by the name), or from the
  // user's mark and name (foot of the nav).
  let { as = "name" }: { as?: "name" | "gear" | "person" } = $props();
  const who = $derived(`${session.me.name}${session.me.for ? ` → ${session.me.for.name}` : ""}`);

  const langs: Lang[] = ["fr", "de", "en"];

  const items = $derived<MenuItem[]>([
    { heading: t("ui.language") },
    ...langs.map((l) => ({ label: t(`ui.lang.${l}`), checked: i18n.lang === l, onselect: () => changeLang(l) })),
    "separator",
    { heading: t("ui.theme") },
    ...(["light", "dark"] as const).map((th) => ({
      label: t(`ui.theme.${th}`),
      checked: look.theme === th,
      onselect: () => setTheme(th),
    })),
    "separator",
    { heading: t("ui.look") },
    ...lookNames.map((l) => ({ label: t(`ui.look.${l}`), checked: look.name === l, onselect: () => setLook(l) })),
    "separator",
    { label: t("ui.logout"), icon: "sign-out", onselect: () => (clear(), (location.href = "/auth/logout")) },
  ]);
</script>

<Menu {items} align={as === "name" ? "end" : "start"}>
  {#snippet trigger(props)}
    {#if as === "gear"}
      <IconButton icon="settings" label={t("ui.settings")} data-testid="user-menu" {...props} />
    {:else if as === "person"}
      <button type="button" class="person" title={who} data-testid="user-menu" {...props}>
        <span class="avatar">{initials(session.me.name)}</span><span class="who">{who}</span>
      </button>
    {:else}
      <Button variant="subtle" icon="user" data-testid="user-menu" {...props}>{who}</Button>
    {/if}
  {/snippet}
</Menu>

<style>
  .person {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    width: 100%;
    padding: var(--s-2) var(--s-4);
    border: 0;
    border-radius: var(--r-nav);
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .person:hover {
    background: var(--hover);
  }
  .avatar {
    display: grid;
    flex: none;
    place-items: center;
    width: var(--h-avatar);
    height: var(--h-avatar);
    border-radius: 50%;
    background: var(--avatar);
    color: var(--text-on-fill);
    font-size: var(--fs-sup);
    font-weight: var(--fw-semibold);
  }
  .who {
    overflow: hidden;
    font-weight: var(--fw-person);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
