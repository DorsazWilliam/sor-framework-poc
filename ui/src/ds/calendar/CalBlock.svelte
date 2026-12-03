<script lang="ts">
  import Icon from "../Icon.svelte";
  import { fmtTime } from "../format";
  import { look } from "../look.svelte";
  import type { CalBlock } from "./calendar";

  // An activity in the week, in the look's `calBlock` form: tinted with a bar on its left (`bar`), translucent with a
  // coloured edge and ink (`edge`), a tonal chip (`chip`), or a neutral card with its project's dot (`card`). To validate:
  // the form's open anatomy (dashed and hatched, striped, outlined with a pending mark, an open card with the accent
  // dot). Its place: its start and length in the day, its lane among overlapping blocks.
  let {
    b,
    lane = 0,
    lanes = 1,
    selected = false,
    origin = false,
    ghost = false,
    toValidate,
    onpointerdown,
  }: {
    b: CalBlock;
    lane?: number;
    lanes?: number;
    selected?: boolean;
    origin?: boolean;
    ghost?: boolean;
    toValidate: string;
    onpointerdown?: (e: PointerEvent, edge: boolean) => void;
  } = $props();

  const form = $derived(look.form.calBlock);
  const span = $derived(`${fmtTime(b.start)}${form === "card" ? "–" : " – "}${fmtTime(b.start + b.dur)}`);
  const hue = $derived(b.person ? `var(--cal-person-${b.person.hue})` : `var(--cal-hue-${b.hue})`);
  const title = $derived([b.title, `${fmtTime(b.start)} – ${fmtTime(b.start + b.dur)}`, b.sub, b.reasons.join(", ") || b.why].filter(Boolean).join("\n"));
</script>

<div
  class="block"
  class:selected
  class:origin
  class:ghost
  class:movable={b.movable}
  data-key={b.key}
  data-state={b.state}
  data-status={b.status || undefined}
  data-saved={b.saved || undefined}
  data-by={b.person ? "person" : "project"}
  style:--hue={hue}
  style:--start={b.start}
  style:--dur={b.dur}
  style:--lane={lane}
  style:--lanes={lanes}
  style:--split={lanes > 1 ? 1 : 0}
  role="button"
  tabindex={ghost ? -1 : 0}
  aria-label={title}
  {title}
  onpointerdown={(e) => onpointerdown?.(e, (e.target as Element).classList.contains("grip"))}
>
  {#if form === "bar"}<span class="bar"></span>{/if}
  {#if b.person}
    <b class="who">{b.person.initials}</b>
    <span class="line">{b.title}</span>
    {#if form === "bar"}<span class="line sub">{fmtTime(b.start)}</span>{/if}
  {:else if form === "edge"}
    <span class="line time">{fmtTime(b.start)}{#if b.state === "open"} · {toValidate}{/if}</span>
    <b class="title">{b.title}{#if b.state === "validated"}<span class="tick"><Icon name="checked" /></span>{/if}</b>
    <span class="line sub">{b.sub}</span>
  {:else if form === "chip"}
    <b class="title">{#if b.state === "open"}<Icon name="to-validate" />{/if}<span>{b.title}</span></b>
    <span class="line sub">{span}</span>
    <span class="line sub">{b.sub}</span>
  {:else if form === "card"}
    <span class="line sub">{span}</span>
    <b class="title">{b.title}</b>
    <span class="line sub"><i class="dot"></i>{b.sub}</span>
  {:else}
    <b class="title">{b.title}</b>
    <span class="line sub">{span}</span>
    <span class="line sub">{b.sub}</span>
  {/if}
  {#if !b.person && b.state === "validated" && form !== "edge"}<span class="mark"><Icon name="validated" /></span>{/if}
  {#if b.state === "open" && form === "card"}<span class="mark"><i class="pending"></i></span>{/if}
  {#if b.person && form !== "chip"}<span class="mark">{#if b.state === "validated"}<Icon name="checked" />{:else if b.state === "open"}<i class="pending"></i>{/if}</span>{/if}
  {#if b.status}
    <span class="status" title={b.status === "refused" ? b.reasons.join(", ") : undefined}>
      {#if b.status === "saving"}<i class="saving"></i>{:else if b.status === "saved"}{#key b.saved}<span class="ok"><Icon name="saved" /></span>{/key}{:else}<span class="ko"><Icon name="error" /></span>{/if}
    </span>
  {/if}
  {#if b.movable && !ghost}<span class="grip"></span>{/if}
</div>

<style>
  /* Place: the hour's height from the look; lanes share the column inside its insets. */
  .block {
    position: absolute;
    top: calc(var(--start) * var(--h-cal-hour) / 60 + var(--cal-block-gap));
    height: calc(var(--dur) * var(--h-cal-hour) / 60 - 2 * var(--cal-block-gap));
    left: calc(var(--cal-inset-l) + (100% - var(--cal-inset-l) - var(--cal-inset-r)) * var(--lane) / var(--lanes));
    width: calc((100% - var(--cal-inset-l) - var(--cal-inset-r)) / var(--lanes) - var(--split) * var(--cal-lane-gap));
    display: flex;
    flex-direction: column;
    padding: var(--pad-cal-block);
    overflow: hidden;
    border-radius: var(--r-cal-block);
    background: color-mix(in srgb, var(--hue) var(--cal-tint), var(--cal-tint-base));
    color: color-mix(in srgb, var(--hue) var(--cal-ink), var(--cal-ink-base));
    font-size: var(--fs-cal-block);
    line-height: var(--lh-cal-block);
    letter-spacing: var(--tracking-cal-block);
    outline: none;
    cursor: default;
    user-select: none;
    transition: box-shadow var(--dur) var(--ease);
  }
  .block[data-by="person"] {
    background: color-mix(in srgb, var(--hue) var(--cal-tint-person), var(--cal-tint-base));
    color: color-mix(in srgb, var(--hue) var(--cal-ink-person), var(--cal-ink-base));
  }
  .block.movable {
    cursor: grab;
  }
  .block:focus-visible {
    box-shadow: 0 0 0 var(--focus-w) var(--focus-ring);
  }
  .title,
  .who {
    display: flex;
    align-items: center;
    gap: var(--s-1);
    min-width: 0;
    padding-right: var(--cal-mark-room);
    overflow: hidden;
    font-size: var(--fs-cal-title);
    font-weight: var(--fw-cal-title);
    white-space: nowrap;
  }
  .title > span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .title :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .line {
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .sub {
    color: var(--cal-sub);
    opacity: var(--cal-sub-opacity);
  }
  .mark {
    position: absolute;
    top: var(--cal-mark-top);
    right: var(--cal-mark-right);
    display: flex;
    color: color-mix(in srgb, var(--hue) var(--cal-mark-mix), var(--cal-mark));
  }
  .mark :global(svg) {
    width: var(--icon-cal-mark);
    height: var(--icon-cal-mark);
  }
  .pending {
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: var(--accent);
  }
  .dot {
    display: inline-block;
    width: var(--dot);
    height: var(--dot);
    margin-right: var(--s-3);
    border-radius: 50%;
    background: var(--hue);
    vertical-align: middle;
  }
  /* The bottom edge resizes. */
  .grip {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: var(--h-cal-grip);
    cursor: ns-resize;
  }
  .status {
    position: absolute;
    right: var(--cal-mark-right);
    bottom: var(--cal-mark-top);
    display: flex;
  }
  .saving {
    width: var(--dot);
    height: var(--dot);
    border-radius: 50%;
    background: var(--accent);
    animation: pulse var(--dur-pulse) var(--ease-in-out) infinite alternate;
  }
  .ok {
    display: flex;
    color: var(--positive);
    animation: fade var(--t-saved) var(--ease-in) forwards;
  }
  .ko {
    display: flex;
    color: var(--negative);
  }
  .status :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
  }
  .block[data-status="refused"] {
    box-shadow: inset 0 0 0 var(--w-flag) var(--negative);
  }
  .block.origin {
    opacity: var(--cal-origin-opacity);
  }
  .block.ghost {
    z-index: 9;
    box-shadow: var(--shadow-overlay);
    pointer-events: none;
  }
  .block.selected {
    z-index: 8;
    box-shadow: var(--cal-selected-ring);
  }

  /* bar: a tinted block with its hue's bar on the left and a hairline ring; to validate: the surface, a dashed border
     in the hue and a hatched bar. */
  .bar {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: var(--w-cal-bar);
    background: var(--hue);
  }
  :global([data-form-calblock="bar"]) .block {
    box-shadow: inset 0 0 0 var(--bw) color-mix(in srgb, var(--hue) var(--cal-ring), transparent);
  }
  :global([data-form-calblock="bar"]) .block:hover {
    background: color-mix(in srgb, var(--hue) calc(var(--cal-tint) + var(--cal-hover)), var(--cal-tint-base));
    box-shadow: inset 0 0 0 var(--bw) var(--hue);
  }
  :global([data-form-calblock="bar"]) .block[data-state="open"] {
    border: var(--bw) dashed var(--hue);
    background: var(--cal-open-fill);
    box-shadow: none;
  }
  :global([data-form-calblock="bar"]) .block[data-state="open"] .bar {
    background: repeating-linear-gradient(135deg, var(--hue) 0 var(--cal-hatch), transparent var(--cal-hatch) calc(2 * var(--cal-hatch)));
  }

  /* edge: translucent, a coloured edge, the text in the hue's ink; to validate: stripes and a dotted edge. Selected:
     filled with the hue. */
  :global([data-form-calblock="edge"]) .block {
    border-left: var(--w-cal-bar) solid var(--hue);
  }
  :global([data-form-calblock="edge"]) .block:hover {
    background: color-mix(in srgb, var(--hue) calc(var(--cal-tint) + var(--cal-hover)), var(--cal-tint-base));
    box-shadow: 0 0 0 var(--bw) var(--hue);
  }
  :global([data-form-calblock="edge"]) .block[data-state="open"] {
    border-left-style: dotted;
    background: repeating-linear-gradient(
      135deg,
      color-mix(in srgb, var(--hue) var(--cal-tint), transparent) 0 var(--cal-hatch),
      color-mix(in srgb, var(--hue) calc(var(--cal-tint) / 2.6), transparent) var(--cal-hatch) calc(2 * var(--cal-hatch))
    );
  }
  :global([data-form-calblock="edge"]) .block.selected {
    background: color-mix(in srgb, var(--hue) var(--cal-selected-mix), var(--cal-selected-base));
    color: var(--cal-selected-text);
    box-shadow: none;
  }
  :global([data-form-calblock="edge"]) .time {
    opacity: var(--cal-sub-opacity);
  }
  .tick {
    display: inline-flex;
    margin-left: var(--s-2);
    font-weight: normal;
  }

  /* chip: a tonal container; to validate: outlined in the hue's line colour, a pending mark before the task. Hover: the
     state layer and an elevation. */
  :global([data-form-calblock="chip"]) .block[data-state="open"] {
    background: var(--cal-open-fill);
    color: color-mix(in srgb, var(--hue) var(--cal-line), var(--cal-line-base));
    box-shadow: inset 0 0 0 var(--bw-cal-open) color-mix(in srgb, var(--hue) var(--cal-line), var(--cal-line-base));
  }
  :global([data-form-calblock="chip"]) .block:hover {
    box-shadow: var(--shadow-cal-hover);
  }
  :global([data-form-calblock="chip"]) .block::after {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--text);
    opacity: 0;
    pointer-events: none;
  }
  :global([data-form-calblock="chip"]) .block:hover::after {
    opacity: var(--cal-state-layer);
  }

  /* card: neutral, filled when settled, an open card on a rule when to validate; colour only in the project's dot (and
     the people's pastels when several are shown). Hover: an ink ring. */
  :global([data-form-calblock="card"]) .block[data-state="open"] {
    border: var(--bw) solid var(--border);
    background: var(--cal-open-fill);
  }
  :global([data-form-calblock="card"]) .block[data-by="person"][data-state="open"] {
    border: var(--bw) dashed color-mix(in srgb, var(--hue) var(--cal-ink-person), var(--cal-ink-base));
  }
  :global([data-form-calblock="card"]) .block:hover {
    box-shadow: 0 0 0 var(--bw) var(--text);
  }
  :global([data-form-calblock="card"]) .block.selected {
    box-shadow: var(--cal-selected-ring);
  }

  @keyframes pulse {
    to {
      opacity: 0.3;
    }
  }
  @keyframes fade {
    70% {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
</style>
