<script lang="ts" module>
  import type { Col, ColFilter as Filter, Op } from "../api/contract";
  import { display, isNumeric } from "../app/display";
  import { lookup } from "../app/lookups.svelte";
  import { t } from "../labels/i18n.svelte";

  const ops: Record<string, Op> = { ">=": "ge", "<=": "le", "!=": "ne", ">": "gt", "<": "lt", "=": "eq" };
  const prefix = Object.fromEntries(Object.entries(ops).map(([k, v]) => [v, k]));
  const typedCol = (c: Col) => isNumeric(c) || c.type === "date";

  // A column filter as text: the operator prefix and the value as typed, or the label of a choice.
  export function filterText(col: Col, f?: Filter): string {
    if (!f) return "";
    if (f.op === "null") return "—";
    if (col.type === "bool") return t(f.value ? "ui.yes" : "ui.no");
    if (col.enum) return t(`e.${col.enum}.${f.value}`);
    if (col.ref) return lookup(col.ref, f.value as number) ?? String(f.value);
    const typed = typedCol(col);
    return (f.op === "contains" || (f.op === "eq" && typed) ? "" : prefix[f.op]) + (typed ? display(col, f.value) : String(f.value));
  }
</script>

<script lang="ts">
  import Select from "../ds/Select.svelte";
  import Combobox from "../ds/Combobox.svelte";
  import { parseDateText, parseDuration, parseNumber, parseTime } from "../ds/format";
  import { search } from "../app/lookups.svelte";
  import { session } from "../app/session.svelte";

  let { col, filter, onchange }: { col: Col; filter?: Filter; onchange: (f: Filter | null) => void } = $props();

  const typed = $derived(typedCol(col));

  function parse(text: string): Filter | null | undefined {
    const m = /^(>=|<=|!=|>|<|=)?\s*(.*)$/.exec(text.trim())!;
    if (!m[2]) return null;
    if (!typed) return { col: col.name, op: m[1] ? ops[m[1]] : "contains", value: m[2] };
    const p =
      col.type === "date"
        ? parseDateText
        : col.format === "min"
          ? parseDuration
          : col.format === "tod"
            ? parseTime
            : parseNumber;
    const v = p(m[2]);
    return v == null ? undefined : { col: col.name, op: m[1] ? ops[m[1]] : "eq", value: v };
  }

  const show = (f?: Filter) => filterText(col, f);

  let text = $state("");
  let invalid = $state(false);

  $effect(() => {
    text = show(filter);
  });

  function commit() {
    const f = parse(text);
    invalid = f === undefined;
    if (f !== undefined && show(f ?? undefined) !== show(filter)) onchange(f);
  }

  const choices = $derived(
    col.type === "bool"
      ? [
          { value: "", label: "" },
          { value: "true", label: t("ui.yes") },
          { value: "false", label: t("ui.no") },
        ]
      : [{ value: "", label: "" }, ...(session.meta.enums[col.enum ?? ""] ?? []).map((v) => ({ value: v, label: t(`e.${col.enum}.${v}`) }))],
  );
  const eq = (v: unknown) => onchange(v === "" || v == null ? null : { col: col.name, op: "eq", value: v });
</script>

{#if col.enum || col.type === "bool"}
  <Select
    items={choices}
    value={filter ? String(filter.value) : ""}
    placeholder={t("ui.filter_hint")}
    onValueChange={(v) => eq(col.type === "bool" ? (v === "" ? "" : v === "true") : v)}
  />
{:else if col.ref}
  <Combobox
    value={filter ? String(filter.value) : null}
    label={filter ? lookup(col.ref, filter.value as number) : ""}
    search={(q) => search(col.ref!, q)}
    placeholder={t("ui.filter_hint")}
    onValueChange={(v) => eq(v == null ? null : +v)}
  />
{:else}
  <input
    class="input"
    class:num={typed}
    aria-invalid={invalid}
    aria-label={t("ui.filter")}
    placeholder={t("ui.filter_hint")}
    bind:value={text}
    onblur={commit}
    onkeydown={(e) => e.key === "Enter" && commit()}
  />
{/if}
