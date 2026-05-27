<script lang="ts">
  import { onMount } from 'svelte';
  import MapView from './map/MapView.svelte';
  import SearchBar from './ui/SearchBar.svelte';
  import PinSheet from './pin-form/PinSheet.svelte';
  import ViewMode from './pin-form/ViewMode.svelte';
  import EditMode from './pin-form/EditMode.svelte';
  import { addPin, pinsStore, getPin, updatePin, deletePin } from './pins/store';
  import type { Pin } from './lib/types';
  import Nav from './ui/Nav.svelte';
  import ListView from './ui/ListView.svelte';
  import SettingsView from './ui/SettingsView.svelte';
  import { authState } from './drive-sync/gis';
  import { hydrateFromDrive } from './drive-sync/sync';
  import IosInstallHint from './pwa/IosInstallHint.svelte';
  let view: 'map' | 'list' | 'settings' = 'map';
  function openFromList(e: CustomEvent<Pin>) {
    selectedId = e.detail.id;
    mapApi?.flyTo(e.detail.lat, e.detail.lng, 18);
    view = 'map';
  }

  let mapApi: { flyTo: (lat: number, lng: number, zoom?: number) => void } | undefined;
  let selectedId: string | undefined;
  $: selectedPin = selectedId ? getPin(selectedId) : undefined;

  onMount(async () => {
    await pinsStore.hydrate();
    const { token } = await import('./drive-sync/gis');
    if (token()) await hydrateFromDrive();
  });

  authState.subscribe((s) => {
    if (s.token) void hydrateFromDrive();
  });

  function onPick(e: CustomEvent<{ lat: number; lng: number; label: string }>) {
    const { lat, lng, label } = e.detail;
    mapApi?.flyTo(lat, lng, 18);
    const p = addPin({ lat, lng, address: label });
    selectedId = p.id;
  }

  function onTap(e: CustomEvent<Pin>) { selectedId = e.detail.id; }
  let editing = false;
  function startEdit() { editing = true; }
  function close() { selectedId = undefined; editing = false; }
  function save(patch: Partial<Pin>) {
    if (selectedId) updatePin(selectedId, patch);
    editing = false;
  }
  function del() { if (selectedId) deletePin(selectedId); close(); }
</script>

<Nav active={view} onNav={(v) => view = v} />
<MapView bind:api={mapApi} on:tap={onTap} />
{#if view === 'map'}
  <SearchBar on:pick={onPick} />
{/if}
{#if view === 'list'}
  <ListView on:open={openFromList} />
{/if}
{#if view === 'settings'}
  <SettingsView />
{/if}

<PinSheet open={!!selectedPin} onClose={close}>
  {#if selectedPin}
    {#if editing}
      <EditMode pin={selectedPin} onSave={save} onCancel={() => editing = false} onDelete={del} />
    {:else}
      <ViewMode pin={selectedPin} onEdit={startEdit} />
    {/if}
  {/if}
</PinSheet>

<IosInstallHint />

<style>
  :global(html, body) { margin: 0; height: 100%; background: #000; }
</style>
