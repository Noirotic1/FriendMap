<script lang="ts">
  import { allPins } from '../pins/store';
  import { createEventDispatcher } from 'svelte';
  import type { Pin } from '../lib/types';
  const dispatch = createEventDispatcher<{ open: Pin }>();
  let q = '';
  $: filtered = $allPins
    .filter((p) => {
      if (!q) return true;
      const hay = [p.householdName, p.address, ...p.people.map((x) => x.name), ...p.tags].join(' ').toLowerCase();
      return hay.includes(q.toLowerCase());
    })
    .slice()
    .sort((a, b) => (a.householdName ?? a.address ?? '').localeCompare(b.householdName ?? b.address ?? ''));
</script>

<div class="view">
  <h2>List</h2>
  <input bind:value={q} placeholder="Search households, people, tags…" />
  <ul>
    {#each filtered as p}
      <li on:click={() => dispatch('open', p)}>
        <div class="title">{p.householdName ?? '(unnamed)'}</div>
        <div class="addr">{p.address ?? `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`}</div>
        {#if p.people.length}
          <div class="people">{p.people.map((x) => x.name).filter(Boolean).join(', ')}</div>
        {/if}
      </li>
    {:else}
      <li class="empty">
        <div class="empty-title">No pins yet</div>
        <div class="empty-hint">Tap the <strong>☰</strong> button → Map, then long-press a spot on the map to drop your first pin.</div>
      </li>
    {/each}
  </ul>
</div>

<style>
  .view {
  position: fixed; inset: 0; background: #111; color: #eee;
  padding: 16px; padding-bottom: 80px;
  overflow-y: auto; z-index: 1100;
  animation: slidein 0.22s ease-out;
}
@keyframes slidein {
  from { transform: translateX(8%); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
}
  input { width: 100%; padding: 10px 12px; box-sizing: border-box; background: #222; color: #eee; border: 1px solid #333; border-radius: 6px; font-size: 15px; }
  ul { list-style: none; padding: 0; margin: 16px 0 0; }
  li { padding: 12px; background: #1a1a1a; border-radius: 6px; margin-bottom: 8px; cursor: pointer; }
  .title { font-weight: 600; }
  .addr { color: #888; font-size: 13px; margin-top: 2px; }
  .people { color: #9bc; font-size: 13px; margin-top: 4px; }
  h2 { margin: 0 0 12px; font-size: 22px; }
  .empty { color: #888; text-align: center; padding: 48px 16px; background: transparent; }
  .empty-title { font-size: 18px; color: #ccc; margin-bottom: 8px; }
  .empty-hint { font-size: 14px; line-height: 1.5; }
</style>
