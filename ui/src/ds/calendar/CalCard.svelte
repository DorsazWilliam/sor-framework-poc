<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { IconName } from "../icons/names";
  export type CardRow = { icon: IconName; label: string; value?: string; control?: Snippet; col?: string };
  export type CardAction = { label: string; run: () => void; disabled?: boolean; title?: string };
</script>

<script lang="ts">
  import Button from "../Button.svelte";
  import Icon from "../Icon.svelte";
  import IconButton from "../IconButton.svelte";
  import { look } from "../look.svelte";

  // A block's detail, opened beside it, in the look's `calCard` form: a card with a band in the block's hue, its
  // properties by icon, the commands at its foot (`card`); a popover with an arrow towards the block, labels aligned
  // right (`popover`); a sheet with its tools on top, properties by icon, a text and a filled button (`sheet`); a
  // property sheet: icon, label, value, the commands with their keys (`properties`). The same card edits: the rows
  // carry fields, the foot saves or cancels. E edits, V validates.
  let {
    mode,
    title,
    when,
    kind,
    kindLabel,
    hue,
    side,
    rows,
    validate,
    edit,
    duplicate,
    remove,
    save,
    cancel,
    onclose,
    focus,
    typed,
    children,
  }: {
    mode: "view" | "edit";
    title: string;
    when: string;
    kind: "validated" | "open" | "settled";
    kindLabel: string;
    hue: string;
    side: "left" | "right";
    rows: CardRow[];
    validate?: CardAction;
    edit?: CardAction;
    duplicate?: CardAction;
    remove?: CardAction;
    save: CardAction;
    cancel: CardAction;
    onclose: () => void;
    // the field that takes the focus when the card opens to edit, and what was already typed into it
    focus?: string;
    typed?: string;
    children?: Snippet;
  } = $props();

  let el = $state<HTMLDivElement>();
  $effect(() => {
    if (!el || mode !== "edit" || !focus) return;
    const input = el.querySelector<HTMLInputElement>(`[data-col="${focus}"] input`);
    input?.focus();
    if (input && typed != null) {
      input.value = typed;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });

  const form = $derived(look.form.calCard);
  const viewing = $derived(mode === "view");

  function keys(e: KeyboardEvent) {
    const typing = (e.target as Element).closest("input, textarea, [role=combobox]");
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      viewing ? onclose() : cancel.run();
    } else if (!typing && viewing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "e" && edit && !edit.disabled) edit.run();
      else if (k === "v" && validate && !validate.disabled) validate.run();
      else return;
      e.preventDefault();
    }
  }
</script>

{#snippet tools()}
  {#if viewing}
    {#if form === "sheet" && edit}<IconButton icon="update" label={edit.label} disabled={edit.disabled} onclick={edit.run} />{/if}
    {#if form === "properties" && duplicate}<IconButton icon="duplicate" label={duplicate.label} disabled={duplicate.disabled} onclick={duplicate.run} />{/if}
    {#if (form === "sheet" || form === "properties") && remove}<IconButton icon="delete" label={remove.label} disabled={remove.disabled} onclick={remove.run} />{/if}
  {/if}
  {#if form !== "popover"}<IconButton icon="close" label={cancel.label} onclick={onclose} />{/if}
{/snippet}

{#snippet key(k: string)}{#if form === "properties"}<span class="kbd">{k}</span>{/if}{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="card" bind:this={el} data-form={form} data-side={side} data-state={kind} style:--hue={hue} role="dialog" aria-label={title} tabindex="-1" onkeydown={keys}>
  {#if form === "card"}<span class="band"></span>{/if}
  {#if form === "popover"}<span class="arrow"></span>{/if}
  {#if form === "properties" || form === "sheet"}
    <div class="tools">
      {#if form === "properties" && kind !== "settled"}<span class="state"><i class="dot"></i>{kindLabel}</span>{/if}
      <span class="spacer"></span>
      {@render tools()}
    </div>
  {/if}
  <div class="head">
    {#if form === "popover" || form === "sheet"}<i class="swatch"></i>{/if}
    <div class="titles">
      <div class="title">{title}</div>
      <div class="when">{when}</div>
    </div>
    {#if form === "card"}<span class="head-tools">{@render tools()}</span>{/if}
  </div>
  {#if form === "popover"}<hr />{/if}
  <div class="rows">
    {#each rows as r (r.label)}
      <div class="row" data-col={r.col}>
        <span class="k" class:labelled={form === "popover" || form === "properties" || !!r.control}>{#if form !== "popover"}<Icon name={r.icon} />{/if}{#if form === "popover" || form === "properties" || r.control}<span>{r.label}</span>{/if}</span>
        <span class="v">{#if r.control}{@render r.control()}{:else}{r.value}{/if}</span>
      </div>
    {/each}
    {#if viewing && form !== "properties" && kind !== "settled"}
      <div class="row">
        <span class="k">{#if form === "popover"}<span>{kindLabel}</span>{:else}<Icon name={kind === "open" ? "to-validate" : "validated"} />{/if}</span>
        <span class="v"><span class="badge" data-state={kind}>{#if form === "popover"}<i class="dot"></i>{/if}{kindLabel}</span></span>
      </div>
    {/if}
  </div>
  <div class="foot">
    {#if viewing}
      {#if form === "card"}
        {#if validate}<Button variant="primary" icon="checked" disabled={validate.disabled} title={validate.title} onclick={validate.run}>{validate.label}</Button>{/if}
        {#if edit}<Button icon="update" disabled={edit.disabled} title={edit.title} onclick={edit.run}>{edit.label}</Button>{/if}
        {#if duplicate}<IconButton icon="duplicate" label={duplicate.label} disabled={duplicate.disabled} onclick={duplicate.run} />{/if}
        <span class="spacer"></span>
        {#if remove}<IconButton icon="delete" label={remove.label} disabled={remove.disabled} onclick={remove.run} />{/if}
      {:else if form === "popover"}
        <span class="spacer"></span>
        {#if remove}<IconButton icon="delete" label={remove.label} disabled={remove.disabled} onclick={remove.run} />{/if}
        {#if duplicate}<IconButton icon="duplicate" label={duplicate.label} disabled={duplicate.disabled} onclick={duplicate.run} />{/if}
        {#if edit}<Button disabled={edit.disabled} title={edit.title} onclick={edit.run}>{edit.label}…</Button>{/if}
        {#if validate}<Button variant="primary" disabled={validate.disabled} title={validate.title} onclick={validate.run}>{validate.label}</Button>{/if}
      {:else if form === "sheet"}
        {#if duplicate}<IconButton icon="duplicate" label={duplicate.label} disabled={duplicate.disabled} onclick={duplicate.run} />{/if}
        <span class="spacer"></span>
        {#if edit}<Button variant="subtle" disabled={edit.disabled} title={edit.title} onclick={edit.run}>{edit.label}</Button>{/if}
        {#if validate}<Button variant="primary" icon="validated" disabled={validate.disabled} title={validate.title} onclick={validate.run}>{validate.label}</Button>{/if}
      {:else}
        {#if edit}<Button disabled={edit.disabled} title={edit.title} onclick={edit.run}>{edit.label} {@render key("E")}</Button>{/if}
        <span class="spacer"></span>
        {#if validate}<Button variant="primary" icon="checked" disabled={validate.disabled} title={validate.title} onclick={validate.run}>{validate.label} {@render key("V")}</Button>{/if}
      {/if}
    {:else}
      <span class="spacer"></span>
      <Button onclick={cancel.run}>{cancel.label} {@render key("Esc")}</Button>
      <Button variant="primary" disabled={save.disabled} title={save.title} onclick={save.run}>{save.label} {@render key("↵")}</Button>
    {/if}
  </div>
  {#if viewing && children}<div class="more">{@render children()}</div>{/if}
</div>

<style>
  .card {
    position: relative;
    font-variant-numeric: tabular-nums;
    display: flex;
    flex-direction: column;
    width: var(--w-cal-card);
    max-height: min(var(--h-cal-card), var(--cal-card-room, var(--h-cal-card)));
    padding: var(--pad-cal-card);
    overflow: auto;
    border-radius: var(--r-cal-card);
    background: var(--cal-card-fill);
    box-shadow: var(--shadow-overlay);
    font-size: var(--fs-cal-card);
    outline: none;
  }
  .spacer {
    flex: 1;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--s-1);
  }
  .state {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    color: var(--text-muted);
    font-size: var(--fs-caption);
  }
  .dot {
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: var(--accent);
  }
  .card[data-state="validated"] .state .dot {
    background: var(--positive);
  }
  .head {
    display: flex;
    align-items: flex-start;
    gap: var(--s-4);
    padding: var(--pad-cal-card-head);
  }
  .titles {
    flex: 1;
    min-width: 0;
  }
  .title {
    font-size: var(--fs-cal-card-title);
    font-weight: var(--fw-cal-card-title);
    letter-spacing: var(--tracking-title);
    line-height: var(--lh-figure);
  }
  .when {
    margin-top: var(--s-1);
    color: var(--text-muted);
    text-align: left;
  }
  .head-tools {
    display: flex;
    gap: var(--s-1);
  }
  .swatch {
    flex: none;
    width: var(--swatch);
    height: var(--swatch);
    margin-top: var(--cal-swatch-top);
    border-radius: var(--r-swatch);
    background: var(--hue);
  }
  .band {
    height: var(--h-cal-band);
    margin: var(--cal-band-bleed);
    background: var(--hue);
  }
  .card[data-state="open"] .band {
    background: repeating-linear-gradient(135deg, var(--hue) 0 var(--cal-hatch), transparent var(--cal-hatch) calc(2 * var(--cal-hatch)));
  }
  hr {
    margin: var(--s-5) 0 var(--s-4);
    border: 0;
    border-top: var(--bw) solid var(--border);
  }
  .rows {
    display: flex;
    flex-direction: column;
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--s-5);
    min-height: var(--h-cal-card-row);
    padding: var(--pad-cal-card-row);
  }
  .k {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    flex: none;
    color: var(--text-muted);
  }
  .k.labelled {
    width: var(--w-cal-card-label);
  }
  .k :global(svg) {
    width: var(--icon-cal-card);
    height: var(--icon-cal-card);
    color: var(--cal-card-icon);
  }
  .v {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .v > :global(*) {
    width: 100%;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    width: auto;
    padding: var(--pad-cal-badge);
    border-radius: var(--r-badge);
    background: var(--cal-badge-fill);
    color: var(--cal-badge-text);
    font-weight: var(--fw-cal-badge);
  }
  .badge[data-state="validated"] {
    --cal-badge-text: var(--positive);
    --cal-badge-fill: color-mix(in srgb, var(--positive) var(--cal-badge-tint), transparent);
  }
  .badge .dot {
    background: transparent;
    box-shadow: inset 0 0 0 var(--bw-cal-open) var(--warning-bright);
  }
  .foot {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    margin-top: var(--s-4);
    padding: var(--pad-cal-card-foot);
    border-top: var(--cal-card-foot-rule);
  }
  .more {
    margin: var(--s-4) calc(-1 * var(--cal-card-bleed)) 0;
    border-top: var(--bw) solid var(--border);
  }

  /* popover: labels aligned right against their values; an arrow towards the block. */
  .card[data-form="popover"] .k {
    justify-content: flex-end;
    text-align: right;
  }
  .card[data-form="popover"] .row {
    align-items: baseline;
  }
  .arrow {
    position: absolute;
    top: var(--s-8);
    width: var(--s-5);
    height: var(--s-7);
    background: var(--cal-card-fill);
    clip-path: polygon(0 0, 100% 50%, 0 100%);
  }
  .card[data-side="left"] .arrow {
    right: calc(-1 * var(--s-5));
  }
  .card[data-side="right"] .arrow {
    left: calc(-1 * var(--s-5));
    clip-path: polygon(100% 0, 0 50%, 100% 100%);
  }
  .card[data-form="popover"] {
    overflow: visible;
  }
  /* sheet: the state in the negative colour when it waits. */
  .card[data-form="sheet"] .badge {
    padding: 0;
    background: transparent;
  }
  .card[data-form="sheet"][data-state="open"] .badge,
  .card[data-form="sheet"][data-state="open"] .row:last-child .k :global(svg) {
    color: var(--negative);
  }
</style>
