import { look } from "./look.svelte";

// The look's `press` form (SPEC §20 Looks). In `ripple`, pressing a control (a button, a link, a tab, a menu item, an
// option, a row) grows a ripple from the pointer, clipped to the control's shape, that fades once released. Delegated
// from the document: no component opts in, every pressable has it.
const pressable = "button, a[href], [role=tab], [role=menuitem], [role=option], [role=row]";

export function installPress() {
  document.addEventListener("pointerdown", (e) => {
    if (look.form.press !== "ripple" || e.button !== 0) return;
    const host = (e.target as Element).closest<HTMLElement>(pressable);
    if (!host || host.matches(":disabled, [data-disabled]")) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const box = host.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    // A circle centred on the pointer that reaches the farthest corner.
    const d = 2 * Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
    const clip = document.createElement("span");
    clip.className = "ripple";
    const wave = document.createElement("span");
    Object.assign(wave.style, { left: `${x - d / 2}px`, top: `${y - d / 2}px`, width: `${d}px`, height: `${d}px` });
    clip.append(wave);
    host.append(clip);
    const release = () => {
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
      clip.dataset.released = "";
      clip.addEventListener("transitionend", () => clip.remove());
      setTimeout(() => clip.remove(), 1000);
    };
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
  });
}
