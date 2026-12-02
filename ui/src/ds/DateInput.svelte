<script lang="ts">
  import { DatePicker } from "bits-ui";
  import { parseDate } from "@internationalized/date";
  import Icon from "./Icon.svelte";
  import { i18n } from "../labels/i18n.svelte";

  let { value = $bindable(), id }: { value?: string | null; id?: string } = $props();

  // The date in words: a look may show it in place of the segments while the field is not being edited.
  const long = $derived(value ? new Intl.DateTimeFormat(`${i18n.lang}-CH`, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${value}T12:00`)) : "");
</script>

<DatePicker.Root
  bind:value={() => (value ? parseDate(value) : undefined), (v) => (value = v ? v.toString() : null)}
  locale="{i18n.lang}-CH"
  weekStartsOn={1}
  granularity="day"
  fixedWeeks
  weekdayFormat="short"
>
  <DatePicker.Input class="input date" {id}>
    {#snippet children({ segments })}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the segments take the keys) -->
      <span class="date-long" aria-hidden="true" onclick={(e) => e.currentTarget.parentElement?.querySelector<HTMLElement>(".date-seg[role=spinbutton]")?.focus()}>{long}</span>
      <span class="date-segments">
        {#each segments as { part, value: v }, i (i)}
          <DatePicker.Segment {part} class="date-seg">{v}</DatePicker.Segment>
        {/each}
      </span>
      <DatePicker.Trigger class="field-btn"><Icon name="calendar" /></DatePicker.Trigger>
    {/snippet}
  </DatePicker.Input>
  <DatePicker.Portal>
    <DatePicker.Content class="popover" sideOffset={4}>
      <DatePicker.Calendar class="calendar">
        {#snippet children({ months, weekdays })}
          <DatePicker.Header class="cal-header">
            <DatePicker.PrevButton class="field-btn"><Icon name="previous" /></DatePicker.PrevButton>
            <DatePicker.Heading />
            <DatePicker.NextButton class="field-btn"><Icon name="next" /></DatePicker.NextButton>
          </DatePicker.Header>
          {#each months as month (month.value.toString())}
            <DatePicker.Grid class="cal-grid">
              <DatePicker.GridHead>
                <DatePicker.GridRow>
                  {#each weekdays as d, i (i)}<DatePicker.HeadCell>{d}</DatePicker.HeadCell>{/each}
                </DatePicker.GridRow>
              </DatePicker.GridHead>
              <DatePicker.GridBody>
                {#each month.weeks as week, w (w)}
                  <DatePicker.GridRow>
                    {#each week as date (date.toString())}
                      <DatePicker.Cell {date} month={month.value}><DatePicker.Day class="cal-day" /></DatePicker.Cell>
                    {/each}
                  </DatePicker.GridRow>
                {/each}
              </DatePicker.GridBody>
            </DatePicker.Grid>
          {/each}
        {/snippet}
      </DatePicker.Calendar>
    </DatePicker.Content>
  </DatePicker.Portal>
</DatePicker.Root>
