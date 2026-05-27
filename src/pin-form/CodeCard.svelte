<script lang="ts">
  import type { EntryCode, EntryCodeType } from '../lib/types';
  export let code: EntryCode;
  export let onChange: (next: EntryCode) => void = () => {};
  export let onRemove: () => void = () => {};

  const TYPES: EntryCodeType[] = ['Gate', 'Door', 'Garage', 'Lockbox', 'Other'];
  function patch(p: Partial<EntryCode>) { onChange({ ...code, ...p }); }

  function onTypeChange(e: Event) {
    patch({ type: (e.target as HTMLSelectElement).value as EntryCodeType });
  }
  function onLabelInput(e: Event) {
    patch({ label: (e.target as HTMLInputElement).value || undefined });
  }
  function onValueInput(e: Event) {
    patch({ value: (e.target as HTMLInputElement).value });
  }
</script>

<div class="card">
  <div class="row">
    <select value={code.type} on:change={onTypeChange}>
      {#each TYPES as t}<option value={t}>{t}</option>{/each}
    </select>
    <input placeholder="Label (optional)" value={code.label ?? ''} on:input={onLabelInput} />
    <button class="remove" on:click={onRemove}>✕</button>
  </div>
  <input class="value" placeholder="Code / instructions" value={code.value} on:input={onValueInput} />
</div>

<style>
  .card { background: #2a1e1e; padding: 10px; border-radius: 6px; margin-bottom: 8px; border-left: 3px solid #c66; }
  .row { display: flex; gap: 6px; margin-bottom: 6px; }
  select, input { padding: 8px; background: #1a1a1a; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; box-sizing: border-box; }
  select { flex: 1; } .row input { flex: 2; } .value { width: 100%; }
  .remove { background: #4a2a2a; color: #eee; border: 0; padding: 6px 10px; border-radius: 4px; cursor: pointer; }
</style>
