<script lang="ts">
  import type { Line } from "./store.svelte";
  import { allowedTasks, billing, folderItems, taskLabel } from "./store.svelte";
  import Combobox from "../ds/Combobox.svelte";
  import DurationInput from "../ds/DurationInput.svelte";
  import Input from "../ds/Input.svelte";
  import TimeInput from "../ds/TimeInput.svelte";
  import Icon from "../ds/Icon.svelte";
  import { lookup } from "../app/lookups.svelte";
  import { command, table } from "../app/session.svelte";
  import { evaluate } from "../screen/commands";
  import { fmtDuration, fmtMoney, fmtTime } from "../ds/format";
  import { t } from "../labels/i18n.svelte";

  // One activity line: inputs when the row is editable, text otherwise (the row itself takes focus).
  let {
    line,
    start,
    active,
    alt = false,
    onleave,
  }: { line: Line; start: number; active: boolean; alt?: boolean; onleave: (l: Line) => void } = $props();

  const r = $derived(line.row ?? {});
  const edit = $derived(line.row ? evaluate(command("activity.update")!, [line.row]) : evaluate(command("activity.create")!, []));
  const d = $derived(line.draft);
  const end = $derived(d.duration_min == null ? "" : fmtTime(Math.min(1440, (d.start_tod ?? start) + d.duration_min)));
  const sometimes = $derived(billing(d.task_id) === "sometimes");
  // The column that says what a line is about (in a look's weight), and the free text (in its colour).
  const subject = (col: string) => table("activity")?.subject === col;
  const folder = $derived(d.folder_id == null ? "" : (lookup("folder", d.folder_id) ?? ""));
  const states = $derived(
    (
      [
        [!!r.to_validate && r.not_validated !== false, "to-validate", "warning", "to_validate"],
        [r.is_validated === true, "validated", "positive", "validated"],
        [r.not_invoiced === false, "invoiced", "accent", "invoiced"],
        [r.not_locked === false, "locked", "muted", "locked"],
      ] as const
    ).filter(([on]) => on),
  );
  const num = (v: unknown, f: (n: number) => string) => (v == null ? "" : f(v as number));
</script>

<div
  class="line"
  class:alt
  class:ro={!edit.enabled}
  class:refused={line.status === "refused"}
  data-uid={line.uid}
  data-row={line.id ?? "new"}
  data-saved={line.saved}
  tabindex={edit.enabled ? undefined : 0}
  role="row"
  title={edit.enabled ? undefined : t("ui.read_only", { reasons: edit.reasons.join(", ") })}
  onfocusout={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && onleave(line)}
>
  <div class="c ind" title={line.status === "refused" ? t("ui.entry.refused", { list: line.reasons.join(", ") }) : line.status ? t(`ui.entry.${line.status}`) : undefined}>
    {#if line.status === "saving"}
      <span class="dot"></span>
    {:else if line.status === "saved"}
      {#key line.saved}<span class="ok"><Icon name="saved" /></span>{/key}
    {:else if line.status === "refused"}
      <span class="ko"><Icon name="error" /></span>
    {/if}
  </div>
  {#key line.rev}
    {#if edit.enabled}
      <div class="c" data-col="start_tod"><span class="flabel">{t("c.start_tod")}</span><TimeInput bind:value={line.draft.start_tod} placeholder={fmtTime(start)} aria-label={t("c.start_tod")} /></div>
      <div class="c" data-col="duration_min"><span class="flabel">{t("c.duration_min")}</span><DurationInput bind:value={line.draft.duration_min} aria-label={t("c.duration_min")} /></div>
      <div class="c num end">{end}</div>
      <div class="c" data-col="folder_id" title={folder}>
        <span class="flabel">{t("c.folder_id")}</span>
        <Combobox
          items={folderItems()}
          value={d.folder_id == null ? null : String(d.folder_id)}
          label={folder}
          placeholder={line.fresh ? t("c.folder_id") : ""}
          onValueChange={(v) => (line.draft.folder_id = v == null ? null : +v)}
        />
      </div>
      <div class="c" class:subject={subject("task_id")} data-col="task_id" title={taskLabel(d.task_id)}>
        <span class="flabel">{t("c.task_id")}</span>
        <Combobox
          items={active ? allowedTasks(d.folder_id) : []}
          value={d.task_id == null ? null : String(d.task_id)}
          label={taskLabel(d.task_id)}
          placeholder={line.fresh ? t("c.task_id") : ""}
          onValueChange={(v) => (line.draft.task_id = v == null ? null : +v)}
        />
      </div>
      {#if sometimes}
        <div class="c" data-col="billed_min">
          <span class="flabel">{t("c.billed_min")}</span>
          <DurationInput bind:value={line.draft.billed_min} placeholder={num(d.duration_min, fmtDuration)} aria-label={t("c.billed_min")} />
        </div>
      {:else}
        <div class="c num end">{num(r.billed_min, fmtDuration)}</div>
      {/if}
      <div class="c free" data-col="description" title={d.description}>
        <span class="flabel">{t("c.description")}</span>
        <Input bind:value={() => d.description ?? "", (v) => (line.draft.description = v || null)} aria-label={t("c.description")} />
      </div>
    {:else}
      <div class="c num text">{num(d.start_tod, fmtTime)}</div>
      <div class="c num text">{num(d.duration_min, fmtDuration)}</div>
      <div class="c num end">{end}</div>
      <div class="c text" title={folder}>{folder}</div>
      <div class="c text" class:subject={subject("task_id")} title={taskLabel(d.task_id)}>{taskLabel(d.task_id)}</div>
      <div class="c num end">{num(r.billed_min, fmtDuration)}</div>
      <div class="c text free" title={d.description}>{d.description ?? ""}</div>
    {/if}
  {/key}
  <div class="c states">
    {#each states as [, icon, kind, key] (key)}<span class="st" data-kind={kind} title={t(`ui.entry.${key}`)}><Icon name={icon} /></span>{/each}
  </div>
  <div class="c num text">{num(r.amount, fmtMoney)}</div>
</div>
{#if line.status === "refused" && line.reasons.length}
  <div class="reasons" role="alert"><Icon name="error" />{t("ui.entry.refused", { list: line.reasons.join(", ") })}</div>
{/if}

<style>
  .line {
    display: grid;
    grid-template-columns: subgrid;
    height: var(--h-line);
    border-bottom: var(--line-rule);
    outline: none;
  }
  .line.alt {
    background: var(--row-alt);
  }
  .line:hover {
    background: var(--hover);
  }
  .line:focus-within,
  .line:focus-visible {
    background: var(--line-active);
  }
  .line.refused {
    box-shadow: inset var(--w-flag) 0 0 var(--negative);
  }
  .line.ro {
    color: var(--text-muted);
  }
  /* A cell anchors its field's label where the look names the fields on their frame. */
  .c {
    position: var(--line-field-anchor);
    display: flex;
    align-items: center;
    min-width: 0;
  }
  /* The line being edited may name its fields on their frame, as the look says. */
  .flabel {
    position: absolute;
    left: calc(var(--s-3) + var(--line-field-gap));
    top: calc((var(--h-line) - var(--h-control)) / 2 + var(--bw));
    z-index: 1;
    display: none;
    max-width: calc(100% - 2 * var(--s-3));
    padding: 0 var(--s-1);
    overflow: hidden;
    background: var(--line-active);
    color: var(--text-muted);
    font-size: var(--fs-sup);
    line-height: normal;
    text-overflow: ellipsis;
    white-space: nowrap;
    transform: translateY(-50%);
  }
  .line:focus-within .flabel {
    display: var(--line-field-label);
  }
  .c:focus-within .flabel {
    color: var(--accent);
  }
  .c.num {
    justify-content: flex-end;
  }
  .subject {
    font-weight: var(--fw-cell-subject);
  }
  .free {
    color: var(--cell-text-free);
  }
  .text,
  .end {
    display: block;
    padding: var(--cell-pad);
    overflow: hidden;
    line-height: calc(var(--h-line) - var(--bw));
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .text.num,
  .end.num {
    text-align: right;
  }
  .end {
    color: var(--text-derived);
  }
  .c > :global(.input),
  .c > :global(* > .input) {
    width: calc(100% - 2 * var(--line-field-gap));
    margin: 0 var(--line-field-gap);
    height: calc(var(--h-control) - var(--bw));
    padding: 0 var(--s-4);
    border-color: transparent;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    font-size: var(--fs-grid);
  }
  /* The line being edited may frame its fields, as the look says. */
  .line:focus-within .c > :global(.input:not(:hover, :focus-within)),
  .line:focus-within .c > :global(* > .input:not(:hover, :focus-within)) {
    border-color: var(--line-field-rule);
    border-radius: var(--r-line-field);
    background: var(--line-field-fill);
  }
  .c :global(.input:hover) {
    border-color: var(--border);
  }
  .c :global(.input:focus),
  .c :global(.input:focus-within) {
    border-color: var(--input-focus-border);
    border-bottom: var(--input-line) solid var(--accent);
    background: var(--control);
    box-shadow: var(--input-focus-shadow);
  }
  .c :global(.combo) {
    width: calc(100% - 2 * var(--line-field-gap));
    padding-right: 0;
  }
  .c :global(.field-btn) {
    width: 20px;
    visibility: hidden;
  }
  .line:hover :global(.field-btn),
  .c:focus-within :global(.field-btn) {
    visibility: visible;
  }
  /* The line being edited may show its fields' marks, as the look says. */
  .line:focus-within:not(:hover) .c:not(:focus-within) :global(.field-btn) {
    visibility: var(--line-field-mark);
  }
  .ind {
    justify-content: center;
  }
  .dot {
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
  .states {
    gap: var(--s-2);
    padding: 0 var(--s-4);
  }
  .st {
    display: flex;
  }
  .st[data-kind="warning"] {
    color: var(--warning);
  }
  .st[data-kind="positive"] {
    color: var(--positive);
  }
  .st[data-kind="accent"] {
    color: var(--accent);
  }
  .st[data-kind="muted"] {
    color: var(--text-muted);
  }
  .reasons {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    height: var(--h-compact);
    padding-left: calc(var(--ind-col) + var(--s-4));
    border-bottom: var(--bw) solid var(--border);
    background: var(--negative-subtle);
    color: var(--negative);
    font-size: var(--fs-caption);
  }
  .reasons :global(svg) {
    width: var(--icon-sm);
    height: var(--icon-sm);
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
