<script lang="ts">
  import { hue, initials } from "./mark";

  // A person's mark: their initials on a tint of their hue.
  let { name }: { name: string } = $props();

  const m = $derived(initials(name));
</script>

<span class="person" style:--hue={hue(m)} aria-hidden="true">{m}</span>

<style>
  .person {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: var(--w-person);
    height: var(--w-person);
    border-radius: 50%;
    background: color-mix(in srgb, var(--hue) var(--mark-tint), var(--surface));
    color: color-mix(in srgb, var(--hue) var(--mark-ink), var(--mark-ink-base));
    font-size: var(--fs-person);
    font-weight: var(--fw-title);
    letter-spacing: 0;
  }
</style>
