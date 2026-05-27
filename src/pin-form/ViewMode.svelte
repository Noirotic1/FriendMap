<script lang="ts">
  import type { Pin, EntryCode } from '../lib/types';
  import { urlFor, hydratePhotoUrl } from '../lib/photoLocal';
  import { onMount } from 'svelte';
  export let pin: Pin;
  export let onEdit: () => void = () => {};

  let photoUrl: string | undefined;
  $: photoUrl = urlFor(pin.photoFileId);
  onMount(() => { if (pin.photoFileId) void hydratePhotoUrl(pin.photoFileId).then(() => { photoUrl = urlFor(pin.photoFileId); }); });
  let revealed = new Set<string>();
  function toggle(c: EntryCode) {
    revealed.has(c.id) ? revealed.delete(c.id) : revealed.add(c.id);
    revealed = revealed;
  }
</script>

<header>
  {#if photoUrl}<img class="house" src={photoUrl} alt="house" />{/if}
  <div>
    <h2>{pin.householdName ?? 'Unnamed household'}</h2>
    <p class="addr">{pin.address ?? `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`}</p>
  </div>
  <button on:click={onEdit}>✏️ Edit</button>
</header>

{#if pin.people.length}
  <section>
    <div class="label">People</div>
    {#each pin.people as p}
      <div class="card">
        <div class="row"><span>{p.name || '(unnamed)'}</span><span class="muted">{p.role}{p.age != null ? ` · age ${p.age}` : ''}{p.breed ? ` · ${p.breed}` : ''}</span></div>
        {#if p.phone}<div class="phone">📞 {p.phone}</div>{/if}
        {#if p.email}<div class="muted">{p.email}</div>{/if}
      </div>
    {/each}
  </section>
{/if}

{#if pin.codes.length}
  <section class="codes">
    <div class="label">🔒 Entry info</div>
    {#each pin.codes as c}
      <div class="code-row">
        <span class="type">{c.type}{c.label ? ` · ${c.label}` : ''}:</span>
        {#if revealed.has(c.id)}
          <span class="val">{c.value}</span>
        {:else}
          <button class="reveal" on:click={() => toggle(c)}>tap to reveal</button>
        {/if}
      </div>
    {/each}
  </section>
{/if}

{#if pin.notes}
  <section><div class="label">Notes</div><p>{pin.notes}</p></section>
{/if}

{#if pin.tags.length}
  <section class="tags">
    {#each pin.tags as t}<span class="tag">{t}</span>{/each}
  </section>
{/if}

<style>
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 12px; }
  header h2 { margin: 0; font-size: 18px; }
  .addr { margin: 2px 0 0; color: #888; font-size: 13px; }
  button { background: #2a3a4a; color: #eee; border: 0; padding: 8px 12px; border-radius: 6px; cursor: pointer; }
  .label { text-transform: uppercase; font-size: 11px; color: #888; letter-spacing: 0.05em; margin-top: 14px; margin-bottom: 6px; }
  .card { background: #222; padding: 10px; border-radius: 6px; margin-bottom: 6px; }
  .row { display: flex; justify-content: space-between; }
  .muted { color: #888; font-size: 12px; }
  .phone { color: #9bc; font-size: 13px; margin-top: 2px; }
  .codes { background: #2a1e1e; padding: 10px; border-radius: 6px; border-left: 3px solid #c66; }
  .code-row { display: flex; gap: 8px; align-items: baseline; margin-bottom: 4px; }
  .type { color: #ddd; }
  .val { background: black; padding: 2px 6px; border-radius: 3px; }
  .reveal { background: #333; color: #aaa; padding: 2px 8px; font-size: 12px; }
  .tags { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 12px; }
  .tag { background: #2a4a2a; color: #9c9; padding: 3px 10px; border-radius: 12px; font-size: 12px; }
  .house { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; margin-right: 10px; }
</style>
