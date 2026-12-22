import { expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

test('aprobar un plan, verlo en solo lectura y crear uno nuevo a partir de él (RF-42, RF-48)', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();
  const borrador = await api.crearBorradorSinBloqueos(paciente);
  const urlDelPlan = `/pacientes/${paciente.id}/planes/${borrador.id}`;
  const editar = page.getByRole('button', { name: 'Editar propuesta' });
  const aprobar = page.getByRole('button', { name: 'Aprobar', exact: true });

  await page.goto(urlDelPlan);
  await expect(editar).toBeVisible();
  await aprobar.click();
  const dialogo = page.getByRole('dialog', { name: 'Aprobar el plan' });
  // Con datos clínicos registrados no se pide la confirmación de RF-45.
  await expect(dialogo.getByRole('checkbox')).toHaveCount(0);
  await dialogo.getByRole('button', { name: 'Aprobar plan' }).click();
  await expect(page.getByText('Plan aprobado.')).toBeVisible();

  // En solo lectura, también al volver a abrirlo.
  for (const abrir of [async () => {}, () => page.reload()]) {
    await abrir();
    await expect(page.getByRole('heading', { name: 'Plan alimentario', exact: true })).toBeVisible();
    await expect(page.getByText(/^Aprobado el /)).toBeVisible();
    await expect(editar).toHaveCount(0);
    await expect(aprobar).toHaveCount(0);
  }

  await page.getByRole('button', { name: 'Crear plan nuevo a partir de este' }).click();
  await expect(page.getByText('Versión 2', { exact: true })).toBeVisible();
  await expect(page).not.toHaveURL(new RegExp(borrador.id));
  await expect(page.getByText('Borrador', { exact: true })).toBeVisible();
  await expect(page.getByText('Creado a partir de la versión 1')).toBeVisible();
  await expect(editar).toBeVisible();

  // La copia es un borrador: el vigente sigue siendo el aprobado.
  await page.getByRole('button', { name: 'Volver a la ficha' }).click();
  await expect(page.getByRole('region', { name: 'Plan vigente' })).toContainText('Versión 1');
});

test('aprobar sin datos clínicos exige la confirmación (RF-45)', async ({ page, api }) => {
  const paciente = await api.crearPacienteSinDatosClinicos();
  const borrador = await api.crearBorradorSinBloqueos(paciente);

  await page.goto(`/pacientes/${paciente.id}/planes/${borrador.id}`);
  await expect(page.getByRole('status').filter({ hasText: 'No hay patologías, alergias' })).toBeVisible();
  await page.getByRole('button', { name: 'Aprobar', exact: true }).click();

  const dialogo = page.getByRole('dialog', { name: 'Aprobar el plan' });
  const confirmar = dialogo.getByRole('button', { name: 'Aprobar plan' });
  await expect(confirmar).toBeDisabled();
  await dialogo.getByRole('checkbox', { name: 'Confirmo que el paciente no tiene datos clínicos' }).check();
  await confirmar.click();

  await expect(page.getByText('Plan aprobado.')).toBeVisible();
  await expect(page.getByText(/^Aprobado el /)).toBeVisible();
});
