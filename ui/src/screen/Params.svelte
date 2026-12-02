<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Col } from "../api/contract";
  import FieldEditor from "./FieldEditor.svelte";
  import { colLabel } from "../app/session.svelte";

  // A screen's params bar: one field per param, then the screen's own controls (children, styled `.param` for a field).
  let {
    cols,
    params = $bindable(),
    id,
    nested = false,
    children,
  }: { cols: Col[]; params: Record<string, unknown>; id: string; nested?: boolean; children?: Snippet } = $props();
</script>

<div class="params" class:nested>
  {#each cols as p (p.name)}
    <label class="param" class:wide={!!p.ref}>
      <span>{colLabel(p.name)}</span>
      <FieldEditor col={p} id="p-{id}-{p.name}" bind:value={params[p.name]} />
    </label>
  {/each}
  {@render children?.()}
</div>

<style>
  .params {
    display: flex;
    align-items: center;
    gap: var(--s-5);
    min-height: var(--h-params);
    padding: var(--pad-params);
    border-bottom: var(--bar-rule);
    background: var(--chrome-params);
  }
  /* filters: sentence: the params read as a sentence, each value an underlined word edited in place; a param a
     screen shows elsewhere (labelled `.param`) reads the same. */
  :global([data-form-filters="sentence"]) .params {
    flex-wrap: wrap;
    gap: var(--s-2) var(--s-6);
  }
  :global(:root[data-form-filters="sentence"] label.param),
  :global(:root[data-form-filters="sentence"] label.param.wide) {
    width: auto;
    gap: var(--s-2);
  }
  :global(:root[data-form-filters="sentence"] label.param .input) {
    width: auto;
    height: auto;
    padding: 0 0 var(--s-0);
    border: 0;
    border-bottom: var(--bw) dashed var(--text-disabled);
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    font-weight: var(--fw-button);
  }
  :global(:root[data-form-filters="sentence"] label.param .input:focus),
  :global(:root[data-form-filters="sentence"] label.param .input:focus-within) {
    border-bottom: var(--bw) solid var(--accent);
  }
  :global(:root[data-form-filters="sentence"] label.param input) {
    field-sizing: content;
    min-width: 2ch;
    padding: 0;
  }
  :global(:root[data-form-filters="sentence"] label.param .field-btn) {
    width: var(--icon);
  }
  .params.nested {
    padding: var(--s-1) var(--s-4);
  }
  .params :global(.param) {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    width: 210px;
    white-space: nowrap;
  }
  .params :global(.param.wide) {
    width: 250px;
  }
  .params :global(.param > span) {
    color: var(--text-muted);
  }
  .params :global(.spacer) {
    flex: 1;
  }
  /* filters: chips: each param a chip, its label then its value edited in place. */
  :global([data-form-filters="chips"]) .params {
    flex-wrap: wrap;
    gap: var(--s-4);
  }
  :global([data-form-filters="chips"]) .params :global(.param) {
    width: auto;
    height: var(--h-compact);
    gap: var(--s-2);
    padding: 0 var(--s-2) 0 var(--s-5);
    border: var(--bw) solid var(--border);
    border-radius: var(--r-badge);
    font-weight: var(--fw-button);
  }
  :global([data-form-filters="chips"]) .params :global(.param:focus-within) {
    border-color: var(--accent);
  }
  :global([data-form-filters="chips"]) .params :global(.param .input) {
    width: auto;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
  :global([data-form-filters="chips"]) .params :global(.param input) {
    field-sizing: content;
    min-width: 2ch;
    padding: 0;
  }
</style>
