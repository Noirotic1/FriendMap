import App from './App.svelte'

const app = new App({
  target: document.getElementById('app')!,
})

export default app

import { registerSW } from 'virtual:pwa-register';
registerSW({ immediate: true });
