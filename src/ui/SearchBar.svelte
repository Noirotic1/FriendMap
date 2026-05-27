<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { searchAddress, type GeocodeResult } from '../map/geocode';

  const dispatch = createEventDispatcher<{ pick: GeocodeResult }>();
  let q = '';
  let results: GeocodeResult[] = [];
  let open = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function onInput() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => { results = await searchAddress(q); open = results.length > 0; }, 350);
  }

  function pick(r: GeocodeResult) { dispatch('pick', r); q = r.label; open = false; }
</script>

<div class="wrap">
  <input bind:value={q} on:input={onInput} on:focus={() => open = results.length > 0} placeholder="Search address…" />
  {#if open}
    <ul class="dropdown">
      {#each results as r}
        <li on:click={() => pick(r)}>{r.label}</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .wrap { position: absolute; top: 12px; left: 12px; right: 12px; z-index: 1000; max-width: 460px; }
  input { width: 100%; padding: 10px 12px; border: 0; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); font-size: 15px; }
  .dropdown { list-style: none; padding: 0; margin: 4px 0 0; background: white; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.2); max-height: 320px; overflow-y: auto; }
  .dropdown li { padding: 10px 12px; cursor: pointer; border-bottom: 1px solid #eee; font-size: 14px; }
  .dropdown li:hover { background: #f3f6fb; }
</style>
