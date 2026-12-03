<script lang="ts">
  import { tick, untrack } from "svelte";
  import type { Row, Screen } from "../api/contract";
  import Button from "../ds/Button.svelte";
  import CommandBar from "../ds/CommandBar.svelte";
  import Combobox from "../ds/Combobox.svelte";
  import DurationInput from "../ds/DurationInput.svelte";
  import Input from "../ds/Input.svelte";
  import Primary from "../ds/Primary.svelte";
  import Tabs from "../ds/Tabs.svelte";
  import TimeInput from "../ds/TimeInput.svelte";
  import Calendar from "../ds/calendar/Calendar.svelte";
  import CalCard, { type CardRow } from "../ds/calendar/CalCard.svelte";
  import CalLegend from "../ds/calendar/CalLegend.svelte";
  import CalNav from "../ds/calendar/CalNav.svelte";
  import { addDays, addMonths, isoWeek, mondayOf, type CalBlock, type CalDay, type CalLabels, type CalPerson } from "../ds/calendar/calendar";
  import { initials } from "../ds/mark";
  import BarEnd from "../shell/BarEnd.svelte";
  import History from "../screen/History.svelte";
  import { screenComponent } from "../screen/components";
  import { evaluate } from "../screen/commands";
  import { reads, watch } from "../app/cache.svelte";
  import { keep, route } from "../app/router.svelte";
  import { lookup } from "../app/lookups.svelte";
  import { colLabel, command, screenLabel, session, table, view } from "../app/session.svelte";
  import { fmtDate, fmtDuration, fmtTime, isoDate } from "../ds/format";
  import { i18n, t, tn } from "../labels/i18n.svelte";
  import { Act, Cal, allowedTasks, billing, folderItems, folderProject, forgetAllowed, projectName, taskLabel } from "./store.svelte";

  // Hand-made entry screen (SPEC §20 Calendrier): the design system's calendar, fed with the timesheet of the person
  // entries are made for and of the people shown over them; every gesture and key is a command on activity.
  let { screen }: { screen: Screen } = $props();

  const store = new Cal();
  // The screen's state in the URL (SPEC §20 Shell): the person and the period; a period longer than a week is a month.
  {
    const p = untrack(() => route.state.params) ?? {};
    if (typeof p.user_id === "number") {
      store.chosen = p.user_id;
      store.shown = [p.user_id];
      store.listed = [p.user_id];
    }
    if (typeof p.date_from === "string" && typeof p.date_to === "string") {
      store.view = p.date_to > addDays(p.date_from, 6) ? "month" : "week";
      store.day = store.view === "month" ? addDays(p.date_from, 10) : p.date_from;
    }
  }
  const today = isoDate(new Date());
  const minutes = () => new Date().getHours() * 60 + new Date().getMinutes();
  let now = $state(minutes());
  $effect(() => {
    const id = setInterval(() => (now = minutes()), 60_000);
    return () => clearInterval(id);
  });
  const root = $derived(table(screen.table!)!.root);
  const create = command("activity.create");
  const update = command("activity.update");
  const remove = command("activity.delete");
  const validateCmd = command("activity.validate");

  $effect(() => {
    void store.chosen;
    void store.shown;
    void store.dates;
    untrack(() => store.refresh());
  });
  $effect(() => watch([...new Set(screen.views.flatMap((v) => view(v)?.roots ?? []))], () => store.refresh()));
  $effect(() => watch(view("folder_task_allowed")?.roots ?? [], forgetAllowed));

  // ---- what is shown ----
  const name = (u: number) => lookup("user", u) ?? "";
  const reach = $derived(session.me.reach.user ?? [session.me.self]);
  const multi = $derived(store.shown.length > 1);
  const personHue = (u: number) => (store.listed.indexOf(u) % 6) + 1;
  const projectHue = (p: number | undefined) => (p == null ? 6 : (p % 6) + 1);
  const people = $derived<CalPerson[]>(
    store.listed.map((u) => ({
      id: u,
      name: name(u),
      initials: initials(name(u)),
      hue: personHue(u),
      shown: store.shown.includes(u),
      chosen: u === store.chosen,
      done: (store.days.get(u) ?? []).reduce((s, d) => s + ((d.done_min as number) ?? 0), 0),
    })),
  );
  const others = $derived(reach.filter((u) => !store.listed.includes(u)).map((u) => ({ id: u, name: name(u) })));

  const stateOf = (r: Row | null): CalBlock["state"] =>
    r?.is_validated === true ? "validated" : r?.to_validate && r?.not_validated !== false ? "open" : "settled";
  const readOnly = (r: Row | null) => (r && update ? evaluate(update, [r]) : { enabled: !!create, reasons: [] as string[] });

  // An activity of an absence task (its kind is not a service) that takes the whole time due on its day.
  const fullDay = (r: Row | null, date: string, user: number, dur: number) => {
    const due = (store.dayRow(date, user)?.due_min as number) ?? 0;
    return !!r && r.kind != null && r.kind !== "service" && due > 0 && dur >= due;
  };

  function actBlock(a: Act): CalBlock {
    const r = a.row;
    const edit = readOnly(r);
    const folder = a.draft.folder_id;
    return {
      key: `a${a.uid}`,
      date: a.draft.date,
      start: store.startOf(a),
      dur: a.draft.duration_min ?? 30,
      title: taskLabel(a.draft.task_id) || t("ui.cal.new"),
      sub: folder == null ? "" : (lookup("folder", folder) ?? ""),
      hue: projectHue((r?.project_id as number | undefined) ?? folderProject(folder)),
      person: multi ? { hue: personHue(store.chosen), initials: initials(name(store.chosen)) } : undefined,
      state: stateOf(r),
      status: a.status,
      reasons: a.reasons,
      saved: a.saved,
      editable: edit.enabled,
      movable: edit.enabled && store.open(a.draft.date),
      why: edit.enabled ? "" : edit.reasons.join(", "),
      allDay: fullDay(r, a.draft.date, store.chosen, a.draft.duration_min ?? 0),
    };
  }
  const rowBlock = (r: Row): CalBlock => ({
    key: `r${r.id}`,
    date: r.date as string,
    start: r.start_tod as number,
    dur: r.duration_min as number,
    title: taskLabel(r.task_id as number),
    sub: lookup("folder", r.folder_id as number) ?? "",
    hue: projectHue(r.project_id as number),
    person: { hue: personHue(r.user_id as number), initials: initials(name(r.user_id as number)) },
    state: stateOf(r),
    status: "",
    reasons: [],
    saved: 0,
    editable: false,
    movable: false,
    why: name(r.user_id as number),
    allDay: fullDay(r, r.date as string, r.user_id as number, r.duration_min as number),
  });
  const blocks = $derived([...store.acts.filter((a) => store.dates.includes(a.draft.date)).map(actBlock), ...store.others.map(rowBlock)]);
  const actOf = (key: string) => store.acts.find((a) => `a${a.uid}` === key);

  const inMonth = (d: string) => store.view === "week" || d.slice(0, 7) === store.day.slice(0, 7);
  const days = $derived<CalDay[]>(
    store.dates.map((d) => {
      const r = store.dayRow(d);
      const mine = store.acts.filter((a) => a.draft.date === d);
      return {
        date: d,
        due: (r?.due_min as number) ?? 0,
        done: (r?.done_min as number) ?? 0,
        holiday: (r?.holiday as string) ?? undefined,
        locked: !!r?.locked,
        open: mine.filter((a) => stateOf(a.row) === "open").length,
        validated: mine.filter((a) => stateOf(a.row) === "validated").length,
        blocks: mine.length,
        inMonth: inMonth(d),
      };
    }),
  );

  // The period summed up for the chosen person: the week (or the month's own days).
  const period = $derived(days.filter((d) => d.inMonth));
  const periodActs = $derived(store.acts.filter((a) => a.id != null && period.some((d) => d.date === a.draft.date)));
  const dayName = (iso: string, weekday: "short" | "long") => new Intl.DateTimeFormat(`${i18n.lang}-CH`, { weekday }).format(new Date(`${iso}T12:00`));
  const summary = $derived.by(() => {
    const byProject = new Map<number, number>();
    for (const a of periodActs) {
      const p = (a.row?.project_id as number) ?? -1;
      byProject.set(p, (byProject.get(p) ?? 0) + (a.draft.duration_min ?? 0));
    }
    const open = periodActs.filter((a) => stateOf(a.row) === "open");
    const openDays = [...new Set(open.map((a) => a.draft.date))].sort().map((d) => dayName(d, "long"));
    return {
      period: store.view === "week" ? t("ui.cal.week_n", { n: isoWeek(store.dates[0]) }) : monthTitle,
      done: period.reduce((s, d) => s + d.done, 0),
      due: period.reduce((s, d) => s + d.due, 0),
      open: open.length,
      openDays: new Intl.ListFormat(`${i18n.lang}-CH`, { type: "conjunction" }).format(openDays.slice(0, 4)),
      projects: [...byProject]
        .sort((a, b) => b[1] - a[1])
        .map(([p, min]) => ({ label: p < 0 ? "" : (projectName(p) ?? ""), title: p < 0 ? "" : (lookup("project", p) ?? ""), hue: projectHue(p < 0 ? undefined : p), min })),
    };
  });
  const hues = $derived(
    multi
      ? people.filter((p) => p.shown).map((p) => ({ label: p.name, hue: `var(--cal-person-${p.hue})` }))
      : summary.projects.slice(0, 6).map((p) => ({ label: p.label, title: p.title, hue: `var(--cal-hue-${p.hue})` })),
  );

  const labels: CalLabels = {
    get people() { return t("ui.cal.people"); },
    get addPerson() { return t("ui.cal.add_person"); },
    get doneDue() { return t("ui.cal.done_due"); },
    get balance() { return t("ui.cal.balance"); },
    get byProject() { return t("ui.cal.by_project"); },
    get toValidate() { return t("ui.cal.to_validate"); },
    activities: (n) => tn("ui.cal.activities", n),
    get validated() { return t("ui.cal.validated"); },
    get dayValidated() { return t("ui.cal.day_validated"); },
    nToValidate: (n) => t("ui.cal.n_to_validate", { n }),
    get holiday() { return t("ui.cal.holiday"); },
    get allDay() { return t("ui.cal.all_day"); },
    get locked() { return t("ui.cal.locked"); },
    get noon() { return t("ui.cal.noon"); },
    more: (n) => t("ui.cal.more", { n }),
    days: (n) => tn("ui.cal.days", n),
    get validateWeek() { return t("ui.cal.validate_week"); },
  };

  // ---- the header ----
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${i18n.lang}-CH`, o).format(new Date(`${iso}T12:00`));
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const monthTitle = $derived(cap(fmt(store.day, { month: "long", year: "numeric" })));
  const range = $derived(
    store.view === "month" ? monthTitle : `${fmtDate(store.dates[0]).slice(0, 6)} – ${fmtDate(store.dates[6])}`,
  );
  const weekLabel = $derived(t("ui.cal.week_n", { n: isoWeek(store.dates[0]) }));
  const subtitle = $derived(store.view === "week" ? `${weekLabel} · ${range}` : monthTitle);
  const step = (n: number) => (store.day = store.view === "week" ? addDays(store.day, 7 * n) : addMonths(store.day, n));
  const goto = (iso: string, v = store.view) => {
    store.view = v;
    store.day = iso;
  };

  $effect(() => {
    session.status = { rows: blocks.length, selected: 0, note: legend };
  });
  $effect(() => {
    const params = { user_id: store.chosen, date_from: store.dates[0], date_to: store.dates[store.dates.length - 1] };
    session.shown = { screen: screen.id, params, filter: [] };
    keep({ params });
  });

  // ---- people ----
  function toggle(u: number) {
    if (u === store.chosen) return;
    store.shown = store.shown.includes(u) ? store.shown.filter((x) => x !== u) : [...store.shown, u];
  }
  function choose(u: number) {
    close();
    if (!store.listed.includes(u)) store.listed = [...store.listed, u];
    if (!store.shown.includes(u)) store.shown = [...store.shown, u];
    store.chosen = u;
  }
  function add(u: number) {
    store.listed = [...store.listed, u];
    store.shown = [...store.shown, u];
  }

  // ---- the block's card: what is open, viewed or edited ----
  let sel = $state<{ key: string; mode: "view" | "edit"; typed?: string; focus?: string } | null>(null);
  let cursor = $state<{ date: string; min: number } | null>(null);
  let tab = $state(untrack(() => screen.children[0]?.id) ?? "history");
  const selAct = $derived(sel ? actOf(sel.key) : undefined);
  const selRow = $derived(sel ? (selAct?.row ?? store.others.find((r) => `r${r.id}` === sel!.key) ?? null) : null);
  const tabs = $derived([...screen.children.map((c) => ({ value: c.id, label: screenLabel(c) })), { value: "history", label: t("ui.history") }]);
  const linked = (c: Screen, r: Row) => Object.fromEntries(Object.entries(c.link ?? {}).map(([p, col]) => [p, r[col]]));

  function close() {
    const a = selAct;
    if (a && sel?.mode === "edit") a.id == null ? store.discard(a) : a.revert();
    sel = null;
  }
  // Edit fields in the card; the first one still empty takes the focus (the start when a digit was typed).
  function edit(a: Act, typed?: string) {
    const focus = typed != null ? "start_tod" : ((["duration_min", "folder_id", "task_id"] as const).find((f) => a.draft[f] == null) ?? "description");
    sel = { key: `a${a.uid}`, mode: "edit", typed, focus };
  }
  async function saveSel() {
    const a = selAct;
    if (!a) return;
    (document.activeElement as HTMLElement | null)?.blur();
    await tick();
    if (!a.complete) return edit(a);
    const ok = await store.save(a);
    if (!ok) return;
    sel = null;
    cursor = { date: a.draft.date, min: Math.min(1410, Math.ceil((store.startOf(a) + (a.draft.duration_min ?? 0)) / 30) * 30) };
    await tick();
    document.querySelector<HTMLElement>(".calendar .grid")?.focus();
  }

  function onCreate(date: string, start: number, dur: number | null, typed?: string) {
    if (!create || !store.open(date)) return;
    close();
    const a = store.create(date, typed != null ? null : start, dur);
    edit(a, typed);
  }
  function createHere() {
    if (store.view === "month") goto(today, "week");
    const date = cursor && store.dates.includes(cursor.date) ? cursor.date : store.dates.includes(today) ? today : store.dates[0];
    const a = store.create(date, cursor?.date === date ? cursor.min : null, null);
    edit(a);
  }
  async function onMove(key: string, date: string, start: number) {
    const a = actOf(key);
    if (a && store.open(date)) await store.move(a, date, start);
  }
  async function onResize(key: string, dur: number) {
    const a = actOf(key);
    if (a) await store.resize(a, dur);
  }
  function onDuplicate(key: string) {
    const a = actOf(key);
    if (!a || !create || a.id == null) return;
    const c = store.duplicate(a);
    sel = null;
    if (!store.dates.includes(c.draft.date)) store.day = c.draft.date;
  }
  async function onDelete(key: string) {
    const a = actOf(key);
    if (!a || (a.row && remove && !evaluate(remove, [a.row]).enabled)) return;
    sel = null;
    await store.remove(a);
  }
  const ids = (list: Act[]) => list.filter((a) => a.id != null && a.row && validateCmd && evaluate(validateCmd, [a.row]).enabled).map((a) => a.id!);
  const validatable = $derived(ids(periodActs.filter((a) => stateOf(a.row) === "open")));

  // The screen's primary action, drawn once, where the look puts it (the bar, the header, or floating).
  const primary = $derived(create ? { label: t("ui.cal.create"), command: create.name, run: createHere } : undefined);

  // ---- keys of the whole screen: Alt+←/→ the period, T today, N a new block ----
  function windowKeys(e: KeyboardEvent) {
    const typing = (e.target as Element).closest("input, textarea, select, [role=combobox], [role=menu], .card");
    if (e.altKey && !e.ctrlKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) step(e.key === "ArrowLeft" ? -1 : 1);
    else if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    else if (e.key.toLowerCase() === "t") goto(today);
    else if (e.key.toLowerCase() === "n" && create) createHere();
    else return;
    e.preventDefault();
  }

  // ---- card rows ----
  const end = $derived(selAct && selAct.draft.duration_min != null ? store.startOf(selAct) + selAct.draft.duration_min : null);
  const when = (date: string, start: number, dur: number) =>
    `${cap(fmt(date, { weekday: "long", day: "numeric", month: "long" }))} · ${fmtTime(start)} – ${fmtTime(start + dur)} (${fmtDuration(dur)})`;
</script>

<svelte:window onkeydown={windowKeys} />

{#snippet legend()}<CalLegend validated={labels.validated} toValidate={labels.toValidate} {hues} />{/snippet}

{#snippet startField()}<TimeInput bind:value={selAct!.draft.start_tod} placeholder={fmtTime(store.startOf(selAct!))} aria-label={colLabel("start_tod", root)} />{/snippet}
{#snippet durField()}<DurationInput bind:value={selAct!.draft.duration_min} aria-label={colLabel("duration_min", root)} />{/snippet}
{#snippet endField()}
  <TimeInput
    bind:value={() => end, (v) => v != null && (selAct!.draft.duration_min = Math.max(15, v - store.startOf(selAct!)))}
    aria-label={t("ui.cal.end")}
  />
{/snippet}
{#snippet folderField()}
  <Combobox
    items={folderItems()}
    value={selAct!.draft.folder_id == null ? null : String(selAct!.draft.folder_id)}
    label={selAct!.draft.folder_id == null ? "" : (lookup("folder", selAct!.draft.folder_id) ?? "")}
    onValueChange={(v) => (selAct!.draft.folder_id = v == null ? null : +v)}
  />
{/snippet}
{#snippet taskField()}
  <Combobox
    items={allowedTasks(selAct!.draft.folder_id)}
    value={selAct!.draft.task_id == null ? null : String(selAct!.draft.task_id)}
    label={taskLabel(selAct!.draft.task_id)}
    onValueChange={(v) => (selAct!.draft.task_id = v == null ? null : +v)}
  />
{/snippet}
{#snippet billedField()}<DurationInput bind:value={selAct!.draft.billed_min} placeholder={selAct!.draft.duration_min == null ? "" : fmtDuration(selAct!.draft.duration_min)} aria-label={colLabel("billed_min", root)} />{/snippet}
{#snippet descField()}<Input bind:value={() => selAct!.draft.description ?? "", (v) => (selAct!.draft.description = v || null)} aria-label={colLabel("description", root)} />{/snippet}

{#snippet card(side: "left" | "right")}
  {@const r = selRow}
  {@const a = selAct}
  {@const st = stateOf(r)}
  {@const start = a ? store.startOf(a) : ((r?.start_tod as number) ?? 0)}
  {@const dur = a ? (a.draft.duration_min ?? 0) : ((r?.duration_min as number) ?? 0)}
  {@const date = a ? a.draft.date : ((r?.date as string) ?? today)}
  {@const folder = a ? a.draft.folder_id : ((r?.folder_id as number) ?? null)}
  {@const task = a ? a.draft.task_id : ((r?.task_id as number) ?? null)}
  {@const editing = sel?.mode === "edit" && !!a}
  {@const canEdit = !!a && readOnly(r).enabled}
  {@const rows: CardRow[] = editing
    ? [
        { icon: "time", label: colLabel("start_tod", root), control: startField, col: "start_tod" },
        { icon: "time", label: colLabel("duration_min", root), control: durField, col: "duration_min" },
        { icon: "time", label: t("ui.cal.end"), control: endField, col: "end" },
        { icon: "folder", label: colLabel("folder_id", root), control: folderField, col: "folder_id" },
        { icon: "tag", label: colLabel("task_id", root), control: taskField, col: "task_id" },
        ...(billing(task) === "sometimes" ? [{ icon: "money", label: colLabel("billed_min", root), control: billedField, col: "billed_min" } as CardRow] : []),
        { icon: "text", label: colLabel("description", root), control: descField, col: "description" },
      ]
    : [
        { icon: "folder", label: colLabel("folder_id", root), value: folder == null ? "" : (lookup("folder", folder) ?? "") },
        { icon: "person", label: colLabel("user_id", root), value: name(a ? store.chosen : (r?.user_id as number)) },
        { icon: "money", label: colLabel("billed_min", root), value: `${fmtDuration((r?.billed_min as number) ?? dur)} · ${t("c.duration_min").toLowerCase()} ${fmtDuration(dur)}` },
        ...(r?.description ? [{ icon: "text", label: colLabel("description", root), value: String(r.description) } as CardRow] : []),
      ]}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="card-keys"
    onkeydown={(e) => {
      if (editing && e.key === "Enter" && !e.ctrlKey && !e.altKey && (e.target as Element).getAttribute("aria-expanded") !== "true") {
        e.preventDefault();
        saveSel();
      }
    }}
  >
    {#key `${sel?.key}:${sel?.mode}:${a?.rev}`}
      <CalCard
        mode={editing ? "edit" : "view"}
        title={taskLabel(task) || t("ui.cal.new")}
        when={when(date, start, dur)}
        kind={st}
        kindLabel={st === "open" ? t("ui.cal.to_validate") : st === "validated" ? t("ui.cal.validated") : t("ui.cal.settled")}
        hue={r && !a ? `var(--cal-person-${personHue(r.user_id as number)})` : `var(--cal-hue-${projectHue((r?.project_id as number | undefined) ?? folderProject(folder))})`}
        {side}
        {rows}
        validate={a && r && validateCmd && st === "open"
          ? { label: t("ui.cal.validate"), disabled: !evaluate(validateCmd, [r]).enabled, title: evaluate(validateCmd, [r]).reasons.join(", "), run: () => store.validate([a.id!]) }
          : undefined}
        edit={a && update ? { label: t("ui.cal.edit"), disabled: !canEdit, title: readOnly(r).reasons.join(", "), run: () => edit(a) } : undefined}
        duplicate={a && create && a.id != null ? { label: t("ui.cal.duplicate"), run: () => onDuplicate(sel!.key) } : undefined}
        remove={a && remove && a.id != null ? { label: t("ui.delete"), disabled: !evaluate(remove, [r!]).enabled, run: () => onDelete(sel!.key) } : undefined}
        save={{ label: t("ui.save"), disabled: !a?.complete || a?.status === "saving", run: saveSel }}
        cancel={{ label: t("ui.cancel"), run: () => (a?.id == null ? close() : ((sel = { key: sel!.key, mode: "view" }), a.revert())) }}
        onclose={close}
        focus={sel?.focus}
        typed={sel?.typed}
      >
        {#if r?.id != null && a}
          <Tabs bind:value={tab} items={tabs}>
            {#snippet panel(v)}
              {#if v === "history"}
                <History {root} id={r.id as number} />
              {:else}
                {@const child = screen.children.find((c) => c.id === v)!}
                {@const C = screenComponent(child)}
                {#key r.id}<C screen={child} link={linked(child, r)} parent={r} />{/key}
              {/if}
            {/snippet}
          </Tabs>
        {/if}
      </CalCard>
    {/key}
  </div>
{/snippet}

<section class="calendar-screen" data-screen={screen.id} data-ready={store.ready || undefined} data-fresh={(store.ready && !reads.pending) || undefined}>
  <CommandBar title={screenLabel(screen)} subtitle={subtitle}>
    {#if primary}<Primary place="bar" action={primary} />{/if}
    {#if validateCmd}
      <Button variant="subtle" icon="validated" disabled={!validatable.length} onclick={() => store.validate(validatable)}>{t("ui.cal.validate_week")}</Button>
    {/if}
    {#if remove}
      <Button variant="subtle" icon="delete" title="{t('ui.delete')} (Ctrl+Del)" disabled={!selAct?.row || !evaluate(remove, [selAct.row]).enabled} onclick={() => sel && onDelete(sel.key)}>
        {t("ui.delete")}
      </Button>
    {/if}
    {#if create}
      <Button variant="subtle" icon="duplicate" title="{t('ui.cal.duplicate')} (Ctrl+D)" disabled={selAct?.id == null} onclick={() => sel && onDuplicate(sel.key)}>{t("ui.cal.duplicate")}</Button>
    {/if}
    {#snippet tools()}
      <CalNav
        title={range}
        month={monthTitle}
        sub={store.view === "week" ? weekLabel : ""}
        view={store.view}
        views={[
          { value: "week", label: t("ui.cal.week") },
          { value: "month", label: t("ui.cal.month") },
        ]}
        people={reach.map((u) => ({ value: String(u), label: name(u) }))}
        person={String(store.chosen)}
        who={multi ? t("ui.cal.n_people", { n: store.shown.length }) : ""}
        labels={{
          today: t("ui.cal.today"),
          prev: t(store.view === "week" ? "ui.cal.prev_week" : "ui.cal.prev_month"),
          next: t(store.view === "week" ? "ui.cal.next_week" : "ui.cal.next_month"),
          person: colLabel("user_id", root),
          view: t("ui.cal.view"),
        }}
        onview={(v) => (store.view = v as "week" | "month")}
        onprev={() => step(-1)}
        onnext={() => step(1)}
        ontoday={() => goto(today)}
        onperson={(v) => choose(+v)}
      />
    {/snippet}
    {#snippet end()}<BarEnd>{#if primary}<Primary place="header" action={primary} />{/if}</BarEnd>{/snippet}
  </CommandBar>

  <Calendar
    view={store.view}
    {days}
    {blocks}
    {today}
    {now}
    anchor={store.day}
    {people}
    {others}
    {summary}
    {labels}
    {hues}
    selected={sel?.key ?? null}
    bind:cursor
    nav={{ prev: t("ui.cal.prev_month"), next: t("ui.cal.next_month") }}
    canCreate={(d) => !!create && store.open(d)}
    {card}
    onpick={(iso) => goto(iso)}
    ontoggle={toggle}
    onchoose={choose}
    onadd={add}
    onday={(iso) => goto(mondayOf(iso), "week")}
    oncreate={onCreate}
    {primary}
    onvalidate={validateCmd ? () => store.validate(validatable) : undefined}
    onmove={onMove}
    onresize={onResize}
    onopen={(key) => (sel = { key, mode: "view" })}
    onedit={(key) => {
      const a = actOf(key);
      if (a && readOnly(a.row).enabled) edit(a);
      else sel = { key, mode: "view" };
    }}
    onduplicate={onDuplicate}
    ondelete={onDelete}
    onescape={close}
  />
</section>

<style>
  .calendar-screen {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  .card-keys {
    display: contents;
  }
</style>
