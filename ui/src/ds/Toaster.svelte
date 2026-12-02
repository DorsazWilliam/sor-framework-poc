<script lang="ts">
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import { dismiss, inRegion, messages } from "./feedback.svelte";
  import { t } from "../labels/i18n.svelte";
</script>

<div class="toaster" role="status" aria-live="polite">
  {#each messages.filter((m) => !inRegion(m)) as x (x.id)}
    <div class="toast" data-kind={x.kind}>
      <Icon name={x.kind} />
      <div>
        <div class="toast-title">{x.title}</div>
        {#if x.lines?.length}<ul>{#each x.lines as l, i (i)}<li>{l}</li>{/each}</ul>{/if}
      </div>
      <IconButton icon="close" label={t("ui.close")} onclick={() => dismiss(x.id)} />
    </div>
  {/each}
</div>
