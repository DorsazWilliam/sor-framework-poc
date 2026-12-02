<script lang="ts">
  import type { Snippet } from "svelte";
  import IconButton from "./IconButton.svelte";
  import { look } from "./look.svelte";
  import { t } from "../labels/i18n.svelte";

  // The detail beside the content, in the look's `detail` form: a drawer (its width dragged by a grip, closed by
  // Escape), or an inspector (a column of the window, of the look's width, that stays until it is closed).
  let {
    title,
    width = $bindable(420),
    onclose,
    children,
  }: { title: string; width?: number; onclose: () => void; children: Snippet } = $props();

  const inspector = $derived(look.form.detail === "inspector");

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
  style:width={inspector ? undefined : `${width}px`}
  onkeydown={(e) => !inspector && e.key === "Escape" && !e.defaultPrevented && onclose()}
>
  {#if !inspector}<div class="drawer-grip" role="separator" aria-orientation="vertical" onpointerdown={resize}></div>{/if}
  <header class="drawer-head">
    <h2>{title}</h2>
    <IconButton icon="close" label={t("ui.close")} onclick={onclose} />
  </header>
  <div class="drawer-body">{@render children()}</div>
</aside>
