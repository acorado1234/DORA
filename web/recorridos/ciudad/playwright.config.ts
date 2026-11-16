/**
 * CIUDAD SIMULADA: DORA llena con 21 agentes de prueba, vista desde el teléfono de cada uno.
 * Corre en GitHub (workflow "Ciudad simulada") contra una Supabase local. Ver ciudad/README.md.
 */
import { defineConfig } from '@playwright/test';
import base from '../playwright.config';

export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: '**/*.simulacion.ts',
  globalSetup: './poblar.ts',
  outputDir: 'resultados',
  reporter: [['list']],
  webServer: { ...base.webServer, cwd: '../..' } as typeof base.webServer,
});
