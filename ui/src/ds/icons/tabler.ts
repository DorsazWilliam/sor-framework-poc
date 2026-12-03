// Tabler (MIT): the icon of each app name, outline. Stroke icons on a 24 grid, drawn at any size; the stroke width is the
// token icon-stroke.
import type { IconSet } from "./names";
import LayoutList from "~icons/tabler/layout-list";
import Edit from "~icons/tabler/edit";
import ListDetails from "~icons/tabler/list-details";
import SquareCheck from "~icons/tabler/square-check";
import Lock from "~icons/tabler/lock";
import FileInvoice from "~icons/tabler/file-invoice";
import Scale from "~icons/tabler/scale";
import ChartLine from "~icons/tabler/chart-line";
import Building from "~icons/tabler/building";
import Briefcase from "~icons/tabler/briefcase";
import Folder from "~icons/tabler/folder";
import Tag from "~icons/tabler/tag";
import Cash from "~icons/tabler/cash";
import User from "~icons/tabler/user";
import Users from "~icons/tabler/users";
import CalendarTime from "~icons/tabler/calendar-time";
import Calculator from "~icons/tabler/calculator";
import CalendarStar from "~icons/tabler/calendar-star";
import Moon from "~icons/tabler/moon";
import UserDollar from "~icons/tabler/user-dollar";
import BuildingBank from "~icons/tabler/building-bank";
import Refresh from "~icons/tabler/refresh";
import LayoutDashboard from "~icons/tabler/layout-dashboard";
import LayoutSidebar from "~icons/tabler/layout-sidebar";
import ChevronDown from "~icons/tabler/chevron-down";
import ChevronRight from "~icons/tabler/chevron-right";
import Circle from "~icons/tabler/circle";
import Logout from "~icons/tabler/logout";
import Search from "~icons/tabler/search";
import Check from "~icons/tabler/check";
import Minus from "~icons/tabler/minus";
import Selector from "~icons/tabler/selector";
import Calendar from "~icons/tabler/calendar";
import ChevronLeft from "~icons/tabler/chevron-left";
import X from "~icons/tabler/x";
import Dots from "~icons/tabler/dots";
import AlertTriangle from "~icons/tabler/alert-triangle";
import CircleCheck from "~icons/tabler/circle-check";
import InfoCircle from "~icons/tabler/info-circle";
import ChevronUp from "~icons/tabler/chevron-up";
import Paperclip from "~icons/tabler/paperclip";
import Plus from "~icons/tabler/plus";
import Pencil from "~icons/tabler/pencil";
import Trash from "~icons/tabler/trash";
import PlayerPlay from "~icons/tabler/player-play";
import RosetteDiscountCheck from "~icons/tabler/rosette-discount-check";
import Copy from "~icons/tabler/copy";
import LayoutSidebarRight from "~icons/tabler/layout-sidebar-right";
import Upload from "~icons/tabler/upload";
import Bookmark from "~icons/tabler/bookmark";
import FilterOff from "~icons/tabler/filter-off";
import Star from "~icons/tabler/star";
import Flag from "~icons/tabler/flag";
import Receipt from "~icons/tabler/receipt";

import Clock from "~icons/tabler/clock";
import Settings from "~icons/tabler/settings";
import ClockHour3 from "~icons/tabler/clock-hour-3";
import AlignLeft from "~icons/tabler/align-left";

import Columns3 from "~icons/tabler/columns-3";
import TablerFilter from "~icons/tabler/filter";
import ChevronLeftPipe from "~icons/tabler/chevron-left-pipe";
import ChevronRightPipe from "~icons/tabler/chevron-right-pipe";
import Database from "~icons/tabler/database";

export const tabler: IconSet = {
  screen: LayoutList,
  "calendar-edit": Edit,
  "text-bullet-list-ltr": ListDetails,
  "task-list-square-ltr": SquareCheck,
  "lock-closed": Lock,
  "document-text": FileInvoice,
  scales: Scale,
  "data-trending": ChartLine,
  building: Building,
  briefcase: Briefcase,
  folder: Folder,
  tag: Tag,
  money: Cash,
  person: User,
  "people-team": Users,
  "calendar-clock": CalendarTime,
  "money-calculator": Calculator,
  "calendar-star": CalendarStar,
  "weather-moon": Moon,
  "person-money": UserDollar,
  "building-bank": BuildingBank,
  "arrow-sync": Refresh,
  board: LayoutDashboard,
  clock: Clock,
  database: Database,
  "nav-toggle": LayoutSidebar,
  "nav-open": ChevronDown,
  "nav-closed": ChevronRight,
  live: Circle,
  user: User,
  "sign-out": Logout,
  search: Search,
  columns: Columns3,
  text: AlignLeft,
  time: ClockHour3,
  settings: Settings,
  app: Clock,
  checked: Check,
  "box-checked": Check,
  indeterminate: Minus,
  dropdown: Selector,
  calendar: Calendar,
  previous: ChevronLeft,
  next: ChevronRight,
  earlier: ChevronLeft,
  later: ChevronRight,
  close: X,
  more: Dots,
  selected: Check,
  error: AlertTriangle,
  warning: AlertTriangle,
  last: ChevronRightPipe,
  first: ChevronLeftPipe,
  refused: AlertTriangle,
  success: CircleCheck,
  info: InfoCircle,
  "sort-up": ChevronUp,
  "sort-down": ChevronDown,
  "group-open": ChevronDown,
  "group-closed": ChevronRight,
  attachment: Paperclip,
  create: Plus,
  update: Pencil,
  delete: Trash,
  run: PlayerPlay,
  custom: RosetteDiscountCheck,
  duplicate: Copy,
  details: LayoutSidebarRight,
  upload: Upload,
  bookmark: Bookmark,
  filter: TablerFilter,
  "clear-filters": FilterOff,
  saved: Check,
  locked: Lock,
  "day-locked": Lock,
  holiday: Star,
  "to-validate": Flag,
  validated: CircleCheck,
  invoiced: Receipt,
};
