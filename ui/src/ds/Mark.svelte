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
    width: calc(var(--w-lead) - var(--s-2));
    height: calc(var(--w-lead) - var(--s-2));
    border-radius: 50%;
    background: color-mix(in srgb, var(--hue) 14%, var(--surface));
    color: color-mix(in srgb, var(--hue) 60%, var(--text));
    font-size: calc(var(--fs-lead) - var(--s-0));
    font-weight: var(--fw-title);
    letter-spacing: 0;
  }
</style>
