<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import L from 'leaflet';
  import '../lib/leaflet-css';

  let container: HTMLDivElement;
  let map: L.Map | undefined;

  onMount(() => {
    map = L.map(container, { zoomControl: true }).setView([33.0198, -96.6989], 17);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles &copy; Esri', maxZoom: 19 }
    ).addTo(map);
  });

  onDestroy(() => map?.remove());
</script>

<div bind:this={container} class="map" />

<style>
  .map { position: absolute; inset: 0; }
</style>
