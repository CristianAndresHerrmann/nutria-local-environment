import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';

const API_URL = 'http://backend:3000';

// La cuenta de desarrollo del seed. La base vive lo que dura la corrida.
export const CUENTA = { email: 'nutricionista@nutria.com', password: '123456aA!' };

// Prepara los datos de cada prueba por la API. Lo que se prueba va siempre por la
// pantalla.
class Api {
  constructor(request, sesion) {
    this.request = request;
    this.sesion = sesion;
  }

  static async iniciarSesion(request) {
    const respuesta = await request.post(`${API_URL}/auth/login`, { data: CUENTA });
    expect(respuesta.ok(), await respuesta.text()).toBe(true);
    return new Api(request, await respuesta.json());
  }

  async llamar(metodo, ruta, data) {
    const respuesta = await this.request.fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: { Authorization: `Bearer ${this.sesion.token}` },
      data,
    });
    expect(respuesta.ok(), `${metodo} ${ruta}: ${await respuesta.text()}`).toBe(true);
    return respuesta.json();
  }

  // Un paciente ficticio con apellido único. Sin condiciones ni medicación, a la
  // ficha le faltan los datos clínicos de RF-45.
  crearPacienteSinDatosClinicos() {
    return this.llamar('POST', '/patients', { firstName: 'Prueba', lastName: `E2E ${randomUUID().slice(0, 8)}` });
  }

  async crearPacienteConAlergia() {
    const paciente = await this.crearPacienteSinDatosClinicos();
    const [alimento] = await this.llamar('GET', '/foods?search=Nueces');
    await this.llamar('POST', `/patients/${paciente.id}/conditions`, { type: 'allergy', foodId: alimento.id });
    return paciente;
  }

  // Un borrador sin bloqueos: la propuesta simulada sin su ítem no reconocido.
  async crearBorradorSinBloqueos(paciente) {
    const planes = `/patients/${paciente.id}/plans`;
    const { id, findings: _findings, meals, ...plan } = await this.llamar('POST', `${planes}/generate`, {});
    const textos = Object.fromEntries(TEXTOS.map((campo) => [campo, plan[campo]]));
    const borrador = await this.llamar('PUT', `${planes}/${id}`, {
      ...textos,
      citationIds: [],
      meals: meals.map(({ mealType, instructions, options }) => ({
        mealType,
        instructions,
        options: options.map(({ description, items }) => ({
          description,
          items: items.filter(({ type }) => type !== 'unrecognized').map(referencia),
        })),
      })),
    });
    expect(borrador.findings.filter(({ severity }) => severity === 'blocking')).toEqual([]);
    return borrador;
  }

  async crearPlanAprobado(paciente) {
    const { id } = await this.crearBorradorSinBloqueos(paciente);
    return this.llamar('POST', `/patients/${paciente.id}/plans/${id}/approve`, {});
  }
}

const TEXTOS = [
  'situationalDiagnosis',
  'introduction',
  'objectives',
  'generalRecommendations',
  'contextualRecommendations',
  'clinicalRecommendations',
  'thematicRecommendations',
];

function referencia({ type, foodId, foodGroupId, recipeId }) {
  if (type === 'food') return { type, foodId };
  if (type === 'food_group') return { type, foodGroupId };
  return { type, recipeId };
}

// Registra una alergia desde la pestaña "Información clínica" de la ficha, por pantalla.
export async function agregarAlergia(page, alimento) {
  await page.getByRole('button', { name: '+ Agregar condición' }).click();
  await page.getByLabel(/^Tipo/).selectOption('Alergia');
  await page.getByRole('searchbox', { name: 'Buscar alimento por nombre' }).fill(alimento);
  await page
    .getByRole('button')
    .filter({ has: page.getByText(alimento, { exact: true }) })
    .click();
  const guardar = page.getByRole('button', { name: 'Guardar condición' });
  await guardar.click();
  await expect(guardar).toHaveCount(0);
  await expect(page.getByText(alimento, { exact: true })).toBeVisible();
}

// `api`: datos de la prueba. `sesionIniciada`: la página arranca con la sesión del
// frontend guardada, para no repetir el login por pantalla en cada prueba.
export const test = base.extend({
  api: async ({ request }, use) => {
    await use(await Api.iniciarSesion(request));
  },
  sesionIniciada: async ({ page, api }, use) => {
    await page.addInitScript(({ token, nutritionist }) => {
      localStorage.setItem('nutria_token', token);
      localStorage.setItem('nutria_nutritionist', JSON.stringify(nutritionist));
    }, api.sesion);
    await use();
  },
});

export { expect };
