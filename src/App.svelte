<script lang="ts">
  import { onMount } from 'svelte';
  import MapView from './map/MapView.svelte';
  import SearchBar from './ui/SearchBar.svelte';
  import PinSheet from './pin-form/PinSheet.svelte';
  import ViewMode from './pin-form/ViewMode.svelte';
  import { addPin, pinsStore, getPin } from './pins/store';
  import type { Pin } from './lib/types';

  let mapApi: { flyTo: (lat: number, lng: number, zoom?: number) => void } | undefined;
  let selectedId: string | undefined;
  $: selectedPin = selectedId ? getPin(selectedId) : undefined;

  onMount(() => { pinsStore.hydrate(); });

  function onPick(e: CustomEvent<{ lat: number; lng: number; label: string }>) {
    const { lat, lng, label } = e.detail;
    mapApi?.flyTo(lat, lng, 18);
    const p = addPin({ lat, lng, address: label });
    selectedId = p.id;
  }

  function onTap(e: CustomEvent<Pin>) { selectedId = e.detail.id; }
  function onClose() { selectedId = undefined; }
</script>

<MapView bind:api={mapApi} on:tap={onTap} />
<SearchBar on:pick={onPick} />

<PinSheet open={!!selectedPin} onClose={onClose}>
  {#if selectedPin}
    <ViewMode pin={selectedPin} onEdit={() => { /* Task 10 wires edit mode */ }} />
  {/if}
</PinSheet>

<style>
  :global(html, body) { margin: 0; height: 100%; background: #000; }
</style>
