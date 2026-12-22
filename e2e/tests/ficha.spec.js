import { randomUUID } from 'node:crypto';
import { agregarAlergia, expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

test('cargar un paciente, su alergia y su primera consulta, y editarlo sin perder datos (RF-04, RF-07, RF-11, RF-18, RF-22)', async ({
  page,
}) => {
  const apellido = `E2E ${randomUUID().slice(0, 8)}`;
  const pestana = (nombre) => page.getByRole('button', { name: nombre, exact: true });
  // El valor de un campo de la ficha es el elemento que sigue a su etiqueta.
  const dato = (etiqueta) => page.getByText(etiqueta, { exact: true }).locator('xpath=following-sibling::*[1]');

  await page.goto('/pacientes');
  await page.getByRole('button', { name: '+ Nuevo paciente' }).click();
  await page.getByLabel(/^Nombre/).fill('Prueba');
  await page.getByLabel(/^Apellido/).fill(apellido);
  await page.getByLabel(/^Fecha de nacimiento/).fill('15/03/1990');
  await page.getByLabel(/^Objetivo principal/).fill('Ordenar las comidas');
  await page.getByLabel(/^Medicación actual/).fill('Medicación de prueba');
  await page.getByLabel(/^¿Tiene horno\?/).selectOption('No');
  await page.getByRole('button', { name: 'Guardar paciente' }).click();
  await expect(page.getByRole('heading', { name: `Prueba ${apellido}` })).toBeVisible();
  await expect(dato('Fecha de nacimiento')).toHaveText('15/03/1990');

  await pestana('Información clínica').click();
  await agregarAlergia(page, 'Nueces');

  await pestana('Consultas').click();
  await page.getByRole('button', { name: '+ Nueva consulta' }).click();
  await page.getByLabel(/^Peso/).fill('70');
  await page.getByLabel(/^Talla/).fill('175');
  await page.getByRole('textbox', { name: 'Hábito 1' }).fill('Caminar tres veces por semana');
  await page.getByRole('button', { name: 'Guardar consulta' }).click();
  const consulta = page.getByRole('article');
  await expect(consulta).toContainText('Primera');
  await expect(consulta).toContainText('Caminar tres veces por semana');

  await pestana('Mediciones').click();
  const antropometria = page.getByRole('region', { name: 'Antropometría' });
  await expect(antropometria.getByRole('row').filter({ hasText: 'Talla' })).toContainText('175');
  // 70 kg con 1,75 m.
  await expect(antropometria.getByRole('row').filter({ hasText: 'Peso' })).toContainText('22,9');

  // El guardado reemplaza la ficha completa: lo que no se tocó tiene que seguir.
  await page.getByRole('button', { name: 'Editar paciente' }).click();
  await page.getByLabel(/^Objetivo principal/).fill('Comer más variado');
  await page.getByRole('button', { name: 'Guardar paciente' }).click();
  await expect(dato('Objetivo')).toHaveText('Comer más variado');
  await expect(dato('Fecha de nacimiento')).toHaveText('15/03/1990');
  await pestana('Información clínica').click();
  await expect(dato('Medicación actual')).toHaveText('Medicación de prueba');
  await expect(page.getByText('Nueces', { exact: true })).toBeVisible();
  await pestana('Hábitos y alimentación').click();
  await expect(dato('¿Tiene horno?')).toHaveText('No');
});
