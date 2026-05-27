import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  webServer: { command: 'npm run dev', port: 5173, reuseExistingServer: true },
  use: { baseURL: 'http://localhost:5173', permissions: ['geolocation'], geolocation: { latitude: 33.0198, longitude: -96.6989 } },
});
