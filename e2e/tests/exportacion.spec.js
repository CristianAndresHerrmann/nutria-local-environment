import { readFile } from 'node:fs/promises';
import { expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

// Umbral de RNF-12 (DA-68).
const TAMANO_MAXIMO = 500 * 1024;

test('un borrador no se puede exportar (RF-49)', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();
  const borrador = await api.crearBorradorSinBloqueos(paciente);

  await page.goto(`/pacientes/${paciente.id}/planes/${borrador.id}`);
  await expect(page.getByRole('button', { name: 'Aprobar', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Exportar PDF' })).toHaveCount(0);
});

test('exportar un plan aprobado descarga un PDF (RF-49)', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();
  const plan = await api.crearPlanAprobado(paciente);

  await page.goto(`/pacientes/${paciente.id}/planes/${plan.id}`);
  await page.getByRole('button', { name: 'Exportar PDF' }).click();
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('dialog', { name: 'Exportar el plan a PDF' }).getByRole('button', { name: 'Descargar PDF' }).click(),
  ]);

  expect(descarga.suggestedFilename()).toMatch(/\.pdf$/);
  const contenido = await readFile(await descarga.path());
  expect(contenido.subarray(0, 5).toString()).toBe('%PDF-');
  expect(contenido.length).toBeLessThanOrEqual(TAMANO_MAXIMO);
  await expect(page.getByText('PDF descargado.')).toBeVisible();
});
