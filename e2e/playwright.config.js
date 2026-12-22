import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  outputDir: './resultados',
  // Cada prueba crea su paciente: no comparten datos ni dependen del orden.
  fullyParallel: true,
  workers: 2,
  // Sin reintentos: una prueba inestable se tiene que ver.
  retries: 0,
  // Una falla se informa enseguida; la generación simulada responde en menos de 1 s.
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://frontend',
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
