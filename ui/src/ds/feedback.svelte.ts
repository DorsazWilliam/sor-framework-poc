import { getContext, setContext } from "svelte";
import { SvelteSet } from "svelte/reactivity";
import { look } from "./look.svelte";

// Feedback of a command (refusal, confirmation), in the look's `feedback` form (SPEC §20 Looks). A message names the
// region it comes from (a list, a detail, a dialog). While that region is on screen it shows the message itself: every
// message in the form `inline` (a callout), a refusal in the form `alert` (a sheet). Every other message goes to the
// toaster. In the form `alert` a refusal waits to be acknowledged.
export type Message = { id: number; kind: "info" | "success" | "error"; title: string; lines?: string[]; region?: number };

export const messages = $state<Message[]>([]);
const onScreen = new SvelteSet<number>();
let seq = 0;

// A new region id, for a component that shows its own feedback.
export const region = () => ++seq;

// The region shows its messages while mounted (returns the unmount).
export function show(r: number) {
  onScreen.add(r);
  return () => onScreen.delete(r);
}

const sheet = (kind: Message["kind"]) => look.form.feedback === "alert" && kind === "error";

export const inRegion = (m: Message) =>
  m.region != null && onScreen.has(m.region) && (look.form.feedback === "inline" || sheet(m.kind));

export function dismiss(id: number) {
  const i = messages.findIndex((x) => x.id === id);
  if (i >= 0) messages.splice(i, 1);
}

export function notify(kind: Message["kind"], title: string, lines?: string[], region?: number) {
  const id = ++seq;
  messages.push({ id, kind, title, lines, region });
  if (!sheet(kind)) setTimeout(() => dismiss(id), kind === "error" ? 8000 : 4000);
}

// The window a sheet hangs from (feedback: alert): the app's content area, or the dialog a refusal came from.
const host = Symbol("sheet host");
export const setSheetHost = (el: () => HTMLElement | undefined) => setContext(host, el);
export const sheetHost = () => getContext<(() => HTMLElement | undefined) | undefined>(host) ?? (() => undefined);
