// Material Symbols (Apache-2.0), outlined, weight 400: the icon of each app name. Glyphs on a 24 grid, filled shapes;
// a state (error, success, info, live) is drawn filled. A check box's marks are those of md-checkbox (./marks).
import type { IconSet } from "./names";
import BoxCheck from "./marks/BoxCheck.svelte";
import BoxBar from "./marks/BoxBar.svelte";
import WebAssetOutline from "~icons/material-symbols/web-asset-outline";
import EditCalendarOutline from "~icons/material-symbols/edit-calendar-outline";
import FormatListBulleted from "~icons/material-symbols/format-list-bulleted";
import FactCheckOutline from "~icons/material-symbols/fact-check-outline";
import LockOutline from "~icons/material-symbols/lock-outline";
import ReceiptLongOutline from "~icons/material-symbols/receipt-long-outline";
import Balance from "~icons/material-symbols/balance";
import Monitoring from "~icons/material-symbols/monitoring";
import Domain from "~icons/material-symbols/domain";
import WorkOutline from "~icons/material-symbols/work-outline";
import FolderOutline from "~icons/material-symbols/folder-outline";
import SellOutline from "~icons/material-symbols/sell-outline";
import PaymentsOutline from "~icons/material-symbols/payments-outline";
import PersonOutline from "~icons/material-symbols/person-outline";
import GroupOutline from "~icons/material-symbols/group-outline";
import CalendarClockOutline from "~icons/material-symbols/calendar-clock-outline";
import CalculateOutline from "~icons/material-symbols/calculate-outline";
import EventOutline from "~icons/material-symbols/event-outline";
import DarkModeOutline from "~icons/material-symbols/dark-mode-outline";
import BadgeOutline from "~icons/material-symbols/badge-outline";
import AccountBalanceOutline from "~icons/material-symbols/account-balance-outline";
import Sync from "~icons/material-symbols/sync";
import DashboardOutline from "~icons/material-symbols/dashboard-outline";
import Menu from "~icons/material-symbols/menu";
import ExpandMore from "~icons/material-symbols/expand-more";
import ChevronRight from "~icons/material-symbols/chevron-right";
import Circle from "~icons/material-symbols/circle";
import AccountCircleOutline from "~icons/material-symbols/account-circle-outline";
import Logout from "~icons/material-symbols/logout";
import Search from "~icons/material-symbols/search";
import Check from "~icons/material-symbols/check";
import ArrowDropDown from "~icons/material-symbols/arrow-drop-down";
import CalendarMonthOutline from "~icons/material-symbols/calendar-month-outline";
import ChevronLeft from "~icons/material-symbols/chevron-left";
import Close from "~icons/material-symbols/close";
import MoreVert from "~icons/material-symbols/more-vert";
import Error from "~icons/material-symbols/error";
import Warning from "~icons/material-symbols/warning";
import CheckCircle from "~icons/material-symbols/check-circle";
import Info from "~icons/material-symbols/info";
import ArrowUpward from "~icons/material-symbols/arrow-upward";
import ArrowDownward from "~icons/material-symbols/arrow-downward";
import AttachFile from "~icons/material-symbols/attach-file";
import Add from "~icons/material-symbols/add";
import EditOutline from "~icons/material-symbols/edit-outline";
import DeleteOutline from "~icons/material-symbols/delete-outline";
import PlayArrowOutline from "~icons/material-symbols/play-arrow-outline";
import TaskAlt from "~icons/material-symbols/task-alt";
import ContentCopyOutline from "~icons/material-symbols/content-copy-outline";
import RightPanelOpenOutline from "~icons/material-symbols/right-panel-open-outline";
import Upload from "~icons/material-symbols/upload";
import BookmarkOutline from "~icons/material-symbols/bookmark-outline";
import FilterAltOffOutline from "~icons/material-symbols/filter-alt-off-outline";
import CheckCircleOutline from "~icons/material-symbols/check-circle-outline";
import LockClockOutline from "~icons/material-symbols/lock-clock-outline";
import BeachAccessOutline from "~icons/material-symbols/beach-access-outline";
import FlagOutline from "~icons/material-symbols/flag-outline";
import ReceiptOutline from "~icons/material-symbols/receipt-outline";

import ScheduleOutline from "~icons/material-symbols/schedule-outline";
import SettingsOutline from "~icons/material-symbols/settings-outline";
import Notes from "~icons/material-symbols/notes";

import ViewColumnOutline from "~icons/material-symbols/view-column-outline";
import FirstPage from "~icons/material-symbols/first-page";
import LastPage from "~icons/material-symbols/last-page";
import Tune from "~icons/material-symbols/tune";
import DatabaseOutline from "~icons/material-symbols/database-outline";

export const material: IconSet = {
  screen: WebAssetOutline,
  "calendar-edit": EditCalendarOutline,
  "text-bullet-list-ltr": FormatListBulleted,
  "task-list-square-ltr": FactCheckOutline,
  "lock-closed": LockOutline,
  "document-text": ReceiptLongOutline,
  scales: Balance,
  "data-trending": Monitoring,
  building: Domain,
  briefcase: WorkOutline,
  folder: FolderOutline,
  tag: SellOutline,
  money: PaymentsOutline,
  person: PersonOutline,
  "people-team": GroupOutline,
  "calendar-clock": CalendarClockOutline,
  "money-calculator": CalculateOutline,
  "calendar-star": EventOutline,
  "weather-moon": DarkModeOutline,
  "person-money": BadgeOutline,
  "building-bank": AccountBalanceOutline,
  "arrow-sync": Sync,
  board: DashboardOutline,
  clock: ScheduleOutline,
  database: DatabaseOutline,
  "nav-toggle": Menu,
  "nav-open": ExpandMore,
  "nav-closed": ChevronRight,
  live: Circle,
  user: AccountCircleOutline,
  "sign-out": Logout,
  search: Search,
  columns: ViewColumnOutline,
  text: Notes,
  time: ScheduleOutline,
  settings: SettingsOutline,
  app: ScheduleOutline,
  checked: Check,
  "box-checked": BoxCheck,
  indeterminate: BoxBar,
  dropdown: ArrowDropDown,
  calendar: CalendarMonthOutline,
  previous: ChevronLeft,
  next: ChevronRight,
  earlier: ChevronLeft,
  later: ChevronRight,
  close: Close,
  more: MoreVert,
  selected: Check,
  error: Error,
  warning: Warning,
  last: LastPage,
  first: FirstPage,
  refused: Error,
  success: CheckCircle,
  info: Info,
  "sort-up": ArrowUpward,
  "sort-down": ArrowDownward,
  "group-open": ExpandMore,
  "group-closed": ChevronRight,
  attachment: AttachFile,
  create: Add,
  update: EditOutline,
  delete: DeleteOutline,
  run: PlayArrowOutline,
  custom: TaskAlt,
  duplicate: ContentCopyOutline,
  details: RightPanelOpenOutline,
  upload: Upload,
  bookmark: BookmarkOutline,
  filter: Tune,
  "clear-filters": FilterAltOffOutline,
  saved: CheckCircleOutline,
  locked: LockOutline,
  "day-locked": LockClockOutline,
  holiday: BeachAccessOutline,
  "to-validate": FlagOutline,
  validated: TaskAlt,
  invoiced: ReceiptOutline,
};
