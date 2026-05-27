<script lang="ts">
  import MapView from './map/MapView.svelte';
  import SearchBar from './ui/SearchBar.svelte';
  import { addPin } from './pins/store';
  import { onMount } from 'svelte';
  import { pinsStore } from './pins/store';

  let mapApi: { flyTo: (lat: number, lng: number, zoom?: number) => void } | undefined;

  onMount(() => { pinsStore.hydrate(); });

  function onPick(e: CustomEvent<{ lat: number; lng: number; label: string }>) {
    const { lat, lng, label } = e.detail;
    mapApi?.flyTo(lat, lng, 18);
    addPin({ lat, lng, address: label });
  }
</script>

<MapView bind:api={mapApi} />
<SearchBar on:pick={onPick} />

<style>
  :global(html, body) { margin: 0; height: 100%; }
</style>
