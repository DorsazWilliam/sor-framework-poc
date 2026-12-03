import type { Changed, LiveKey, LivePage } from "../api/contract";
import { online, touch } from "./cache.svelte";
import { table } from "./session.svelte";

const queued: LiveKey[] = [];
// Echo (SPEC §13): while commands of this session are in flight, incoming keys are held; the calls they return
// name the keys that echo a refresh already done, dropped when the last one is answered.
let inflight = 0;
const held: LiveKey[] = [];
const answered = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;

export const live = $state({ state: "connecting" as "connecting" | "live" | "offline" });

function flush() {
  timer = undefined;
  touch(new Set(queued.splice(0).map((k) => k.t)));
}

function receive(key: LiveKey) {
  queued.push(key);
  timer ??= setTimeout(flush, 50);
}

// own runs a command of this session and refreshes what it changed.
export async function own(command: () => Promise<Changed>): Promise<Changed> {
  inflight++;
  try {
    const res = await command();
    answered.add(res.call);
    touch(new Set(res.changed.map((c) => table(c.table)?.root ?? c.table)));
    return res;
  } finally {
    if (--inflight === 0) {
      for (const key of held.splice(0)) if (!answered.has(key.e)) receive(key);
      answered.clear();
    }
  }
}

// connect starts reading the live keys for as long as the page lives.
export function connect() {
  void follow();
}

// follow reads the live keys (SPEC §9): each read is one whole response, answered when keys follow its cursor or
// after a wait, so it passes any proxy. A read that resets, or the first one after a failure, revalidates everything.
async function follow() {
  let cursor = "";
  for (;;) {
    try {
      const res = await fetch(`/api/live?after=${encodeURIComponent(cursor)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(res.statusText);
      const page = (await res.json()) as LivePage;
      if (page.reset || live.state !== "live") {
        online(true);
        live.state = "live";
      }
      cursor = page.cursor;
      for (const key of page.keys) {
        if (inflight) held.push(key);
        else receive(key);
      }
    } catch {
      online(false);
      live.state = "offline";
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}
