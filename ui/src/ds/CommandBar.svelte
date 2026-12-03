<script lang="ts">
  import type { Snippet } from "svelte";
  import { Popover } from "bits-ui";
  import Icon from "./Icon.svelte";
  import { look } from "./look.svelte";
  import { t } from "../labels/i18n.svelte";

  // A screen's header, in the look's `heading` form: one bar (title, commands, end), the screen's tools on a bar of
  // their own under it; a title over its subtitle, the tools and commands (drawn as icons) at its end; or a desktop
  // toolbar: the title over its subtitle, the commands (icon and label) at the end before the search, the tools on a
  // scope bar under it, or in the toolbar when the screen has no commands.
  // Commands keep their full label; those that do not fit go, in order, into the "more" popover.
  // `lead`: what comes before the title (the contextual bar's clear button). `subtitle`: what the screen shows, in a
  // line (`title`, `toolbar`); given as a function, it is told whether the tools are in the header. `tools`: the
  // screen's own controls (a week's navigation, params); told whether they are in the header, so a screen draws a
  // line once.
  let {
    title,
    subtitle,
    lead,
    children,
    tools,
    end,
  }: {
    title: string;
    subtitle?: string | ((inHeader: boolean) => string | undefined);
    lead?: Snippet;
    children?: Snippet;
    tools?: Snippet<[boolean]>;
    end?: Snippet;
  } = $props();

  // heading: tab: the screen's title is its tab; a header with commands holds the tools and the commands (as icons),
  // without a title; without commands there is no header: the tools stand alone (no row holds the title only). A bar
  // with a lead (the contextual bar) keeps its title: the selection's count.
  const tab = $derived(look.form.heading === "tab" && !lead);
  const titled = $derived(look.form.heading === "title" || look.form.heading === "toolbar");
  const inHeader = $derived(look.form.heading === "title" || (look.form.heading === "toolbar" && !children) || (tab && !!children));
  // Whether the header draws the subtitle, which tells the tools not to.
  const lined = $derived(titled && inHeader);
  const line = $derived(typeof subtitle === "function" ? subtitle(lined) : subtitle);

  let shown = $state(Infinity); // number of commands in the bar
  let open = $state(false);

  function measure(box: HTMLElement) {
    const fit = () => {
      const items = [...box.children] as HTMLElement[];
      const right = box.getBoundingClientRect().right;
      const n = items.findIndex((el) => el.getBoundingClientRect().right > right + 0.5);
      shown = n < 0 ? Infinity : n;
      items.forEach((el, i) => (el.style.visibility = i < shown ? "" : "hidden"));
    };
    const ro = new ResizeObserver(fit);
    const watch = () => [box, ...box.children].forEach((el) => ro.observe(el));
    const mo = new MutationObserver(() => (watch(), fit()));
    watch();
    mo.observe(box, { childList: true });
    return () => (ro.disconnect(), mo.disconnect());
  }

  // In the popover, the commands already in the bar are hidden.
  function overflow(list: HTMLElement) {
    [...list.children].forEach((el, i) => ((el as HTMLElement).hidden = i < shown));
  }
</script>

{#if tab && !children}
  {@render tools?.(false)}
{:else}
<div class="commandbar" role="toolbar" aria-label={title}>
  {@render lead?.()}
  {#if titled}
    <div class="heading"><h1>{title}</h1>{#if line}<p class="subtitle">{line}</p>{/if}</div>
    {#if tools && inHeader}<div class="tools">{@render tools(true)}</div>{/if}
  {:else if tab && children}
    {#if tools}<div class="tools">{@render tools(false)}</div>{/if}
  {:else}
    <h1>{title}</h1>
  {/if}
  <div class="commands" {@attach measure}>{@render children?.()}</div>
  {#if shown !== Infinity}
    <Popover.Root bind:open>
      <Popover.Trigger>
        {#snippet child({ props })}
          <button {...props} type="button" class="btn icon-btn" data-variant="subtle" aria-label={t("ui.more")} title={t("ui.more")}><Icon name="more" /></button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content class="popover more-commands" align="end" sideOffset={4}>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="list" {@attach overflow} onclick={(e) => (e.target as Element).closest("button") && (open = false)}>
            {@render children?.()}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  {/if}
  {#if end}<div class="end">{@render end()}</div>{/if}
</div>
{#if tools && !inHeader}{@render tools(false)}{/if}
{/if}
