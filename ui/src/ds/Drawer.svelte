<script lang="ts">
  import type { Snippet } from "svelte";
  import type { IconName } from "./icons/names";
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import { look } from "./look.svelte";
  import { t } from "../labels/i18n.svelte";

  // The detail beside the content, in the look's `detail` form: a drawer (its width dragged by a grip, closed by
  // Escape), an inspector (a column of the window, of the look's width, that stays until it is closed), or a sheet (a
  // card of its own beside the content, of the look's width, closed as a drawer).
  // In the `heading` form `title`, its head is the path to what it shows (`crumb`), its `actions` and close, then the
  // title over its `subtitle`; in `toolbar`, the title over its subtitle and close; in `bar`, the title and close.
  let {
    title,
    subtitle,
    crumb,
    width = $bindable(420),
    onclose,
    actions,
    children,
  }: {
    title: string;
    subtitle?: string;
    crumb?: { icon: IconName; label: string; item?: string };
    width?: number;
    onclose: () => void;
    actions?: Snippet;
    children: Snippet;
  } = $props();

  const inspector = $derived(look.form.detail === "inspector");
  // detail: sheet: a card of its own beside the content, of the look's width; its title over its subtitle.
  const sheet = $derived(look.form.detail === "sheet");
  const titled = $derived(look.form.heading === "title");

  function resize(e: PointerEvent) {
    const grip = e.currentTarget as HTMLElement;
    const x0 = e.clientX;
    const w0 = width;
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove = (m) => (width = Math.max(320, w0 + x0 - m.clientX));
    grip.onpointerup = () => (grip.onpointermove = null);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbling from any control closes the drawer) -->
<aside
  class="drawer"
  class:inspector
  class:side={sheet}
  style:width={inspector || sheet ? undefined : `${width}px`}
  onkeydown={(e) => !inspector && e.key === "Escape" && !e.defaultPrevented && onclose()}
>
  {#if !inspector && !sheet}<div class="drawer-grip" role="separator" aria-orientation="vertical" onpointerdown={resize}></div>{/if}
  {#if titled}
    <header class="drawer-head titled">
      <div class="crumb">
        {#if crumb}<Icon name={crumb.icon} /><span>{crumb.label}</span>{#if crumb.item}<Icon name="next" /><span>{crumb.item}</span>{/if}{/if}
      </div>
      {@render actions?.()}
      <IconButton icon="close" label={t("ui.close")} onclick={onclose} />
      <h2>{title}</h2>
      {#if subtitle}<p class="subtitle">{subtitle}</p>{/if}
    </header>
  {:else}
    <!-- heading: toolbar: the title over its subtitle. -->
    <header class="drawer-head">
      {#if (look.form.heading === "toolbar" || sheet) && subtitle}
        <div class="heading"><h2>{title}</h2><p class="subtitle">{subtitle}</p></div>
      {:else}
        <h2>{title}</h2>
      {/if}
      <IconButton icon="close" label={t("ui.close")} onclick={onclose} />
    </header>
  {/if}
  <div class="drawer-body">{@render children()}</div>
</aside>
