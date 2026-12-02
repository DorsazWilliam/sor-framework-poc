<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Col } from "../api/contract";
  import FieldEditor from "./FieldEditor.svelte";
  import Segmented from "../ds/Segmented.svelte";
  import { colLabel } from "../app/session.svelte";
  import { look } from "../ds/look.svelte";
  import { isoDate } from "../ds/format";
  import { t } from "../labels/i18n.svelte";

  // A screen's params bar: one field per param, then the screen's own controls (children, styled `.param` for a field).
  // In the `period` form `presets`, a date followed by a date is a period: a segmented control of the periods to date
  // (the day, week, month, quarter, year that hold today, up to today) and a custom one, whose dates show as fields.
  let {
    cols,
    params = $bindable(),
    id,
    nested = false,
    children,
  }: { cols: Col[]; params: Record<string, unknown>; id: string; nested?: boolean; children?: Snippet } = $props();

  const presets = $derived(look.form.period === "presets");
  type Part = { field: Col } | { period: [Col, Col] };
  const parts = $derived(
    cols.reduce<Part[]>((acc, c, i) => {
      const prev = acc.at(-1);
      if (presets && c.type === "date" && cols[i + 1]?.type === "date" && !(prev && "period" in prev && prev.period[1] === c)) acc.push({ period: [c, cols[i + 1]] });
      else if (!(prev && "period" in prev && prev.period[1] === c)) acc.push({ field: c });
      return acc;
    }, []),
  );

  const kinds = ["day", "week", "month", "quarter", "year"] as const;
  function startOf(k: (typeof kinds)[number], d = new Date()) {
    const [y, m] = [d.getFullYear(), d.getMonth()];
    if (k === "day") return isoDate(d);
    if (k === "week") return isoDate(new Date(y, m, d.getDate() - ((d.getDay() + 6) % 7)));
    if (k === "month") return isoDate(new Date(y, m, 1));
    if (k === "quarter") return isoDate(new Date(y, m - (m % 3), 1));
    return isoDate(new Date(y, 0, 1));
  }
  const items = $derived([...kinds, "custom"].map((k) => ({ value: k, label: t(`ui.period.${k}`) })));
  let editing = $state(false);
  const periodOf = (a: Col, b: Col) => kinds.find((k) => params[a.name] === startOf(k) && params[b.name] === isoDate(new Date())) ?? "custom";
  function choose(a: Col, b: Col, k: string) {
    editing = k === "custom";
    if (k === "custom") return;
    params[a.name] = startOf(k as (typeof kinds)[number]);
    params[b.name] = isoDate(new Date());
  }
</script>

{#snippet field(p: Col)}
  <label class="param" class:wide={!!p.ref}>
    <span>{colLabel(p.name)}</span>
    <FieldEditor col={p} id="p-{id}-{p.name}" bind:value={params[p.name]} />
  </label>
{/snippet}

<div class="params" class:nested>
  {#each parts as part ("field" in part ? part.field.name : part.period[0].name)}
    {#if "field" in part}
      {@render field(part.field)}
    {:else}
      {@const [a, b] = part.period}
      {@const k = periodOf(a, b)}
      <Segmented label={t("ui.period")} {items} value={editing ? "custom" : k} onchange={(v) => choose(a, b, v)} />
      {#if editing || k === "custom"}{@render field(a)}{@render field(b)}{/if}
    {/if}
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
    font-size: var(--fs-params);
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
    width: var(--w-param);
    white-space: nowrap;
  }
  .params :global(.param.wide) {
    width: var(--w-param-wide);
  }
  /* Whether a param's field may be narrower than its content to keep within the param's width. */
  .params :global(.param > .input) {
    min-width: var(--min-param-field);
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
