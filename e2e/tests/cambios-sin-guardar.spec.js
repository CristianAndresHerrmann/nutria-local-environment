import { expect, test } from '../soporte/api.js';

test.beforeEach(({ sesionIniciada: _ }) => {});

const aviso = (page) => page.getByRole('dialog', { name: 'Hay cambios sin guardar' });

// Hace `accion`, comprueba que abre el aviso y lo responde.
async function conAviso(page, accion, respuesta = 'Seguir editando') {
  await accion();
  await expect(aviso(page)).toContainText('¿Salir igual?');
  await aviso(page).getByRole('button', { name: respuesta }).click();
  await expect(aviso(page)).toHaveCount(0);
}

// Recargar solo admite el aviso del navegador. Se dispara desde la página porque no
// termina si se cancela.
async function recargarConAviso(page) {
  const [dialogo] = await Promise.all([
    page.waitForEvent('dialog'),
    page.evaluate(() => { setTimeout(() => window.location.reload()); }),
  ]);
  expect(dialogo.type()).toBe('beforeunload');
  await dialogo.dismiss();
}

const atras = (page) => () => page.evaluate(() => { setTimeout(() => window.history.back()); });

test('editar un paciente y salir pide confirmación solo con cambios (T106)', async ({ page, api }) => {
  const paciente = await api.crearPacienteSinDatosClinicos();
  const ficha = `/pacientes/${paciente.id}`;
  const nombre = page.getByLabel(/^Nombre/);
  const enEdicion = async () => {
    await expect(page).toHaveURL(new RegExp(`${ficha}/editar$`));
    await expect(nombre).toHaveValue('Otro nombre');
  };

  await page.goto(ficha);
  await page.getByRole('button', { name: 'Editar paciente' }).click();
  await nombre.fill('Otro nombre');

  await conAviso(page, () => page.getByRole('button', { name: 'Volver' }).click());
  await enEdicion();
  await conAviso(page, () => page.getByRole('link', { name: 'Pacientes' }).click());
  await enEdicion();
  await conAviso(page, atras(page));
  await enEdicion();
  await recargarConAviso(page);
  await enEdicion();

  // Escape es seguir editando, y no desactiva el aviso.
  for (let vez = 0; vez < 2; vez += 1) {
    await page.getByRole('button', { name: 'Volver' }).click();
    await expect(aviso(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(aviso(page)).toHaveCount(0);
    await enEdicion();
  }

  await conAviso(page, atras(page), 'Salir');
  await expect(page).toHaveURL(new RegExp(`${ficha}$`));
  await expect(page.getByRole('heading', { name: `Prueba ${paciente.lastName}` })).toBeVisible();

  // Sin cambios y después de guardar: si hubiera aviso, no se llegaría a la ficha.
  await page.getByRole('button', { name: 'Editar paciente' }).click();
  await expect(nombre).toHaveValue('Prueba');
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page).toHaveURL(new RegExp(`${ficha}$`));
  await page.getByRole('button', { name: 'Editar paciente' }).click();
  await nombre.fill('Guardado');
  await page.getByRole('button', { name: 'Guardar paciente' }).click();
  await expect(page.getByRole('heading', { name: `Guardado ${paciente.lastName}` })).toBeVisible();
});

test('una consulta a medio cargar no se pierde al cambiar de pestaña (T106)', async ({ page, api }) => {
  const paciente = await api.crearPacienteSinDatosClinicos();
  const pestana = (nombre) => page.getByRole('button', { name: nombre, exact: true });
  const observaciones = page.getByLabel(/^Observaciones/);

  await page.goto(`/pacientes/${paciente.id}?tab=consultas`);
  await page.getByRole('button', { name: '+ Nueva consulta' }).click();
  await observaciones.fill('Observación ficticia');
  await conAviso(page, () => pestana('Mediciones').click());
  await expect(observaciones).toHaveValue('Observación ficticia');

  await page.getByRole('button', { name: 'Guardar consulta' }).click();
  await expect(page.getByRole('article')).toContainText('Observación ficticia');
  await pestana('Mediciones').click();
  await expect(page).toHaveURL(/tab=mediciones$/);
});

// En el celular el menú es otro dialog, que se cierra a la vez que se abre el aviso.
test('salir del editor del plan por el menú pide confirmación, y cerrar sesión no (T106)', async ({ page, api }) => {
  const paciente = await api.crearPacienteConAlergia();
  const { id } = await api.crearBorradorSinBloqueos(paciente);
  const objetivos = page.getByLabel(/^Objetivos/);

  await page.goto(`/pacientes/${paciente.id}/planes/${id}`);
  await page.getByRole('button', { name: 'Editar propuesta' }).click();
  await objetivos.fill('Objetivos ficticios');
  await conAviso(page, () => page.getByRole('link', { name: 'Inicio' }).click());
  await expect(objetivos).toHaveValue('Objetivos ficticios');

  await page.setViewportSize({ width: 390, height: 844 });
  await conAviso(page, async () => {
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.getByRole('dialog', { name: 'Menú principal' }).getByRole('link', { name: 'Inicio' }).click();
  });
  await expect(objetivos).toHaveValue('Objetivos ficticios');
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');

  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
