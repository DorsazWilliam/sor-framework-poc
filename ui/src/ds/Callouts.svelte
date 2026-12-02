<script lang="ts">
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import { dismiss, inline, messages, show } from "./feedback.svelte";
  import { t } from "../labels/i18n.svelte";

  // A region's feedback shown inline (feedback: inline): its messages as callouts. In the form `toast` it shows none.
  let { region }: { region: number } = $props();

  $effect(() => show(region));
  const mine = $derived(messages.filter((m) => m.region === region && inline(m)));
</script>

{#if mine.length}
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
