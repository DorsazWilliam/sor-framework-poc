<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Col } from "../api/contract";
  import FieldEditor from "./FieldEditor.svelte";
  import { Popover } from "bits-ui";
  import Segmented from "../ds/Segmented.svelte";
  import Icon from "../ds/Icon.svelte";
  import Mark from "../ds/Mark.svelte";
  import { lookup } from "../app/lookups.svelte";
  import { colLabel } from "../app/session.svelte";
  import { look } from "../ds/look.svelte";
  import { fmtDate, isoDate } from "../ds/format";
  import { t } from "../labels/i18n.svelte";

  // A screen's params bar: one field per param, then the screen's own controls (children, styled `.param` for a field).
  // In the `period` form `presets`, a date followed by a date is a period: a segmented control of the periods to date
  // (the day, week, month, quarter, year that hold today, up to today) and a custom one, whose dates show as fields.
  // In `range`, the period is one control that shows its dates; it opens the periods to date and the two dates.
  let {
    cols,
    params = $bindable(),
    id,
    nested = false,
    children,
  }: { cols: Col[]; params: Record<string, unknown>; id: string; nested?: boolean; children?: Snippet } = $props();

  const presets = $derived(look.form.period === "presets" || look.form.period === "range");
  const range = $derived(look.form.period === "range");
  let opened = $state(false);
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

<!-- filters: chips: a param that is a person is a chip of their mark and name. -->
{#snippet field(p: Col)}
  <label class="param" class:wide={!!p.ref} class:who={look.form.filters === "chips" && p.ref === "user"}>
    {#if look.form.filters === "chips" && p.ref === "user" && params[p.name] != null}
      <Mark name={lookup("user", params[p.name] as number) ?? ""} />
    {/if}
    <span class="plabel">{colLabel(p.name)}</span>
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
      {#if range}
        <Popover.Root bind:open={opened}>
          <Popover.Trigger class="param period" aria-label={t("ui.period")}>
            <Icon name="calendar" /><span class="num">{[params[a.name], params[b.name]].map((d) => (typeof d === "string" ? fmtDate(d) : "…")).join(" – ")}</span><Icon name="dropdown" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content class="popover period-menu" align="start" sideOffset={4}>
              {#each items.slice(0, -1) as it (it.value)}
                <button type="button" class="menu-item" onclick={() => (choose(a, b, it.value), (opened = false))}>
                  <span class="check">{#if it.value === k}<Icon name="selected" />{/if}</span>{it.label}
                </button>
              {/each}
              <div class="menu-sep"></div>
              <div class="period-fields">{@render field(a)}{@render field(b)}</div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      {:else}
        <Segmented label={t("ui.period")} {items} value={editing ? "custom" : k} onchange={(v) => choose(a, b, v)} />
        {#if editing || k === "custom"}{@render field(a)}{@render field(b)}{/if}
      {/if}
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
    background: transparent;
    color: var(--text-muted);
    font-weight: var(--fw-button);
    letter-spacing: var(--tracking-button);
  }
  /* A chip's label introduces its value. */
  :global([data-form-filters="chips"]) .params :global(.param > span:first-child:not(:only-child, .person))::after {
    content: " :";
  }
  /* A param that is a person, wherever a screen shows it (labelled `.param.who`), shows their mark in the filters form
     `chips` only: there it is a chip of their mark and name. */
  :global(:root:not([data-form-filters="chips"]) label.param.who > .person) {
    display: none;
  }
  :global(:root[data-form-filters="chips"] label.param.who) {
    width: auto;
    height: var(--h-compact);
    gap: var(--s-2);
    padding: 0 var(--s-2) 0 var(--s-1);
    border: var(--bw) solid var(--border);
    border-radius: var(--r-badge);
    font-weight: var(--fw-button);
  }
  :global(:root[data-form-filters="chips"] label.param.who > .plabel) {
    display: none;
  }
  :global(:root[data-form-filters="chips"] label.param.who .input) {
    width: auto;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }
  /* period: range: one chip, the calendar, the period's dates and the list mark; it opens the periods to date over
     the two dates. */
  .params :global(.param.period) {
    gap: var(--s-4);
    padding: 0 var(--s-4);
    cursor: pointer;
  }
  .params :global(.param.period > svg:first-child) {
    width: var(--icon-sm);
    height: var(--icon-sm);
    color: var(--accent);
  }
  :global(.period-menu) {
    width: 300px;
  }
  :global(.period-menu .menu-item) {
    width: 100%;
    border: 0;
    background: none;
    text-align: left;
  }
  :global(.period-menu .menu-item:hover) {
    background: var(--hover);
  }
  :global(.period-fields) {
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    padding: var(--s-4);
  }
  :global(.period-fields .param) {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr);
    align-items: center;
    gap: var(--s-4);
    color: var(--text-muted);
  }
  /* filters: chips: the bar's buttons (views, clearing the filters) are chips too, their icon in the accent. */
  :global([data-form-filters="chips"]) .params :global(.btn[data-variant="subtle"]:not(.icon-btn)) {
    height: var(--h-compact);
    padding: 0 var(--s-5) 0 var(--s-4);
    border-color: var(--border);
    border-radius: var(--r-badge);
    color: var(--text-muted);
    font-weight: var(--fw-button);
  }
  :global([data-form-filters="chips"]) .params :global(.btn[data-variant="subtle"]:not(.icon-btn) svg:first-child) {
    width: var(--icon-sm);
    height: var(--icon-sm);
    color: var(--accent);
  }
  :global([data-form-filters="chips"]) .params :global(.btn[data-variant="subtle"]:not(.icon-btn) .label svg) {
    display: none;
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
