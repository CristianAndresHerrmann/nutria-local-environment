import http from 'k6/http';

// Datos ficticios de la prueba (RNF-08), cargados por la API: pasan por las mismas
// validaciones que los reales. Sin azar: el volumen es igual en todas las corridas.

const API_URL = 'http://backend:3000';

// Las cuentas de desarrollo del seed. La primera tiene alimentos y recetas propios, así
// que lleva el volumen de referencia del RNF-01. La segunda está para comprobar el
// aislamiento (RNF-05) con dos nutricionistas a la vez.
const CUENTAS = [
  { email: 'nutricionista@nutria.com', pacientes: 100 },
  { email: 'nutricionista2@nutria.com', pacientes: 20 },
];
const PASSWORD = '123456aA!';

const MAX_CONSULTAS = 20;
const MAX_PLANES = 5;

const TEXTOS = [
  'situationalDiagnosis',
  'introduction',
  'objectives',
  'generalRecommendations',
  'contextualRecommendations',
  'clinicalRecommendations',
  'thematicRecommendations',
];

// `tipo` agrupa las métricas de las URL que llevan ids.
export function solicitud(token, method, ruta, tipo, body) {
  return {
    method,
    url: `${API_URL}${ruta}`,
    body: body === undefined ? null : JSON.stringify(body),
    params: {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      tags: { name: tipo },
    },
  };
}

// Manda todas y devuelve sus respuestas en el mismo orden. Si una falla corta la prueba:
// con un volumen incompleto los tiempos no dirían nada.
function enviar(solicitudes) {
  return http.batch(solicitudes).map((respuesta, i) => {
    if (respuesta.status < 200 || respuesta.status > 299) {
      const { method, url } = solicitudes[i];
      throw new Error(`Carga de datos: ${method} ${url} respondió ${respuesta.status}: ${respuesta.body}`);
    }
    return respuesta.json();
  });
}

function haceDias(dias) {
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function datosDelPaciente(apellido, i) {
  return {
    firstName: 'Prueba',
    lastName: apellido,
    birthDate: `${1950 + (i % 50)}-03-15`,
    phone: '+54 342 555-0100',
    email: `carga${i}@example.com`,
    livesWith: 'Familia',
    goal: 'Ordenar las comidas',
    goalCategories: ['improve_habits'],
    referenceWeight: 70,
    medicalHistory: 'Antecedentes ficticios de la prueba de carga.',
    medication: 'Medicación ficticia',
    physicalActivity: 'Camina tres veces por semana',
    mealSchedule: 'Desayuno 7 h, almuerzo 13 h, cena 21 h',
    cooks: true,
    likesCooking: i % 2 === 0,
    hasOven: true,
    hasStovetop: true,
    hasMicrowave: i % 3 !== 0,
    cookingMinutesPerDay: 45,
    occupation: 'Administración',
    registrationComplete: true,
  };
}

// La consulta 0 es la primera, y es la más antigua.
function datosDeLaConsulta(numero, total) {
  const primera = numero === 0;
  return {
    date: haceDias((total - numero) * 21),
    type: primera ? 'first' : 'follow_up',
    motivation: primera ? 'Sentirse con más energía' : null,
    observations: 'Observaciones ficticias de la consulta.',
    habits: [{ description: 'Caminar 30 minutos' }, { description: 'Sumar una fruta por día' }],
    measurements: [
      { type: 'weight', value: 80 - numero * 0.3, unit: 'kg' },
      { type: 'circumference', detail: 'Cintura', value: 95 - numero * 0.2, unit: 'cm' },
      ...(primera ? [{ type: 'height', value: 168, unit: 'cm' }] : []),
      ...(numero % 4 === 0 ? [{ type: 'glucose', value: 95, unit: 'mg/dL' }] : []),
    ],
  };
}

function referencia({ type, foodId, foodGroupId, recipeId }) {
  if (type === 'food') return { type, foodId };
  if (type === 'food_group') return { type, foodGroupId };
  return { type, recipeId };
}

// La propuesta sin su ítem no reconocido, que el simulado agrega siempre y bloquea la
// aprobación (como en e2e/soporte/api.js).
function sinBloqueos(plan) {
  return {
    ...Object.fromEntries(TEXTOS.map((campo) => [campo, plan[campo]])),
    citationIds: plan.citations.map(({ id }) => id),
    meals: plan.meals.map(({ mealType, instructions, options }) => ({
      mealType,
      instructions,
      options: options.map(({ description, items }) => ({
        description,
        items: items.filter(({ type }) => type !== 'unrecognized').map(referencia),
      })),
    })),
  };
}

// Una patología y una alergia por paciente: la generación filtra el catálogo y el motor
// tiene reglas que evaluar.
function crearPacientes(token, apellidos) {
  const pacientes = enviar(
    apellidos.map((apellido, i) => solicitud(token, 'POST', '/patients', 'datos', datosDelPaciente(apellido, i))),
  ).map(({ id }) => ({ id, planes: [] }));

  const [patologias, [nueces]] = enviar([
    solicitud(token, 'GET', '/pathologies', 'datos'),
    solicitud(token, 'GET', '/foods?search=Nueces', 'datos'),
  ]);
  enviar(
    pacientes.flatMap(({ id }, i) => [
      solicitud(token, 'POST', `/patients/${id}/conditions`, 'datos', {
        type: 'pathology',
        pathologyId: patologias[i % patologias.length].id,
      }),
      solicitud(token, 'POST', `/patients/${id}/conditions`, 'datos', { type: 'allergy', foodId: nueces.id }),
    ]),
  );
  return pacientes;
}

// De 1 a MAX_CONSULTAS por paciente. Devuelve cuántas creó.
function crearConsultas(token, pacientes) {
  return enviar(
    pacientes.flatMap(({ id }, i) => {
      const total = (i % MAX_CONSULTAS) + 1;
      return Array.from({ length: total }, (_, numero) =>
        solicitud(token, 'POST', `/patients/${id}/consultations`, 'datos', datosDeLaConsulta(numero, total)),
      );
    }),
  ).length;
}

// De 1 a MAX_PLANES por paciente. El primero sale de una generación y cada uno de los
// siguientes se crea a partir del anterior, ya aprobado (RF-42): el mismo volumen, sin
// generar cada plan. En uno de cada dos pacientes el último queda en borrador: abrir un
// borrador lo revalida, abrir un aprobado no. Devuelve cuántos creó.
function crearPlanes(token, pacientes) {
  let creados = 0;
  for (let version = 1; version <= MAX_PLANES; version += 1) {
    const deEstaVuelta = pacientes
      .map((paciente, i) => ({ paciente, ruta: `/patients/${paciente.id}/plans`, i, total: (i % MAX_PLANES) + 1 }))
      .filter(({ total }) => total >= version);

    const planes =
      version === 1
        ? generarSinBloqueos(token, deEstaVuelta)
        : enviar(
            deEstaVuelta.map(({ paciente, ruta }) =>
              solicitud(token, 'POST', `${ruta}/${paciente.planes[version - 2]}/copy`, 'datos', {}),
            ),
          );
    deEstaVuelta.forEach(({ paciente }, n) => paciente.planes.push(planes[n].id));

    const aprobar = deEstaVuelta.filter(({ i, total }) => version < total || i % 2 === 1);
    enviar(
      aprobar.map(({ paciente, ruta }) =>
        solicitud(token, 'POST', `${ruta}/${paciente.planes[version - 1]}/approve`, 'datos', {}),
      ),
    );
    creados += planes.length;
  }
  return creados;
}

function generarSinBloqueos(token, destinos) {
  const propuestas = enviar(destinos.map(({ ruta }) => solicitud(token, 'POST', `${ruta}/generate`, 'datos', {})));
  return enviar(
    propuestas.map((propuesta, n) =>
      solicitud(token, 'PUT', `${destinos[n].ruta}/${propuesta.id}`, 'datos', sinBloqueos(propuesta)),
    ),
  );
}

// La carga tarda más que la medición: sin esto la terminal queda muda.
function conAvance(etapa, cargar) {
  const inicio = Date.now();
  const resultado = cargar();
  console.log(`Datos: ${etapa} (${Math.round((Date.now() - inicio) / 1000)} s)`);
  return resultado;
}

// `pacientesParaGenerar` por cuenta: aparte de los que se leen, para que las generaciones
// no agranden las fichas que se están midiendo.
export function cargarDatos(pacientesParaGenerar) {
  return CUENTAS.map(({ email, pacientes: cantidad }) => {
    const [{ token }] = enviar([solicitud('', 'POST', '/auth/login', 'login', { email, password: PASSWORD })]);
    const apellidos = (cuantos, prefijo) =>
      Array.from({ length: cuantos }, (_, i) => `${prefijo} ${String(i + 1).padStart(3, '0')}`);

    const pacientes = conAvance(`${cantidad} pacientes de ${email}`, () => crearPacientes(token, apellidos(cantidad, 'Carga')));
    const consultas = conAvance('sus consultas', () => crearConsultas(token, pacientes));
    const planes = conAvance('sus planes', () => crearPlanes(token, pacientes));
    const paraGenerar = crearPacientes(token, apellidos(pacientesParaGenerar, 'Generación')).map(({ id }) => id);

    // Todos los de la cuenta, también los del seed: lo único que su listado puede traer.
    const [propios] = enviar([solicitud(token, 'GET', '/patients', 'datos')]);
    return {
      token,
      pacientes,
      paraGenerar,
      idsPropios: propios.map(({ id }) => id),
      volumen: { pacientes: pacientes.length, consultas, planes },
    };
  });
}
