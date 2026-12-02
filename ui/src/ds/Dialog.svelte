<script lang="ts">
  import type { Snippet } from "svelte";
  import { Dialog } from "bits-ui";
  import { setSheetHost } from "./feedback.svelte";

  // A modal dialog. A refusal of its command hangs from it as a sheet (feedback: alert).

  let {
    open = $bindable(false),
    title,
    children,
    footer,
  }: { open?: boolean; title: string; children: Snippet; footer?: Snippet } = $props();

  let content = $state<HTMLElement | null>(null);
  setSheetHost(() => content ?? undefined);
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="scrim" />
    <Dialog.Content class="dialog" bind:ref={content}>
      <Dialog.Title class="dialog-title">{title}</Dialog.Title>
      <div class="dialog-body">{@render children()}</div>
      {#if footer}<div class="dialog-footer">{@render footer()}</div>{/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
