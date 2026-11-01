/**
 * RECORRIDOS: simulaciones de punta a punta con personas de prueba, en un teléfono de 390 px.
 * Corren en GitHub en cada PR (job "Recorridos") contra una Supabase local. Ver README.md.
 */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.recorrido.ts',
  globalSetup: './preparar.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { outputFolder: 'reporte', open: 'never' }]],
  outputDir: 'resultados',
  use: {
    ...devices['iPhone 13'],
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    baseURL: 'http://localhost:3000',
    locale: 'es-GT',
    timezoneId: 'America/Guatemala',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run start',
    cwd: '..',
    url: 'http://localhost:3000',
    timeout: 120_000,
    reuseExistingServer: false,
    // El buscador usa lugares de prueba en vez del mapa real (solo funciona con la base local).
    env: { ...(process.env as Record<string, string>), DORA_LUGARES_SIMULADOS: '1' },
  },
});
