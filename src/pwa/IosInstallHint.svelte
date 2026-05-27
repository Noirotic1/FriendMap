<script lang="ts">
  import { onMount } from 'svelte';
  let show = false;
  onMount(() => {
    const dismissed = localStorage.getItem('friendmap:ios-hint-dismissed') === '1';
    const isStandalone = (window.navigator as { standalone?: boolean }).standalone || window.matchMedia('(display-mode: standalone)').matches;
    const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
    show = isIos && !isStandalone && !dismissed;
  });
  function dismiss() { localStorage.setItem('friendmap:ios-hint-dismissed', '1'); show = false; }
</script>

{#if show}
  <div class="hint">
    <span>📲 Install: tap Share, then "Add to Home Screen"</span>
    <button on:click={dismiss}>Got it</button>
  </div>
{/if}

<style>
  .hint {
    position: fixed; left: 12px; right: 12px; bottom: 12px;
    background: rgba(30,136,229,0.95); color: white; padding: 12px 14px;
    border-radius: 10px; display: flex; gap: 12px; align-items: center;
    z-index: 1700; box-shadow: 0 4px 16px rgba(0,0,0,0.4);
  }
  button { background: rgba(0,0,0,0.2); color: white; border: 0; padding: 6px 12px; border-radius: 6px; cursor: pointer; }
</style>
