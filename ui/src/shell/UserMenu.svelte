<script lang="ts">
  import type { Lang } from "../api/contract";
  import Menu, { type MenuItem } from "../ds/Menu.svelte";
  import Button from "../ds/Button.svelte";
  import { changeLang, session, setLook, setTheme } from "../app/session.svelte";
  import { look } from "../ds/look.svelte";
  import { lookNames } from "../ds/looks";
  import { clear } from "../app/cache.svelte";
  import { i18n, t } from "../labels/i18n.svelte";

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

<Menu {items}>
  {#snippet trigger(props)}
    <Button variant="subtle" icon="user" data-testid="user-menu" {...props}>
      {session.me.name}{session.me.for ? ` → ${session.me.for.name}` : ""}
    </Button>
  {/snippet}
</Menu>
