<script lang="ts">
  import { authState, signIn, signOut } from './gis';
</script>

{#if $authState.token}
  <button on:click={signOut}>Sign out</button>
{:else}
  <button class="primary" on:click={signIn}>Sign in with Google</button>
{/if}

<style>
  button { background: #2a3a4a; color: #eee; border: 0; padding: 10px 16px; border-radius: 6px; cursor: pointer; font-size: 14px; }
  .primary { background: #1e88e5; color: white; }
</style>
