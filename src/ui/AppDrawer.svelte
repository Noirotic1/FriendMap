<script lang="ts">
  export let active: 'map' | 'list' | 'settings' = 'map';
  export let onNav: (v: 'map' | 'list' | 'settings') => void = () => {};
  let open = false;
  function pick(v: 'map' | 'list' | 'settings') { onNav(v); open = false; }
</script>

<div class="drawer" class:open>
  {#if open}
    <button class="item" class:active={active === 'settings'} on:click={() => pick('settings')}>⚙ Settings</button>
    <button class="item" class:active={active === 'list'} on:click={() => pick('list')}>≡ List</button>
    <button class="item" class:active={active === 'map'} on:click={() => pick('map')}>🗺 Map</button>
  {/if}
  <button class="toggle" on:click={() => open = !open} aria-label={open ? 'close menu' : 'open menu'}>
    {open ? '✕' : '☰'}
  </button>
</div>

<style>
  .drawer {
    position: fixed; bottom: 16px; right: 16px; z-index: 1200;
    display: flex; flex-direction: column; gap: 8px; align-items: flex-end;
  }
  .toggle {
    width: 48px; height: 48px; border-radius: 50%; border: 0;
    background: #1e88e5; color: white; font-size: 20px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    cursor: pointer;
  }
  .item {
    background: rgba(20,20,20,0.92); color: #eee; border: 0;
    padding: 10px 16px; border-radius: 22px;
    font-size: 14px; cursor: pointer;
    box-shadow: 0 2px 8px rgba(0,0,0,0.5);
    backdrop-filter: blur(8px);
    animation: slidein 0.18s ease-out;
  }
  .item.active { background: #2a4a2a; color: #fff; }
  @keyframes slidein {
    from { transform: translateX(8px); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
</style>
