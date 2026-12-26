import { expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

// Camino crítico del Incremento 3 (RF-34, RF-40, RF-43, RF-46). La propuesta
// simulada trae siempre un ítem de texto libre, que bloquea (DA-30). Se ubica por su
// etiqueta y no por su texto, que es un detalle del simulado.
test('generar una propuesta, ver el bloqueo, corregirla y revalidarla', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();

  await page.goto('/');
  await page.getByRole('link', { name: 'Pacientes' }).click();
  await page.getByRole('searchbox', { name: 'Buscar paciente por nombre' }).fill(paciente.lastName);
  await page.getByRole('button', { name: `Prueba ${paciente.lastName}` }).first().click();
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await page.getByRole('button', { name: 'Generar propuesta' }).click();
  await page.getByRole('button', { name: 'Ver propuesta' }).click();

  const aprobar = page.getByRole('button', { name: 'Aprobar', exact: true });
  const noReconocido = page.getByRole('listitem').filter({ hasText: 'No reconocido' });
  await expect(page.getByRole('heading', { name: 'Propuesta de plan alimentario' })).toBeVisible();
  await expect(page.getByText('1 bloqueante', { exact: true })).toBeVisible();
  await expect(noReconocido).toContainText('no está en el catálogo');
  await expect(aprobar).toBeDisabled();
  await expect(aprobar).toHaveAccessibleDescription(/^No se puede aprobar: hay un bloqueo/);

  await page.getByRole('button', { name: 'Editar propuesta' }).click();
  await noReconocido.getByRole('button', { name: /^Reemplazar/ }).click();
  await page.getByRole('searchbox', { name: 'Buscar alimento para el plan' }).fill('Agua mineral');
  await page.getByRole('button', { name: /^Agua mineral/ }).click();

  // Los hallazgos no cambian hasta guardar: los calcula el backend.
  await expect(page.getByText('Hay cambios sin guardar: los hallazgos corresponden')).toBeVisible();
  await expect(page.getByText('1 bloqueante', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();

  await expect(page.getByText('Cambios guardados.')).toBeVisible();
  await expect(page.getByText('0 bloqueantes', { exact: true })).toBeVisible();
  await expect(noReconocido).toHaveCount(0);
  await expect(aprobar).toBeEnabled();
});

// Geometría: jsdom no la comprueba (T100). El simulado pone el bloqueo en la primera
// opción de la primera comida.
test('los accesos se ven al abrir el plan y llevan a la comida y a la opción con el bloqueo (T100)', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();
  const { id } = await api.llamar('POST', `/patients/${paciente.id}/plans/generate`, {});
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(`/pacientes/${paciente.id}/planes/${id}`);

  const accesos = page.getByRole('navigation', { name: 'Ir a una comida' });
  const cena = page.getByRole('heading', { name: 'Cena', exact: true });
  const bloqueo = page.getByText(/no está en el catálogo/);
  await expect(accesos).toBeInViewport({ ratio: 1 });
  await expect(cena).not.toBeInViewport();
  await accesos.getByRole('button', { name: 'Cena' }).click();
  await expect(cena).toBeInViewport({ ratio: 1 });

  for (const abrir of [async () => {}, () => page.getByRole('button', { name: 'Editar propuesta' }).click()]) {
    await abrir();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(bloqueo).not.toBeInViewport();
    await page.getByRole('list', { name: 'Bloqueante: dónde está' }).getByRole('button', { name: 'Desayuno, opción 1' }).click();
    await expect(bloqueo).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('heading', { name: 'Desayuno', exact: true })).toBeInViewport({ ratio: 1 });
  }
});

test('proponer una receta con IA, cambiar una cantidad, incorporarla y guardar el borrador (RF-39)', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();
  const borrador = await api.crearBorradorSinBloqueos(paciente);
  const receta = `Receta IA ${paciente.lastName}`;

  await page.goto(`/pacientes/${paciente.id}/planes/${borrador.id}`);
  const almuerzo = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Almuerzo', exact: true }) });
  await page.getByRole('button', { name: 'Editar propuesta' }).click();
  await almuerzo.getByRole('button', { name: 'Proponer receta con IA' }).click();

  const dialogo = page.getByRole('dialog', { name: 'Receta propuesta con IA' });
  await expect(dialogo.getByText('Propuesta generada con IA.')).toBeVisible();
  await dialogo.getByLabel(/^Nombre/).fill(receta);
  await dialogo.getByRole('textbox', { name: /^Cantidad de/ }).first().fill('2 tazas ficticias');
  await dialogo.getByRole('button', { name: 'Incorporar al plan' }).click();

  await expect(dialogo).toHaveCount(0);
  await expect(almuerzo).toContainText(receta);
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados.')).toBeVisible();
  await page.reload();
  await expect(almuerzo).toContainText(receta);

  // Sin marcar la casilla queda fuera del catálogo: solo aparece entre las no disponibles.
  const [guardada] = (await api.llamar('GET', '/recipes?includeUnavailable=true')).filter(({ name }) => name === receta);
  expect(guardada).toMatchObject({ origin: 'ai_generated', availableInCatalog: false, own: true });
  expect(guardada.ingredients[0].quantityDescription).toBe('2 tazas ficticias');
});
