<script lang="ts">
  import { newId } from '../lib/id';
  import { rememberLocalPhoto, urlFor } from '../lib/photoLocal';
  export let photoFileId: string | undefined;
  export let onChange: (next: string | undefined) => void = () => {};

  $: previewUrl = urlFor(photoFileId);

  function onPick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const id = newId();
    rememberLocalPhoto(f, id);
    onChange(id);
  }
</script>

<div class="wrap">
  {#if previewUrl}
    <img src={previewUrl} alt="house" />
    <button on:click={() => onChange(undefined)}>Remove</button>
  {:else}
    <label class="picker">
      Add house photo
      <input type="file" accept="image/*" capture="environment" on:change={onPick} hidden />
    </label>
  {/if}
</div>

<style>
  .wrap { display: flex; gap: 10px; align-items: center; margin-bottom: 12px; }
  img { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; }
  .picker { background: #2a3a4a; color: #eee; padding: 10px 14px; border-radius: 6px; cursor: pointer; }
  button { background: #4a2a2a; color: #eee; border: 0; padding: 8px 12px; border-radius: 6px; cursor: pointer; }
</style>
