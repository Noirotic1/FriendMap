<script lang="ts">
  export let active: 'map' | 'list' | 'settings' = 'map';
  export let onNav: (v: 'map' | 'list' | 'settings') => void = () => {};
</script>

<nav>
  <button class:active={active === 'map'} on:click={() => onNav('map')}>Map</button>
  <button class:active={active === 'list'} on:click={() => onNav('list')}>List</button>
  <button class:active={active === 'settings'} on:click={() => onNav('settings')}>Settings</button>
</nav>

<style>
  nav { position: fixed; top: 0; left: 0; right: 0; z-index: 1200; display: flex; gap: 4px; padding: 8px; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px); }
  button { background: transparent; color: #ccc; border: 0; padding: 8px 14px; font-size: 14px; cursor: pointer; border-radius: 4px; }
  button.active { background: #2a4a2a; color: #fff; }
</style>
