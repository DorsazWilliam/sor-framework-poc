<script lang="ts">
  import Icon from "./Icon.svelte";
  import IconButton from "./IconButton.svelte";
  import { dismiss, inRegion, messages } from "./feedback.svelte";
  import { look } from "./look.svelte";
  import { t } from "../labels/i18n.svelte";
</script>

<div class="toaster" role="status" aria-live="polite">
  {#each messages.filter((m) => !inRegion(m)) as x (x.id)}
    {#if look.form.feedback === "snackbar"}
      {@const line = [x.title.replace(/\s*:$/, ""), ...(x.lines ?? [])].join(" · ")}
      <!-- feedback: snackbar: one line, the message and its conditions run on; the separator takes the place of the
           colon with which a title introduces its list. -->
      <div class="snackbar" data-kind={x.kind}>
        <Icon name={x.kind} />
        <p title={line}>{line}</p>
        <IconButton icon="close" label={t("ui.close")} onclick={() => dismiss(x.id)} />
      </div>
    {:else}
      <div class="toast" data-kind={x.kind}>
        <Icon name={x.kind} />
        <div>
          <div class="toast-title">{x.title}</div>
          {#if x.lines?.length}<ul>{#each x.lines as l, i (i)}<li>{l}</li>{/each}</ul>{/if}
        </div>
        <IconButton icon="close" label={t("ui.close")} onclick={() => dismiss(x.id)} />
      </div>
    {/if}
  {/each}
</div>
