<script lang="ts">
  import IconButton from "../ds/IconButton.svelte";
  import { look } from "../ds/look.svelte";
  import type { Row } from "../api/contract";
  import type { ScreenState } from "../app/router.svelte";
  import Menu, { type MenuItem } from "../ds/Menu.svelte";
  import Button from "../ds/Button.svelte";
  import Dialog from "../ds/Dialog.svelte";
  import Field from "../ds/Field.svelte";
  import Input from "../ds/Input.svelte";
  import Icon from "../ds/Icon.svelte";
  import { ApiError } from "../api/client";
  import { follow, load, type Read } from "../app/cache.svelte";
  import { command, session } from "../app/session.svelte";
  import { execute } from "./commands";
  import { t } from "../labels/i18n.svelte";

  // Saved views are rows of the kernel table saved_view (owner, screen, name, state).
  let { screen, current, apply }: { screen: string; current: () => ScreenState; apply: (s: ScreenState) => void } =
    $props();

  let saved = $state<Row[]>([]);
  let active = $state<Row | null>(null);
  let naming = $state(false);
  let name = $state("");

  const list = (): Read[] => [["saved_view", { filter: [{ col: "screen", op: "eq", value: screen }], sort: [{ col: "name", dir: "asc" }] }]];
  function show([rows]: Row[][]) {
    saved = rows;
    if (active) active = saved.find((s) => s.id === active!.id) ?? null;
  }

  $effect(() => follow(list(), show));

  async function create(e: Event) {
    e.preventDefault();
    const res = await execute(command("saved_view.create")!, { owner_id: session.me.self, screen, name, state: current() });
    if (res instanceof ApiError) return;
    naming = false;
    await load(list(), show);
    active = saved.find((s) => s.id === res.ids[0]) ?? null;
  }

  const items = $derived<MenuItem[]>([
    ...(saved.length ? [{ heading: t("ui.saved_views") }] : []),
    ...saved.map((s) => ({
      label: s.name as string,
      checked: active?.id === s.id,
      onselect: () => {
        active = s;
        apply(s.state as ScreenState);
      },
    })),
    ...(saved.length ? ["separator" as const] : []),
    {
      label: t("ui.save_view"),
      disabled: !active,
      onselect: () => execute(command("saved_view.update")!, { ids: [active!.id], state: current() }),
    },
    {
      label: t("ui.save_view_as"),
      onselect: () => {
        name = "";
        naming = true;
      },
    },
    {
      label: t("ui.delete_view"),
      disabled: !active,
      onselect: async () => {
        await execute(command("saved_view.delete")!, { ids: [active!.id] });
        active = null;
      },
    },
  ]);
</script>

<Menu {items}>
  {#snippet trigger(props)}
    <!-- filters: sentence: the views are a quiet icon at the end of the sentence, named by its tooltip. -->
    {#if look.form.filters === "sentence"}
      <IconButton icon="bookmark" label={(active?.name as string) ?? t("ui.saved_views")} {...props} />
    {:else}
      <Button variant="subtle" icon="bookmark" {...props}>
        {(active?.name as string) ?? t("ui.saved_views")}
        <Icon name="dropdown" />
      </Button>
    {/if}
  {/snippet}
</Menu>

{#if naming}
  <Dialog bind:open={naming} title={t("ui.save_view_as")} icon="bookmark">
    <form id="sv-form" onsubmit={create}>
      <Field label={t("ui.name")} id="sv-name"><Input id="sv-name" bind:value={name} required /></Field>
    </form>
    {#snippet footer()}
      <Button onclick={() => (naming = false)}>{t("ui.cancel")}</Button>
      <Button variant="primary" type="submit" form="sv-form" disabled={!name.trim()}>{t("ui.save")}</Button>
    {/snippet}
  </Dialog>
{/if}
