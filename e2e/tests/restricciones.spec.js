import { agregarAlergia, expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

test('una alergia registrada después bloquea un borrador que se podía aprobar (RF-43, RF-46)', async ({
  page,
  api,
}) => {
  const paciente = await api.crearPacienteSinDatosClinicos();
  const borrador = await api.crearBorradorSinBloqueos(paciente);
  const alimento = borrador.meals
    .flatMap(({ options }) => options)
    .flatMap(({ items }) => items)
    .find(({ type }) => type === 'food').foodName;
  const plan = `/pacientes/${paciente.id}/planes/${borrador.id}`;
  const aprobar = page.getByRole('button', { name: 'Aprobar', exact: true });

  await page.goto(plan);
  await expect(page.getByText('0 bloqueantes', { exact: true })).toBeVisible();
  await expect(aprobar).toBeEnabled();

  await page.getByRole('button', { name: 'Volver a la ficha' }).click();
  await page.getByRole('button', { name: 'Información clínica', exact: true }).click();
  await agregarAlergia(page, alimento);

  // El borrador no se tocó: el bloqueo sale de la condición nueva.
  await page.goto(plan);
  const item = page.getByRole('listitem').filter({ has: page.getByText(alimento, { exact: true }) });
  await expect(item.first()).toContainText('Bloqueante');
  await expect(item.first()).toContainText(`alergia del paciente (${alimento})`);
  await expect(aprobar).toBeDisabled();
});
