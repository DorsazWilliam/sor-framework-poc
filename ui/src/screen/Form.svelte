<script lang="ts">
  import type { Command, Row, Table, TableCol } from "../api/contract";
  import { look } from "../ds/look.svelte";
  import Button from "../ds/Button.svelte";
  import Field from "../ds/Field.svelte";
  import Tooltip from "../ds/Tooltip.svelte";
  import FieldEditor from "./FieldEditor.svelte";
  import Icon from "../ds/Icon.svelte";
  import { evaluate, execute } from "./commands";
  import { colLabel, command, screenIcon, session } from "../app/session.svelte";
  import type { IconName } from "../ds/icons/names";
  import Callouts from "../ds/Callouts.svelte";
  import { notify, region } from "../ds/feedback.svelte";
  import { t } from "../labels/i18n.svelte";
  import { fmtTime } from "../ds/format";
  import { display, isNumeric } from "../app/display";
  import { ApiError } from "../api/client";

  // Create (row = null) or edit form generated from the table's columns; update sends changed fields only.
  let {
    tbl,
    row,
    initial = {},
    file,
    parent,
    onsaved,
    commands = [],
  }: {
    tbl: Table;
    row: Row | null;
    initial?: Row;
    file?: { view: string; params: Record<string, unknown> };
    parent?: Row;
    onsaved: (id: number) => void;
    commands?: Command[];
  } = $props();

  const cols = $derived(tbl.columns.filter((c) => c.name !== "id" && (!c.guarded || c.ref === "file")));
  // A column's kind as an icon: a reference shows the icon of its table's screen; a date, a time, an amount, a flag
  // their own. A free text is a note.
  const free = (c: TableCol) => c.type === "text" && !c.ref && !c.enum;
  // A time of day followed by a duration: in the labels form `properties` it reads as one span (start → end ·
  // duration); in `right` the time is followed by the end it gives.
  // In `stacked`, short fields (a date, a time, a duration, a number) that follow each other share a line two by two.
  const short = (c?: TableCol) => !!c && !c.ref && !c.enum && !c.guarded && !c.type.startsWith("_") && c.type !== "int4range" && (c.type === "date" || isNumeric(c));
  const fields = $derived.by(() => {
    const out: { c: TableCol; span?: TableCol; end?: TableCol; beside?: TableCol }[] = [];
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const d = cols[i + 1];
      const timed = c.format === "tod" && c.type !== "int4range" && d?.format === "min" && !d.type.startsWith("_");
      const pair = timed && look.form.labels === "properties";
      const beside = look.form.labels === "stacked" && short(c) && short(d);
      out.push(pair ? { c, span: d } : timed && look.form.labels === "right" ? { c, end: d } : beside ? { c, beside: d } : { c });
      if (pair || beside) i++;
    }
    return out;
  });
  function iconOf(c: TableCol): IconName | undefined {
    const s = c.ref && session.meta.screens.find((x) => x.table === c.ref);
    if (s) return screenIcon(s);
    if (c.ref === "file") return "attachment";
    if (c.type === "date") return "calendar";
    if (c.format === "tod" || c.format === "min") return "time";
    if (c.format === "money") return "money";
    if (c.type === "bool") return "validated";
    if (c.enum) return "tag";
    if (free(c)) return "text";
  }
  // labels: right: what no one types in (who and when validated, invoiced) reads as a line under the fields.
  const footnote = $derived(
    look.form.labels === "right" && row
      ? tbl.columns.filter((c) => c.guarded && c.ref !== "file" && row![c.name] != null).map((c) => `${colLabel(c.name, tbl.name)} ${display(c, row![c.name])}`).join(" · ")
      : "",
  );
  const base = $derived(row ?? initial);
  let values = $state<Row>({});
  let errors = $state<Record<string, string>>({});
  let busy = $state(false);
  const here = region();

  $effect(() => {
    values = structuredClone($state.snapshot(base));
    errors = {};
  });

  const cmd = $derived(command(`${tbl.name}.${row ? "update" : "create"}`));
  const status = $derived(cmd ? evaluate(cmd, row ? [row] : [], parent) : { enabled: false, reasons: [] });
  const changed = $derived(cols.filter((c) => !c.guarded && JSON.stringify(values[c.name] ?? null) !== JSON.stringify(base[c.name] ?? null)));

  async function save(e: Event) {
    e.preventDefault();
    if (!cmd) return;
    errors = Object.fromEntries(
      cols
        .filter((c) => !c.guarded && !c.nullable && !c.has_default && values[c.name] == null)
        .map((c) => [c.name, t("ui.required")]),
    );
    if (Object.keys(errors).length) return;
    // Create sends every value (prefilled ones included), update the changed ones.
    const sent = row ? changed : cols.filter((c) => !c.guarded && values[c.name] != null);
    const diff = Object.fromEntries(sent.map((c) => [c.name, values[c.name] ?? null]));
    busy = true;
    const res = await execute(cmd, row ? { ids: [row.id], ...diff } : diff, undefined, here);
    busy = false;
    if (res instanceof ApiError) {
      for (const x of (res.problem.errors ?? []) as { location?: string; message?: string }[]) {
        const k = x.location?.split(".").pop();
        if (k) errors[k] = x.message ?? "";
      }
      return;
    }
    notify("success", t("ui.saved"), undefined, here);
    onsaved(res.ids[0] ?? (row?.id as number));
  }
</script>

<form class="form" onsubmit={save}>
  {#if row && !status.enabled}
    <div class="note"><Icon name="locked" />{t("ui.read_only", { reasons: status.reasons.join(", ") })}</div>
  {/if}
  <div class="fields">
    {#snippet editor(c: TableCol)}
      <FieldEditor
        col={c}
        id="f-{c.name}"
        bind:value={values[c.name]}
        readonly={c.guarded || !status.enabled}
        subject={c.name === tbl.subject}
        inForm
        file={file && row ? { ...file, id: row.id as number, column: c.name } : undefined}
      />
    {/snippet}
    {#each fields as f (f.c.name)}
      {#if f.span}
        {@const d = f.span}
        <Field label={t("ui.time_span")} id="f-{f.c.name}" error={errors[f.c.name] ?? errors[d.name]} icon="time">
          <div class="span">
            {@render editor(f.c)}
            {#if values[f.c.name] != null && values[d.name] != null}<span class="muted">→ {fmtTime(Number(values[f.c.name]) + Number(values[d.name]))} ·</span>{/if}
            {@render editor(d)}
          </div>
        </Field>
      {:else if f.end}
        {@const d = f.end}
        <Field label={colLabel(f.c.name, tbl.name)} id="f-{f.c.name}" error={errors[f.c.name]}>
          <div class="span">
            {@render editor(f.c)}
            {#if values[f.c.name] != null && values[d.name] != null}<span class="muted end">{t("ui.ends_at", { time: fmtTime(Number(values[f.c.name]) + Number(values[d.name])) })}</span>{/if}
          </div>
        </Field>
      {:else if f.beside}
        <div class="beside" class:dated={f.c.type === "date"}>
          {#each [f.c, f.beside] as c (c.name)}
            <Field label={colLabel(c.name, tbl.name)} id="f-{c.name}" error={errors[c.name]} icon={iconOf(c)}>
              {@render editor(c)}
            </Field>
          {/each}
        </div>
      {:else}
        <Field label={colLabel(f.c.name, tbl.name)} id="f-{f.c.name}" error={errors[f.c.name]} icon={iconOf(f.c)} free={free(f.c)}>
          {@render editor(f.c)}
        </Field>
      {/if}
    {/each}
    {#if footnote}<p class="footnote">{footnote}</p>{/if}
    <Callouts region={here} />
  </div>
  <footer>
    <Tooltip text={status.enabled ? "" : status.reasons.join(", ")}>
      <Button variant="primary" type="submit" disabled={!status.enabled || busy || (row != null && !changed.length)}>
        {t(row ? "ui.save" : "ui.create")}
      </Button>
    </Tooltip>
    {#if changed.length && row}
      <Button onclick={() => (values = structuredClone($state.snapshot(base)))}>{t("ui.discard")}</Button>
    {/if}
    <!-- labels: properties: the row's commands it allows sit by its save; a refusal shows in this form. -->
    {#if look.form.labels === "properties"}
      <span class="push"></span>
      {#each row ? commands.filter((c) => evaluate(c, [row!], parent).enabled) : [] as c (c.name)}
        <Button icon={c.kind} data-command={c.name} onclick={() => execute(c, { ids: [row!.id] }, undefined, here)}>{t(`cmd.${c.name}`)}</Button>
      {/each}
    {/if}
  </footer>
</form>

<style>
  .form {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }
  .note {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    margin: var(--panel-pad) var(--panel-pad) 0;
    padding: var(--s-3) var(--s-5);
    border: var(--bw) solid var(--border);
    border-radius: var(--r-button);
    background: var(--surface-subtle);
    color: var(--text-muted);
  }
  .fields {
    flex: 1;
    overflow: auto;
    padding: var(--panel-pad);
    font-size: var(--fs-form);
  }
  .fields :global(.feedback) {
    margin-top: var(--s-5);
  }
  .span {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    white-space: nowrap;
  }
  :global([data-form-labels="properties"]) .span > :global(.input) {
    width: auto;
    margin-left: 0;
    padding: 0 var(--s-2);
    field-sizing: content;
  }
  :global([data-form-labels="properties"]) .span > :global(.input:first-child) {
    margin-left: calc(-1 * var(--s-2));
  }
  footer {
    display: flex;
    gap: var(--s-4);
    padding: var(--s-5) var(--panel-pad);
    border-top: var(--bw) solid var(--border);
  }
  /* labels: properties: the footer under the sheet, without a rule; discarding first, saving at the end. */
  :global([data-form-labels="properties"]) footer {
    flex-wrap: wrap;
    padding-bottom: var(--panel-pad);
    border-top: 0;
  }
  :global([data-form-labels="properties"]) footer > :global(*) {
    flex: none;
  }
  :global([data-form-labels="properties"]) footer > :global(:first-child) {
    order: 1;
  }
  footer .push {
    flex: 1;
  }
  .footnote {
    margin: var(--s-5) 0 0;
    color: var(--text-muted);
    font-size: var(--fs-caption);
  }
  /* labels: right: a time's end in small type beside it; the buttons at the end of the footer, the default last. */
  .end {
    margin-left: var(--s-4);
    font-size: var(--fs-caption);
  }
  :global([data-form-labels="right"]) footer {
    justify-content: flex-end;
  }
  :global([data-form-labels="right"]) footer > :global(:first-child) {
    order: 1;
  }
  /* labels: stacked: two short fields share a line, a date the wider; the buttons at the end of the footer, under the
     fields without a rule, saving last. */
  .beside {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 var(--s-6);
  }
  .beside.dated {
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  }
  .beside :global(.input.num),
  .beside :global(.date) {
    max-width: none;
  }
  :global([data-form-labels="stacked"]) footer {
    justify-content: flex-end;
    padding-bottom: var(--panel-pad);
    border-top: 0;
  }
  :global([data-form-labels="stacked"]) footer > :global(:first-child) {
    order: 1;
  }
</style>
