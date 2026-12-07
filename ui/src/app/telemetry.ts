// Telemetry of the browser (SPEC §26). Every request to the server carries a traceparent: its trace id is the call of
// what it runs. The markers become measures, from the user's last action to the marker that shows its result, each
// named by a registry key, posted in batches to POST /api/telemetry:
// - screen <id>: a screen that appeared after the action is displayed with the server's data ([data-screen][data-fresh])
// - saved <id>: a row of the screen is displayed as saved ([data-saved] changes)
// - command <name>: the command's result is displayed, every screen fresh again

const hex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");

// A new W3C trace, sampled: its id becomes the call of the request.
export const traceparent = () => `00-${hex(16)}-${hex(8)}-01`;

const queue: { name: string; ms: number }[] = [];
const record = (name: string, since: number) => queue.push({ name, ms: Math.round((performance.now() - since) * 10) / 10 });

function flush() {
  if (!queue.length) return;
  fetch("/api/telemetry", {
    method: "POST",
    credentials: "same-origin",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ measures: queue.splice(0) }),
  }).catch(() => {});
}
setInterval(flush, 10_000);
addEventListener("pagehide", flush);
addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());

// The last user action and the screens shown before it: a screen is measured once, when it appears after an action.
let acted: number | null = null;
let before = new WeakSet<Element>();
const measured = new WeakSet<Element>();
const act = (e: Event) => {
  acted = e.timeStamp;
  before = new WeakSet(document.querySelectorAll("[data-screen]"));
};
addEventListener("pointerdown", act, { capture: true });
addEventListener("keydown", act, { capture: true });

// A result shown later than this after the action is not its result.
const horizon = 30_000;
// Commands waiting for every screen to be fresh again, until the horizon.
const fresh: (() => boolean)[] = [];
const allFresh = () => !document.querySelector("[data-screen]:not([data-fresh])");

new MutationObserver((changes) => {
  for (let i = fresh.length - 1; i >= 0; i--) if (fresh[i]()) fresh.splice(i, 1);
  if (acted == null || performance.now() - acted > horizon) return;
  for (const c of changes) {
    const el = c.target as Element;
    if (c.attributeName === "data-saved" && el.getAttribute("data-saved") && el.getAttribute("data-saved") !== c.oldValue) {
      const screen = el.closest("[data-screen]")?.getAttribute("data-screen");
      if (screen) record(`saved ${screen}`, acted);
    }
  }
  for (const el of document.querySelectorAll("[data-screen][data-fresh]")) {
    if (!before.has(el) && !measured.has(el)) {
      measured.add(el);
      record(`screen ${el.getAttribute("data-screen")}`, acted);
    }
  }
}).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-fresh", "data-saved"], attributeOldValue: true });

// Runs a command and measures it until its result is displayed: from the user's action, or from now when there was
// none in the last second.
export async function command<T>(name: string, run: () => Promise<T>): Promise<T> {
  const since = acted != null && performance.now() - acted < 1000 ? acted : performance.now();
  const out = await run();
  requestAnimationFrame(() => {
    const done = () => performance.now() - since > horizon || (allFresh() && (record(`command ${name}`, since), true));
    if (!done()) fresh.push(done);
  });
  return out;
}
