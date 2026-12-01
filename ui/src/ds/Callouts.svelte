<script lang="ts">
  import { AlertDialog } from "bits-ui";
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import Button from "./Button.svelte";
  import { look } from "./look.svelte";
  import { dismiss, inRegion, messages, sheetHost, show } from "./feedback.svelte";
  import { t } from "../labels/i18n.svelte";

  // A region's own feedback (SPEC §20 Looks): in the form `inline` its messages as callouts; in the form `alert` its
  // refusal as a modal sheet hanging from the top of its window, kept until OK (or Escape). In the form `toast` it shows
  // none.
  let { region }: { region: number } = $props();

  $effect(() => show(region));
  const mine = $derived(messages.filter((m) => m.region === region && inRegion(m)));
  const host = sheetHost();
  let sheet = $state<HTMLElement | null>(null);
</script>

{#if look.form.feedback === "alert"}
  {@const x = mine[0]}
  {#if x}
    <AlertDialog.Root open onOpenChange={(o) => !o && dismiss(x.id)}>
      <AlertDialog.Portal to={host()}>
        <AlertDialog.Overlay class="sheet-scrim" />
        <AlertDialog.Content
          class="sheet"
          data-kind={x.kind}
          bind:ref={sheet}
          onOpenAutoFocus={(e) => (e.preventDefault(), sheet?.querySelector<HTMLElement>(".btn")?.focus())}
        >
          <Icon name={x.kind} />
          <div>
            <AlertDialog.Title class="sheet-title">{x.title}</AlertDialog.Title>
            {#if x.lines?.length}<AlertDialog.Description>{#each x.lines as l, i (i)}<p>{l}</p>{/each}</AlertDialog.Description>{/if}
            <div class="sheet-footer">
              <!-- OK closes the sheet; it has the focus, so Enter acknowledges. -->
              <AlertDialog.Cancel>
                {#snippet child({ props })}<Button variant="primary" {...props}>{t("ui.ok")}</Button>{/snippet}
              </AlertDialog.Cancel>
            </div>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  {/if}
{:else if mine.length}
  <div class="feedback" role="status" aria-live="polite">
    {#each mine as x (x.id)}
      <div class="callout" data-kind={x.kind}>
        <Icon name={x.kind} />
        <div>
          <div class="callout-title">{x.title}</div>
          {#if x.lines?.length}<ul>{#each x.lines as l, i (i)}<li>{l}</li>{/each}</ul>{/if}
        </div>
        <IconButton icon="close" label={t("ui.close")} onclick={() => dismiss(x.id)} />
      </div>
    {/each}
  </div>
{/if}

<style>
  .feedback {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }
</style>
