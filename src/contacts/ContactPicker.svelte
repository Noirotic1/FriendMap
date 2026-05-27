<script lang="ts">
  import { allContacts } from '../pins/store';
  import type { Contact } from '../lib/types';
  import { createEventDispatcher } from 'svelte';
  export let open = false;
  let q = '';
  const dispatch = createEventDispatcher<{ pick: Contact; close: void }>();
  $: filtered = $allContacts.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
</script>

{#if open}
  <div class="scrim" on:click={() => dispatch('close')}></div>
  <div class="modal">
    <h3>Pick a contact</h3>
    <input bind:value={q} placeholder="Search…" autofocus />
    <ul>
      {#each filtered as c}
        <li on:click={() => dispatch('pick', c)}>
          <strong>{c.name}</strong>
          {#if c.phone}<span class="muted"> · {c.phone}</span>{/if}
        </li>
      {:else}
        <li class="empty">No contacts yet. Import a vCard from Settings.</li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1600; }
  .modal {
    position: fixed; left: 50%; top: 10%; transform: translateX(-50%);
    width: min(420px, 92vw); max-height: 75vh; overflow: hidden; display: flex; flex-direction: column;
    background: #1a1a1a; color: #eee; border-radius: 12px; padding: 16px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5); z-index: 1601;
  }
  h3 { margin: 0 0 8px; }
  input { padding: 8px 10px; background: #222; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; margin-bottom: 8px; }
  ul { list-style: none; padding: 0; margin: 0; overflow-y: auto; }
  li { padding: 10px; border-bottom: 1px solid #2a2a2a; cursor: pointer; }
  li:hover { background: #222; }
  .muted { color: #888; font-size: 12px; }
  .empty { color: #888; text-align: center; padding: 24px; }
</style>
