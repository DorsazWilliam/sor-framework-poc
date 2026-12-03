<script lang="ts">
  import type { Snippet } from "svelte";
  import Button from "../Button.svelte";
  import Icon from "../Icon.svelte";
  import Menu from "../Menu.svelte";
  import { fmtDuration } from "../format";
  import { look } from "../look.svelte";
  import MiniMonth from "./MiniMonth.svelte";
  import Primary, { type PrimaryAction } from "../Primary.svelte";
  import type { CalLabels, CalPerson, CalSummary } from "./calendar";

  // The calendar's pane, in the look's `calPane` form: a mini month on top, the people, the sums at its foot (`side`);
  // the people, the sums, the mini month at its foot (`people`); the screen's primary action when the look floats it
  // (`primary` form `fab`), the mini month, the people, the sums in a card (`drawer`); or a margin on the right: the period's total in large figures over a hairline that fills,
  // the balance, the hours by project, the people, what is left to validate and the command that validates it (`margin`).
  // A person is shown or hidden by their box, chosen (the one entries are made for) by their name. In `side` the people
  // fold under their heading's chevron.
  let {
    people,
    others,
    summary,
    labels,
    anchor,
    today,
    marked,
    nav,
    legend,
    onpick,
    ontoggle,
    onchoose,
    onadd,
    primary,
    onvalidate,
  }: {
    people: CalPerson[];
    others: { id: number; name: string }[];
    summary: CalSummary;
    labels: CalLabels;
    anchor: string;
    today: string;
    marked: (iso: string) => boolean;
    nav: { prev: string; next: string };
    legend?: Snippet;
    onpick: (iso: string) => void;
    ontoggle: (id: number) => void;
    onchoose: (id: number) => void;
    onadd: (id: number) => void;
    primary?: PrimaryAction;
    onvalidate?: () => void;
  } = $props();

  const form = $derived(look.form.calPane);
  const balance = $derived(summary.done - summary.due);
  const max = $derived(Math.max(1, ...summary.projects.map((p) => p.min)));
  const multi = $derived(people.filter((p) => p.shown).length > 1);
  let folded = $state(false);
</script>

{#snippet mini()}
  <MiniMonth {anchor} {today} {marked} {onpick} prev={nav.prev} next={nav.next} />
{/snippet}

{#snippet persons()}
  <div class="section">
    {#if form === "side"}
      <button type="button" class="fold" aria-expanded={!folded} onclick={() => (folded = !folded)}><Icon name={folded ? "group-closed" : "group-open"} />{labels.people}</button>
    {:else}
      <span>{labels.people}</span>
    {/if}
    {#if form === "drawer"}
      <Menu items={others.map((o) => ({ label: o.name, onselect: () => onadd(o.id) }))}>
        {#snippet trigger(props)}<button {...props} type="button" class="btn icon-btn" data-variant="subtle" aria-label={labels.addPerson} title={labels.addPerson}><Icon name="create" /></button>{/snippet}
      </Menu>
    {/if}
  </div>
  {#if !folded}
  <ul class="people">
    {#each people as p (p.id)}
      <li class:chosen={p.chosen} style:--hue="var(--cal-person-{p.hue})">
        <button type="button" class="box" role="checkbox" aria-checked={p.shown} aria-label={p.name} disabled={p.chosen} onclick={() => ontoggle(p.id)}>
          {#if p.shown}<Icon name="checked" />{/if}
        </button>
        {#if form === "margin"}<span class="ini">{p.initials}</span>{/if}
        <button type="button" class="name" onclick={() => onchoose(p.id)}>{p.name}</button>
        {#if form === "margin" && p.shown}<span class="muted">{fmtDuration(p.done)}</span>{/if}
      </li>
    {/each}
  </ul>
  {#if form !== "drawer" && others.length}
    <Menu items={others.map((o) => ({ label: o.name, onselect: () => onadd(o.id) }))} align="start">
      {#snippet trigger(props)}<button {...props} type="button" class="add"><Icon name="create" />{labels.addPerson}</button>{/snippet}
    </Menu>
  {/if}
  {/if}
{/snippet}

{#snippet sums()}
  <div class="sums">
    <div class="row"><span>{form === "people" ? labels.doneDue : summary.period}</span><b>{fmtDuration(summary.done)} / {fmtDuration(summary.due)}</b></div>
    <div class="row"><span>{labels.balance}</span><b class:neg={balance < 0}>{balance > 0 ? "+" : ""}{fmtDuration(balance)}</b></div>
    <div class="row"><span>{labels.toValidate}</span><b class="open" class:none={!summary.open}>{form === "people" ? summary.open : labels.activities(summary.open)}</b></div>
  </div>
{/snippet}

{#snippet projects()}
  {#if summary.projects.length}
    <div class="section">{labels.byProject}</div>
    <ul class="projects">
      {#each summary.projects as p, i (i)}
        <li style:--hue="var(--cal-hue-{p.hue})" style:--share="{(100 * p.min) / max}%">
          <i class="dot"></i><span class="label" title={p.title}>{p.label}</span><span class="tn">{fmtDuration(p.min)}</span>
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

<aside class="pane" data-form={form}>
  {#if form === "margin"}
    <div class="period">{summary.period}</div>
    <div class="total"><span class="big">{fmtDuration(summary.done)}</span> / {fmtDuration(summary.due)}</div>
    <div class="hair"><span style:width="{summary.due ? Math.min(100, (100 * summary.done) / summary.due) : 0}%"></span></div>
    <div class="balance">{labels.balance} <b class:neg={balance < 0}>{balance > 0 ? "+" : ""}{fmtDuration(balance)}</b></div>
    {#if !multi}{@render projects()}{/if}
    {@render persons()}
    <div class="section">{labels.toValidate}</div>
    <p class="open-line"><b>{labels.activities(summary.open)}</b> <span class="muted">{summary.openDays}</span></p>
    {#if onvalidate}<span class="validate"><Button icon="checked" onclick={onvalidate} disabled={!summary.open}>{labels.validateWeek}</Button></span>{/if}
    {#if legend}<div class="foot legend">{@render legend()}</div>{/if}
  {:else if form === "people"}
    {@render persons()}
    <div class="section">{summary.period}</div>
    {@render sums()}
    {@render projects()}
    <div class="foot">{@render mini()}</div>
  {:else if form === "drawer"}
    {#if primary}<span class="fab"><Primary place="fab" action={primary} /></span>{/if}
    {@render mini()}
    {@render persons()}
    {@render projects()}
    <div class="foot card">{@render sums()}</div>
  {:else}
    {@render mini()}
    {@render persons()}
    {@render projects()}
    <div class="foot rule">{@render sums()}</div>
  {/if}
</aside>

<style>
  .pane {
    display: flex;
    flex-direction: column;
    flex: none;
    width: var(--w-cal-pane);
    min-height: 0;
    padding: var(--pad-cal-pane);
    overflow-y: auto;
    border-right: var(--cal-pane-rule);
    background: var(--cal-pane-fill);
  }
  .pane > :global(*) {
    flex-shrink: 0;
  }
  .pane[data-form="margin"] {
    order: 9;
    border-right: 0;
  }
  .section {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: var(--h-cal-section);
    margin: var(--cal-section-gap) 0 var(--s-2);
    padding: var(--pad-cal-section);
    color: var(--cal-section-text);
    font-size: var(--fs-cal-section);
    font-weight: var(--fw-cal-section);
  }
  .pane > .section:first-child {
    margin-top: 0;
  }
  .fold {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .fold :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .people,
  .projects {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .people li {
    display: flex;
    align-items: center;
    gap: var(--cal-person-gap);
    height: var(--h-cal-person);
    padding: var(--pad-cal-person);
    border-radius: var(--r-cal-person);
  }
  .people li.chosen {
    background: var(--cal-chosen);
    font-weight: var(--fw-cal-chosen);
  }
  .box {
    display: grid;
    place-items: center;
    flex: none;
    width: var(--checkbox);
    height: var(--checkbox);
    padding: 0;
    border: var(--bw-check) solid var(--hue);
    border-radius: var(--r-check);
    background: transparent;
    color: var(--text-on-accent);
    cursor: pointer;
  }
  .box[aria-checked="true"] {
    background: var(--hue);
  }
  .box:disabled {
    cursor: default;
  }
  .box :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .ini {
    display: grid;
    place-items: center;
    flex: none;
    width: var(--w-person);
    height: var(--w-person);
    border-radius: 50%;
    background: color-mix(in srgb, var(--hue) var(--cal-tint-person), var(--cal-tint-base));
    color: color-mix(in srgb, var(--hue) var(--cal-ink-person), var(--cal-ink-base));
    font-size: var(--fs-person);
    font-weight: var(--fw-title);
  }
  .name {
    flex: 1;
    min-width: 0;
    padding: 0;
    overflow: hidden;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
  }
  .add {
    display: flex;
    align-items: center;
    gap: var(--cal-person-gap);
    height: var(--h-cal-person);
    padding: var(--pad-cal-person);
    border: 0;
    background: transparent;
    color: var(--cal-add);
    font: inherit;
    cursor: pointer;
  }
  .add :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .sums {
    font-size: var(--fs-cal-sums-pane);
    line-height: var(--lh-cal-sums);
    color: var(--text-muted);
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: var(--s-4);
  }
  .row b {
    color: var(--text);
    font-weight: var(--fw-cal-sum);
  }
  .row b.open {
    color: var(--cal-open-text);
  }
  .row b.open.none {
    color: var(--text);
  }
  .neg,
  .row b.neg {
    color: var(--negative);
  }
  .projects li {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--s-3);
    height: var(--h-cal-project);
    border-bottom: var(--cal-project-rule);
    font-size: var(--fs-cal-project);
  }
  .projects li::after {
    content: "";
    position: absolute;
    left: 0;
    bottom: calc(-1 * var(--bw));
    width: var(--share);
    height: var(--h-cal-project-bar);
    background: var(--cal-project-bar);
  }
  .projects .label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .projects .tn {
    color: var(--text-muted);
  }
  .dot {
    flex: none;
    width: var(--dot-cal-key);
    height: var(--dot-cal-key);
    border-radius: var(--r-cal-key);
    background: var(--hue);
  }
  .foot {
    margin-top: auto;
    padding-top: var(--s-5);
  }
  .foot.rule {
    border-top: var(--bw) solid var(--border);
  }
  /* The sums card stays in view at the pane's foot while what is above it scrolls. */
  .foot.card {
    position: sticky;
    bottom: 0;
    padding: var(--pad-cal-sums-card);
    border-radius: var(--r-cal-sums-card);
    background: var(--cal-sums-card);
  }
  .fab {
    align-self: flex-start;
    margin-bottom: var(--s-6);
  }
  .fab:empty {
    display: none;
  }
  /* margin */
  .period {
    color: var(--text-disabled);
    font-size: var(--fs-caption);
    font-weight: var(--fw-cal-section);
  }
  .total {
    margin-top: var(--s-2);
    color: var(--text-muted);
    font-size: var(--fs-total);
  }
  .total .big {
    color: var(--text);
    font-size: var(--fs-cal-total);
    font-weight: var(--fw-cal-total);
    letter-spacing: var(--tracking-cal-day);
  }
  .hair {
    position: relative;
    height: var(--bw);
    margin: var(--s-4) 0 var(--s-2);
    background: var(--border);
  }
  .hair span {
    position: absolute;
    left: 0;
    top: calc(var(--bw) / -2);
    height: var(--w-mark);
    background: var(--text);
  }
  .balance {
    color: var(--text-muted);
    font-size: var(--fs-caption);
  }
  .balance b {
    font-weight: var(--fw-semibold);
  }
  .open-line {
    margin: 0;
  }
  .open-line b {
    font-weight: var(--fw-semibold);
  }
  .validate {
    margin-top: var(--s-5);
  }
  .legend {
    padding-bottom: var(--s-7);
  }
  .legend :global(.legend) {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: flex-start;
    height: auto;
  }
  .legend :global(.key) {
    white-space: normal;
  }
</style>
