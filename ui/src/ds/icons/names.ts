import type { Icon } from "../types";

// The app's icon names (SPEC §20 Looks). A screen names its icon in its declaration (SPEC §13 Screen.icon); `screen` is
// the icon of a screen that names none. Each icon set gives every name an icon.
export type ScreenIconName =
  | "screen" | "calendar-edit" | "text-bullet-list-ltr" | "task-list-square-ltr" | "lock-closed" | "document-text" | "scales"
  | "data-trending" | "building" | "briefcase" | "folder" | "tag" | "money" | "person" | "people-team" | "calendar-clock"
  | "money-calculator" | "calendar-star" | "weather-moon" | "person-money" | "building-bank" | "arrow-sync" | "board"
  // a group's (SPEC §20 Looks, nav rail)
  | "clock" | "database";

export type IconName =
  | ScreenIconName
  // shell
  | "app" | "nav-toggle" | "nav-open" | "nav-closed" | "live" | "user" | "sign-out" | "search" | "settings"
  // controls; a check box's marks; a month earlier or later in a small calendar
  | "checked" | "box-checked" | "indeterminate" | "dropdown" | "calendar" | "previous" | "next" | "earlier" | "later" | "close" | "more" | "selected"
  | "error" | "warning" | "success" | "info" | "refused"
  // grid
  | "sort-up" | "sort-down" | "group-open" | "group-closed" | "attachment" | "filter" | "first" | "last"
  // commands, by kind, and screen actions
  | "create" | "update" | "delete" | "run" | "custom" | "duplicate" | "details" | "upload" | "bookmark" | "clear-filters" | "columns"
  // a property's kind (detail): a time, a free text
  | "time" | "text"
  // states
  | "saved" | "locked" | "day-locked" | "holiday" | "to-validate" | "validated" | "invoiced";

export type IconSet = Record<IconName, Icon>;
