import { SvelteSet } from "svelte/reactivity";
import { look } from "./look.svelte";

// Feedback of a command (refusal, confirmation), in the look's `feedback` form (SPEC §20 Looks). A message names the
// region it comes from (a list, a detail, a dialog); `inline` shows it in that region while the region is on screen,
// `toast` in the toaster. A message without a region, or whose region is not on screen, goes to the toaster.
export type Message = { id: number; kind: "info" | "success" | "error"; title: string; lines?: string[]; region?: number };

export const messages = $state<Message[]>([]);
const onScreen = new SvelteSet<number>();
let seq = 0;

// A new region id, for a component that shows its feedback inline.
export const region = () => ++seq;

// The region shows its messages while mounted (returns the unmount).
export function show(r: number) {
  onScreen.add(r);
  return () => onScreen.delete(r);
}

export const inline = (m: Message) => look.form.feedback === "inline" && m.region != null && onScreen.has(m.region);

export function dismiss(id: number) {
  const i = messages.findIndex((x) => x.id === id);
  if (i >= 0) messages.splice(i, 1);
}

export function notify(kind: Message["kind"], title: string, lines?: string[], region?: number) {
  const id = ++seq;
  messages.push({ id, kind, title, lines, region });
  setTimeout(() => dismiss(id), kind === "error" ? 8000 : 4000);
}
