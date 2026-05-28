<script lang="ts">
  import { fileStore, allPins, allContacts } from '../pins/store';
  import { parseVcard } from '../contacts/vcard';
  import { mergeContacts } from '../contacts/store';
  import SignInButton from '../drive-sync/SignInButton.svelte';
  import { authState } from '../drive-sync/gis';
  import { syncState, refreshFromRemote, forceOverwrite } from '../drive-sync/sync';

  let status = '';

  async function onImport(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const text = await f.text();
    const parsed = parseVcard(text);
    const r = mergeContacts(parsed);
    status = `Imported ${parsed.length} contacts (${r.added} new, ${r.updated} updated).`;
  }
</script>

<div class="view">
  <h2>Settings</h2>

  <section>
    <h3>Sync</h3>
    <div class="signin-row"><SignInButton /></div>
    {#if $authState.token}<p class="status">Signed in. Token expires {new Date($authState.expiresAt ?? 0).toLocaleTimeString()}.</p>{/if}
    <p class="status">
      Sync: <strong>{$syncState.kind}</strong>
      {#if $syncState.kind === 'error'}<span>: {$syncState.message}</span>{/if}
    </p>
    {#if $syncState.kind === 'conflict'}
      <p>Your other device has newer data.</p>
      <button on:click={refreshFromRemote}>Refresh (discard local)</button>
      <button on:click={forceOverwrite}>Overwrite remote</button>
    {/if}
  </section>

  <section>
    <h3>vCard import</h3>
    <label class="filebtn">
      Import .vcf file
      <input type="file" accept=".vcf,text/vcard" on:change={onImport} hidden />
    </label>
    {#if status}<p class="status">{status}</p>{/if}
  </section>

  <section>
    <h3>Stats</h3>
    <p>{$allPins.length} pins · {$allContacts.length} contacts</p>
    <p class="muted">Device ID: <code>{$fileStore.deviceId}</code></p>
    <p class="muted">Last local save: {$fileStore.updatedAt}</p>
  </section>
</div>

<style>
  .view {
  position: fixed; inset: 0; background: #111; color: #eee;
  padding: 16px; padding-bottom: 80px;
  overflow-y: auto; z-index: 1100;
  animation: slidein 0.22s ease-out;
}
@keyframes slidein {
  from { transform: translateX(8%); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
}
  section {
  background: #1a1a1a;
  border: 1px solid #2a2a2a;
  border-radius: 10px;
  padding: 14px 16px;
  margin-bottom: 14px;
}
  h2 { margin: 0 0 18px; font-size: 22px; }
  h3 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; color: #aaa; letter-spacing: 0.05em; }
  .muted { color: #888; font-size: 13px; }
  .filebtn { display: inline-block; background: #2a3a4a; padding: 10px 14px; border-radius: 6px; cursor: pointer; }
  .status { margin-top: 8px; color: #9c9; font-size: 13px; }
  code { background: #1a1a1a; padding: 2px 6px; border-radius: 3px; }
  .signin-row { display: flex; justify-content: center; margin: 6px 0 8px; }
</style>
