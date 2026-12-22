import { randomUUID } from 'node:crypto';
import { expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

// Alimentos del seed, con su cantidad en la receta.
const INGREDIENTES = [
  ['Lentejas', '1 taza'],
  ['Zapallo', '2 rodajas'],
];

test('crear una receta propia y usarla en un plan (RF-27, RF-40)', async ({ page, api }) => {
  const paciente = await api.crearPacienteSinDatosClinicos();
  // Antes que la receta: así la propuesta no puede traerla sola.
  const borrador = await api.crearBorradorSinBloqueos(paciente);
  const receta = `Receta E2E ${randomUUID().slice(0, 8)}`;

  await page.goto('/catalogos/recetas');
  await page.getByRole('button', { name: '+ Nueva receta' }).click();
  await page.getByLabel(/^Nombre/).fill(receta);
  await page.getByRole('checkbox', { name: 'Almuerzo' }).check();
  for (const [alimento, cantidad] of INGREDIENTES) {
    await page.getByRole('searchbox', { name: 'Buscar alimento para agregar como ingrediente' }).fill(alimento);
    await page
      .getByRole('button')
      .filter({ has: page.getByText(alimento, { exact: true }) })
      .click();
    await page.getByRole('textbox', { name: `Cantidad de ${alimento}` }).fill(cantidad);
  }
  await page.getByRole('button', { name: 'Guardar receta' }).click();

  await expect(page.getByRole('heading', { name: receta })).toBeVisible();
  for (const [alimento, cantidad] of INGREDIENTES) {
    await expect(
      page.getByRole('listitem').filter({ has: page.getByText(alimento, { exact: true }) }),
    ).toContainText(cantidad);
  }

  await page.goto(`/pacientes/${paciente.id}/planes/${borrador.id}`);
  const almuerzo = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Almuerzo', exact: true }) });
  await expect(almuerzo).toBeVisible();
  await expect(almuerzo).not.toContainText(receta);
  await page.getByRole('button', { name: 'Editar propuesta' }).click();
  await almuerzo.getByRole('button', { name: 'Agregar ítem' }).first().click();
  await almuerzo.getByRole('radio', { name: 'Receta' }).check();
  await almuerzo.getByRole('searchbox', { name: 'Buscar receta para el plan' }).fill(receta);
  await almuerzo.getByRole('button', { name: receta, exact: true }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados.')).toBeVisible();

  await page.reload();
  await expect(almuerzo).toContainText(receta);
  await expect(page.getByText('0 bloqueantes', { exact: true })).toBeVisible();
});
