<script lang="ts">
  export let open = false;
  export let onClose: () => void = () => {};
</script>

{#if open}
  <div class="scrim" on:click={onClose}></div>
  <div class="sheet">
    <button class="close" on:click={onClose} aria-label="close">×</button>
    <slot />
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 1500; }
  .sheet {
    position: fixed; left: 0; right: 0; bottom: 0; max-height: 85vh; overflow-y: auto;
    background: #1a1a1a; color: #eee; z-index: 1501;
    border-top-left-radius: 16px; border-top-right-radius: 16px;
    padding: 18px 18px 32px;
    animation: slide 0.2s ease-out;
  }
  .close { position: absolute; right: 12px; top: 12px; background: transparent; color: #eee; border: 0; font-size: 24px; cursor: pointer; }
  @keyframes slide { from { transform: translateY(100%); } to { transform: translateY(0); } }
</style>
