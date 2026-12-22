import { CUENTA, expect, test } from '../soporte/api.js';

test('entrar con la contraseña correcta, volver a la página pedida y cerrar la sesión (RNF-05)', async ({
  page,
  api,
}) => {
  const paciente = await api.crearPacienteSinDatosClinicos();
  const ficha = `/pacientes/${paciente.id}`;
  const ingresar = page.getByRole('button', { name: 'Iniciar sesión' });
  const contrasena = page.getByRole('textbox', { name: /^Contraseña/ });
  const nombre = page.getByRole('heading', { name: `Prueba ${paciente.lastName}` });

  await page.goto(ficha);
  await expect(page).toHaveURL(/\/login$/);

  await page.getByRole('textbox', { name: /^Correo electrónico/ }).fill(CUENTA.email);
  await contrasena.fill('otra-contraseña');
  await ingresar.click();
  await expect(page.getByRole('alert')).toHaveText('Credenciales inválidas');
  await expect(page).toHaveURL(/\/login$/);

  await contrasena.fill(CUENTA.password);
  await ingresar.click();
  await expect(nombre).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${ficha}$`));

  // La sesión no queda guardada en el navegador: volver a la ficha pide entrar.
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(ingresar).toBeVisible();
  await page.goto(ficha);
  await expect(page).toHaveURL(/\/login$/);
  await expect(ingresar).toBeVisible();
  await expect(nombre).toHaveCount(0);
});
