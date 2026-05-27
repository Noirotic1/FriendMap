<script lang="ts">
  import type { Pin, Person } from '../lib/types';
  import { newId } from '../lib/id';
  import PersonCard from './PersonCard.svelte';
  import CodeCard from './CodeCard.svelte';
  import type { EntryCode } from '../lib/types';
  import PhotoUploader from './PhotoUploader.svelte';
  import ContactPicker from '../contacts/ContactPicker.svelte';
  import type { Contact } from '../lib/types';
  import { zillowSearchUrl } from '../lookup/zillow';

  export let pin: Pin;
  export let onSave: (patch: Partial<Pin>) => void = () => {};
  export let onCancel: () => void = () => {};
  export let onDelete: () => void = () => {};

  let householdName = pin.householdName ?? '';
  let address = pin.address ?? '';
  let notes = pin.notes ?? '';
  let tagsCsv = pin.tags.join(', ');

  let photoFileId = pin.photoFileId;

  $: zillowUrl = zillowSearchUrl(address);

  let people: Person[] = pin.people.map((p) => ({ ...p }));

  let pickerOpen = false;

  function addPerson() {
    people = [...people, { id: newId(), name: '', role: 'Other' }];
  }

  function adoptContact(c: Contact) {
    people = [...people, {
      id: newId(),
      name: c.name,
      role: 'Other',
      phone: c.phone,
      email: c.email,
      contactId: c.id,
    }];
    pickerOpen = false;
  }
  function changePerson(i: number, next: Person) {
    people = people.map((p, idx) => (idx === i ? next : p));
  }
  function removePerson(i: number) {
    people = people.filter((_, idx) => idx !== i);
  }

  let codes: EntryCode[] = pin.codes.map((c) => ({ ...c }));

  function addCode() { codes = [...codes, { id: newId(), type: 'Door', value: '' }]; }
  function changeCode(i: number, next: EntryCode) { codes = codes.map((c, idx) => idx === i ? next : c); }
  function removeCode(i: number) { codes = codes.filter((_, idx) => idx !== i); }

  function save() {
    onSave({
      householdName: householdName.trim() || undefined,
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
      tags: tagsCsv.split(',').map(s => s.trim()).filter(Boolean),
      people,
      codes,
      photoFileId,
    });
  }
</script>

<header>
  <h2>{pin.householdName ?? 'New pin'}</h2>
  <p class="addr">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>
</header>

<PhotoUploader {photoFileId} onChange={(v) => photoFileId = v} />
<label>Household name<input bind:value={householdName} /></label>
<label>Address<input bind:value={address} /></label>
{#if zillowUrl}
  <a class="lookup" href={zillowUrl} target="_blank" rel="noopener">🔍 Lookup owner on Zillow</a>
{/if}
<label>People</label>
<div class="people">
  {#each people as person, i (person.id)}
    <PersonCard {person}
      onChange={(p) => changePerson(i, p)}
      onRemove={() => removePerson(i)} />
  {/each}
  <div class="people-actions">
    <button class="add" on:click={addPerson}>+ Add person</button>
    <button class="add" on:click={() => pickerOpen = true}>+ Pick from contacts</button>
  </div>
  <ContactPicker open={pickerOpen} on:pick={(e) => adoptContact(e.detail)} on:close={() => pickerOpen = false} />
</div>
<label>Entry codes</label>
<div class="codes">
  {#each codes as code, i (code.id)}
    <CodeCard {code}
      onChange={(c) => changeCode(i, c)}
      onRemove={() => removeCode(i)} />
  {/each}
  <button class="add" on:click={addCode}>+ Add code</button>
</div>
<label>Notes<textarea rows="3" bind:value={notes}></textarea></label>
<label>Tags (comma-separated)<input bind:value={tagsCsv} /></label>

<div class="actions">
  <button class="primary" on:click={save}>Save</button>
  <button on:click={onCancel}>Cancel</button>
  <button class="danger" on:click={onDelete}>Delete pin</button>
</div>

<style>
  header h2 { margin: 0 0 2px; }
  .addr { margin: 0 0 12px; color: #888; font-size: 13px; }
  label { display: block; margin-bottom: 10px; font-size: 12px; color: #aaa; text-transform: uppercase; letter-spacing: 0.04em; }
  input, textarea { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px 10px; background: #222; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; }
  .actions { display: flex; gap: 8px; margin-top: 16px; }
  button { background: #2a3a4a; color: #eee; border: 0; padding: 10px 14px; border-radius: 6px; cursor: pointer; }
  .primary { background: #2a4a2a; flex: 1; }
  .danger { background: #4a2a2a; margin-left: auto; }
  .add { width: 100%; background: #2a3a4a; color: #eee; border: 0; padding: 10px; border-radius: 6px; cursor: pointer; margin-bottom: 10px; }
  .people-actions { display: flex; gap: 8px; margin-bottom: 10px; }
  .people-actions .add { flex: 1; }
  .lookup { display: inline-block; margin: -4px 0 12px; padding: 6px 10px; background: #2a3a4a; color: #9bc; text-decoration: none; border-radius: 4px; font-size: 13px; }
</style>
