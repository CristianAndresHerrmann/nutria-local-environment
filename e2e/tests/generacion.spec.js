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
  await page.getByRole('button', { name: `Abrir ficha de Prueba ${paciente.lastName}` }).click();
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
