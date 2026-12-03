// Lucide (ISC): the icon of each app name. Stroke icons on a 24 grid, drawn at any size; the stroke width is the token
// icon-stroke.
import type { IconSet } from "./names";
import LayoutList from "~icons/lucide/layout-list";
import PencilLine from "~icons/lucide/pencil-line";
import List from "~icons/lucide/list";
import ListChecks from "~icons/lucide/list-checks";
import Lock from "~icons/lucide/lock";
import FileText from "~icons/lucide/file-text";
import Scale from "~icons/lucide/scale";
import ChartLine from "~icons/lucide/chart-line";
import Building2 from "~icons/lucide/building-2";
import Briefcase from "~icons/lucide/briefcase";
import Folder from "~icons/lucide/folder";
import Tag from "~icons/lucide/tag";
import Banknote from "~icons/lucide/banknote";
import UserRound from "~icons/lucide/user-round";
import UsersRound from "~icons/lucide/users-round";
import CalendarClock from "~icons/lucide/calendar-clock";
import Calculator from "~icons/lucide/calculator";
import CalendarHeart from "~icons/lucide/calendar-heart";
import Moon from "~icons/lucide/moon";
import HandCoins from "~icons/lucide/hand-coins";
import Landmark from "~icons/lucide/landmark";
import RefreshCw from "~icons/lucide/refresh-cw";
import LayoutGrid from "~icons/lucide/layout-grid";
import PanelLeft from "~icons/lucide/panel-left";
import ChevronDown from "~icons/lucide/chevron-down";
import ChevronRight from "~icons/lucide/chevron-right";
import ChevronLeft from "~icons/lucide/chevron-left";
import ChevronsUpDown from "~icons/lucide/chevrons-up-down";
import Circle from "~icons/lucide/circle";
import LogOut from "~icons/lucide/log-out";
import Search from "~icons/lucide/search";
import Check from "~icons/lucide/check";
import Minus from "~icons/lucide/minus";
import Calendar from "~icons/lucide/calendar";
import X from "~icons/lucide/x";
import Ellipsis from "~icons/lucide/ellipsis";
import CircleAlert from "~icons/lucide/circle-alert";
import TriangleAlert from "~icons/lucide/triangle-alert";
import CircleCheck from "~icons/lucide/circle-check";
import Info from "~icons/lucide/info";
import ArrowUp from "~icons/lucide/arrow-up";
import ArrowDown from "~icons/lucide/arrow-down";
import Paperclip from "~icons/lucide/paperclip";
import Plus from "~icons/lucide/plus";
import Pencil from "~icons/lucide/pencil";
import Trash2 from "~icons/lucide/trash-2";
import Play from "~icons/lucide/play";
import BadgeCheck from "~icons/lucide/badge-check";
import Copy from "~icons/lucide/copy";
import PanelRight from "~icons/lucide/panel-right";
import Upload from "~icons/lucide/upload";
import Bookmark from "~icons/lucide/bookmark";
import FunnelX from "~icons/lucide/funnel-x";
import Star from "~icons/lucide/star";
import Flag from "~icons/lucide/flag";
import Receipt from "~icons/lucide/receipt";

import Clock from "~icons/lucide/clock";
import Settings from "~icons/lucide/settings";
import Clock3 from "~icons/lucide/clock-3";
import AlignLeft from "~icons/lucide/align-left";

import Columns3 from "~icons/lucide/columns-3";
import Funnel from "~icons/lucide/funnel";
import ChevronFirst from "~icons/lucide/chevron-first";
import ChevronLast from "~icons/lucide/chevron-last";
import Database from "~icons/lucide/database";

export const lucide: IconSet = {
  screen: LayoutList,
  "calendar-edit": PencilLine,
  "text-bullet-list-ltr": List,
  "task-list-square-ltr": ListChecks,
  "lock-closed": Lock,
  "document-text": FileText,
  scales: Scale,
  "data-trending": ChartLine,
  building: Building2,
  briefcase: Briefcase,
  folder: Folder,
  tag: Tag,
  money: Banknote,
  person: UserRound,
  "people-team": UsersRound,
  "calendar-clock": CalendarClock,
  "money-calculator": Calculator,
  "calendar-star": CalendarHeart,
  "weather-moon": Moon,
  "person-money": HandCoins,
  "building-bank": Landmark,
  "arrow-sync": RefreshCw,
  board: LayoutGrid,
  clock: Clock,
  database: Database,
  "nav-toggle": PanelLeft,
  "nav-open": ChevronDown,
  "nav-closed": ChevronRight,
  live: Circle,
  user: UserRound,
  "sign-out": LogOut,
  search: Search,
  columns: Columns3,
  text: AlignLeft,
  time: Clock3,
  settings: Settings,
  app: Clock,
  checked: Check,
  "box-checked": Check,
  indeterminate: Minus,
  dropdown: ChevronsUpDown,
  calendar: Calendar,
  previous: ChevronLeft,
  next: ChevronRight,
  earlier: ChevronLeft,
  later: ChevronRight,
  close: X,
  more: Ellipsis,
  selected: Check,
  error: CircleAlert,
  warning: TriangleAlert,
  last: ChevronLast,
  first: ChevronFirst,
  refused: TriangleAlert,
  success: CircleCheck,
  info: Info,
  "sort-up": ArrowUp,
  "sort-down": ArrowDown,
  "group-open": ChevronDown,
  "group-closed": ChevronRight,
  attachment: Paperclip,
  create: Plus,
  update: Pencil,
  delete: Trash2,
  run: Play,
  custom: BadgeCheck,
  duplicate: Copy,
  details: PanelRight,
  upload: Upload,
  bookmark: Bookmark,
  filter: Funnel,
  "clear-filters": FunnelX,
  saved: Check,
  locked: Lock,
  "day-locked": Lock,
  holiday: Star,
  "to-validate": Flag,
  validated: CircleCheck,
  invoiced: Receipt,
};
