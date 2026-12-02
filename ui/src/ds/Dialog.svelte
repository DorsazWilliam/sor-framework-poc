<script lang="ts">
  import type { Snippet } from "svelte";
  import { Dialog } from "bits-ui";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons/names";
  import { look } from "./look.svelte";
  import { setSheetHost } from "./feedback.svelte";

  // A modal dialog, in the look's `dialog` form: a titled dialog, or an alert (its icon above, title and text centred,
  // the buttons sharing the width). A refusal of its command hangs from it as a sheet (feedback: alert). A destructive
  // dialog says so by its icon: the warning, in the warning colour.
  let {
    open = $bindable(false),
    title,
    icon = "info",
    destructive = false,
    children,
    footer,
  }: { open?: boolean; title: string; icon?: IconName; destructive?: boolean; children: Snippet; footer?: Snippet } = $props();

  let content = $state<HTMLElement | null>(null);
  setSheetHost(() => content ?? undefined);
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="scrim" />
    <Dialog.Content class="dialog" bind:ref={content}>
      {#if look.form.dialog === "alert"}<div class="dialog-icon" class:destructive><Icon name={destructive ? "warning" : icon} /></div>{/if}
      <Dialog.Title class="dialog-title">{title}</Dialog.Title>
      <div class="dialog-body">{@render children()}</div>
      {#if footer}<div class="dialog-footer">{@render footer()}</div>{/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
