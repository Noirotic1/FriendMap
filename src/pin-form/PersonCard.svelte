<script lang="ts">
  import type { Person, Role } from '../lib/types';
  export let person: Person;
  export let onChange: (next: Person) => void = () => {};
  export let onRemove: () => void = () => {};

  const ROLES: Role[] = ['Husband', 'Wife', 'Partner', 'Child', 'Pet', 'Other'];

  function patch(p: Partial<Person>) { onChange({ ...person, ...p }); }

  function onNameInput(e: Event) { patch({ name: (e.target as HTMLInputElement).value }); }
  function onRoleChange(e: Event) { patch({ role: (e.target as HTMLSelectElement).value as Role }); }
  function onAgeInput(e: Event) { patch({ age: parseFloat((e.target as HTMLInputElement).value) || undefined }); }
  function onBreedInput(e: Event) { patch({ breed: (e.target as HTMLInputElement).value || undefined }); }
  function onPhoneInput(e: Event) { patch({ phone: (e.target as HTMLInputElement).value || undefined }); }
  function onEmailInput(e: Event) { patch({ email: (e.target as HTMLInputElement).value || undefined }); }
  function onNotesInput(e: Event) { patch({ notes: (e.target as HTMLInputElement).value || undefined }); }
</script>

<div class="card">
  <div class="row">
    <input class="name" placeholder="Name" value={person.name} on:input={onNameInput} />
    <select value={person.role} on:change={onRoleChange}>
      {#each ROLES as r}<option value={r}>{r}</option>{/each}
    </select>
    <button class="remove" on:click={onRemove} aria-label="remove">✕</button>
  </div>

  {#if person.role === 'Child'}
    <input class="small" placeholder="Age" type="number" value={person.age ?? ''} on:input={onAgeInput} />
  {:else if person.role === 'Pet'}
    <input placeholder="Type / breed" value={person.breed ?? ''} on:input={onBreedInput} />
  {:else}
    <input placeholder="Phone" value={person.phone ?? ''} on:input={onPhoneInput} />
    <input placeholder="Email (optional)" value={person.email ?? ''} on:input={onEmailInput} />
    <input placeholder="Notes (optional)" value={person.notes ?? ''} on:input={onNotesInput} />
  {/if}
</div>

<style>
  .card { background: #222; padding: 10px; border-radius: 6px; margin-bottom: 8px; }
  .row { display: flex; gap: 6px; margin-bottom: 6px; }
  .name { flex: 2; }
  select { flex: 1; }
  .remove { background: #4a2a2a; color: #eee; border: 0; padding: 6px 10px; border-radius: 4px; cursor: pointer; }
  input, select { padding: 8px; background: #1a1a1a; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; box-sizing: border-box; width: 100%; }
  .small { width: 80px !important; }
  input + input { margin-top: 4px; }
</style>
