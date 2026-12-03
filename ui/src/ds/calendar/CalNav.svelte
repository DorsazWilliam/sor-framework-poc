<script lang="ts">
  import Button from "../Button.svelte";
  import Icon from "../Icon.svelte";
  import IconButton from "../IconButton.svelte";
  import Menu from "../Menu.svelte";
  import Select from "../Select.svelte";
  import { look } from "../look.svelte";
  import { initials } from "../mark";
  import type { Item } from "../types";

  // The calendar's period bar, in the look's `calNav` form: today, the arrows, the period, the person, the views
  // (`bar`); the month as a large title with the week, the person, the arrows around today (`title`); today outlined,
  // the arrows, the large month, the person as a chip and the view as a menu (`row`); the arrows, today, "for" the
  // person written as a link, the views (`inline`). The person picked is the one entries are made for.
  let {
    title,
    month,
    sub,
    view,
    views,
    people,
    person,
    who,
    labels,
    onview,
    onprev,
    onnext,
    ontoday,
    onperson,
  }: {
    title: string;
    month: string;
    sub: string;
    view: string;
    views: Item[];
    people: Item[];
    person: string;
    who: string;
    labels: { today: string; prev: string; next: string; person: string; view: string };
    onview: (v: string) => void;
    onprev: () => void;
    onnext: () => void;
    ontoday: () => void;
    onperson: (v: string) => void;
  } = $props();

  const form = $derived(look.form.calNav);
  const name = $derived(people.find((p) => p.value === person)?.label ?? "");
  const shown = $derived(who || name);
  const menu = $derived(people.map((p) => ({ label: p.label, checked: p.value === person, onselect: () => onperson(p.value) })));
  const viewMenu = $derived(views.map((v) => ({ label: v.label, checked: v.value === view, onselect: () => onview(v.value) })));
  const viewLabel = $derived(views.find((v) => v.value === view)?.label ?? "");
</script>

{#snippet seg()}
  <div class="seg" role="radiogroup" aria-label={labels.view}>
    {#each views as v (v.value)}
      <button type="button" role="radio" aria-checked={v.value === view} onclick={() => onview(v.value)}><Icon name="selected" />{v.label}</button>
    {/each}
  </div>
{/snippet}
{#snippet arrows()}
  <IconButton icon="previous" label={labels.prev} onclick={onprev} />
  <IconButton icon="next" label={labels.next} onclick={onnext} />
{/snippet}
{#snippet pick()}
  {#if people.length > 1}
    <span class="muted plabel">{labels.person}</span>
    <span class="who"><Select items={people} value={person} shown={who} onValueChange={onperson} /></span>
  {/if}
{/snippet}

<div class="calnav" data-form={form}>
  {#if form === "title"}
    <h2 class="big">{month}</h2>
    <span class="muted sub">{sub}</span>
    <span class="spacer"></span>
    {@render pick()}
    <IconButton icon="previous" label={labels.prev} onclick={onprev} />
    <Button onclick={ontoday}>{labels.today}</Button>
    <IconButton icon="next" label={labels.next} onclick={onnext} />
    {@render seg()}
  {:else if form === "row"}
    <Button onclick={ontoday}>{labels.today}</Button>
    {@render arrows()}
    <h2 class="big">{month}</h2>
    <span class="muted sub">{sub}</span>
    <span class="spacer"></span>
    {#if people.length > 1}
      <Menu items={menu} align="end">
        {#snippet trigger(props)}<button {...props} type="button" class="chip"><span class="avatar">{initials(name)}</span>{shown}<Icon name="dropdown" /></button>{/snippet}
      </Menu>
    {/if}
    <Menu items={viewMenu} align="end">
      {#snippet trigger(props)}<button {...props} type="button" class="chip">{viewLabel}<Icon name="dropdown" /></button>{/snippet}
    </Menu>
  {:else if form === "inline"}
    {@render arrows()}
    <Button onclick={ontoday}>{labels.today}</Button>
    {#if people.length > 1}
      <span class="muted plabel">{labels.person}</span>
      <Menu items={menu} align="start">
        {#snippet trigger(props)}<button {...props} type="button" class="link">{shown}</button>{/snippet}
      </Menu>
    {/if}
    {@render seg()}
  {:else}
    <Button icon="calendar" onclick={ontoday}>{labels.today}</Button>
    {@render arrows()}
    <b class="range">{title}</b>
    {@render pick()}
    <span class="spacer"></span>
    {@render seg()}
  {/if}
</div>

<style>
  .calnav {
    font-variant-numeric: tabular-nums;
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: var(--h-cal-nav);
    padding: var(--pad-cal-nav);
    border-bottom: var(--cal-nav-rule);
    background: var(--cal-nav-fill);
    white-space: nowrap;
  }
  .calnav[data-form="inline"] {
    min-height: 0;
    padding: 0;
    border: 0;
    background: transparent;
  }
  .spacer {
    flex: 1;
  }
  .range {
    margin: 0 var(--s-6) 0 var(--s-4);
    font-size: var(--fs-section);
    font-weight: var(--fw-semibold);
  }
  .plabel {
    margin-left: var(--s-4);
  }
  .who {
    display: inline-flex;
    width: var(--w-cal-person-pick);
  }
  .who > :global(*) {
    flex: 1;
  }
  .big {
    margin: 0 var(--s-3) 0 var(--s-4);
    font-size: var(--fs-cal-heading);
    font-weight: var(--fw-cal-heading);
    letter-spacing: var(--tracking-title);
  }
  .sub {
    margin-top: var(--s-3);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--s-4);
    height: var(--h-cal-chip);
    margin-left: var(--s-4);
    padding: var(--pad-cal-chip);
    border: var(--bw) solid var(--border-strong);
    border-radius: var(--h-cal-chip);
    background: transparent;
    color: var(--text);
    font: inherit;
    font-weight: var(--fw-button);
    cursor: pointer;
  }
  .chip :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
    color: var(--text-muted);
  }
  .avatar {
    display: grid;
    place-items: center;
    width: var(--h-avatar);
    height: var(--h-avatar);
    border-radius: 50%;
    background: var(--me-fill);
    color: var(--me-text);
    font-size: var(--fs-person);
  }
  .link {
    padding: 0;
    border: 0;
    border-bottom: var(--bw) dashed var(--text-disabled);
    background: transparent;
    color: var(--text);
    font: inherit;
    font-weight: var(--fw-button);
    cursor: pointer;
  }
  .seg {
    display: flex;
    margin-left: var(--s-4);
    padding: var(--seg-pad);
    border: var(--bw) solid var(--seg-rule);
    border-radius: var(--r-button);
    background: var(--seg-fill);
    overflow: var(--seg-clip);
  }
  /* The segments fill the control height inside the group's padding and border; the chosen one is raised, or filled
     and checked, as the look says. */
  .seg button {
    min-width: var(--w-seg);
    height: calc(var(--h-control) - 2 * var(--seg-pad) - 2 * var(--bw));
    padding: 0 var(--s-5);
    border: 0;
    border-radius: var(--r-seg);
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
  }
  .seg button + button {
    border-left: var(--seg-divider);
  }
  .seg button :global(svg) {
    display: none;
    width: var(--icon-sm);
    height: var(--icon-sm);
    margin-right: var(--s-3);
    vertical-align: middle;
  }
  .seg button[aria-checked="true"] :global(svg) {
    display: var(--seg-check);
  }
  .seg button[aria-checked="true"] {
    background: var(--seg-on);
    color: var(--seg-on-text);
    font-weight: var(--fw-semibold);
    box-shadow: var(--seg-on-ring);
  }
</style>
