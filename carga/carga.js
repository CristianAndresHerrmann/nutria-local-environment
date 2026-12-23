import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';
import { cargarDatos, solicitud } from './datos.js';

// Prueba de carga, fase 1 de DA-24: comprueba los requerimientos con pocos usuarios.
// Primero solo lecturas y después las mismas lecturas mientras se generan planes, que es
// la parte del backend de RNF-02.
//
// La IA es la simulada: la generación mide lo que agrega NutrIA (contexto, validación,
// escritura y el paso por nutria-ia), no el tiempo del proveedor.

const LECTORES = 5;
const GENERADORES = 3;
const SEGUNDOS_POR_FASE = 45;
const PAUSA_S = 0.3;

const RNF_01_MS = 5000;
const GENERACION_MS = 1000;

const ficha = new Trend('ficha_completa', true);
const listadoDePlanes = new Trend('listado_de_planes', true);
const detalleDePlan = new Trend('detalle_de_plan', true);
const generacion = new Trend('generacion_simulada', true);

const lecturas = { executor: 'constant-vus', vus: LECTORES, duration: `${SEGUNDOS_POR_FASE}s`, exec: 'leer' };

export const options = {
  setupTimeout: '5m',
  // Solo se nota al cargar los datos: los escenarios piden de a cinco como máximo.
  batchPerHost: 12,
  summaryTrendStats: ['count', 'med', 'p(95)', 'max'],
  scenarios: {
    lecturas,
    lecturas_con_generacion: { ...lecturas, startTime: `${SEGUNDOS_POR_FASE}s` },
    generacion: { ...lecturas, vus: GENERADORES, startTime: `${SEGUNDOS_POR_FASE}s`, exec: 'generar' },
  },
  thresholds: {
    'ficha_completa{scenario:lecturas}': [`p(95)<${RNF_01_MS}`],
    'ficha_completa{scenario:lecturas_con_generacion}': [`p(95)<${RNF_01_MS}`],
    listado_de_planes: [`p(95)<${RNF_01_MS}`],
    detalle_de_plan: [`p(95)<${RNF_01_MS}`],
    generacion_simulada: [`p(95)<${GENERACION_MS}`],
    http_req_failed: ['rate==0'],
    checks: ['rate==1'],
    // Un percentil sin muestras no falla: esto evita que la prueba pase sin medir.
    'iterations{scenario:lecturas}': ['count>0'],
    'iterations{scenario:lecturas_con_generacion}': ['count>0'],
    'iterations{scenario:generacion}': ['count>0'],
  },
};

export function setup() {
  return cargarDatos(GENERADORES);
}

// Reparte los usuarios entre las dos cuentas.
function cuentaDelUsuario(cuentas) {
  return cuentas[exec.vu.idInTest % cuentas.length];
}

// El cuerpo de una respuesta correcta; null si falló, que cuenta en http_req_failed.
function cuerpo(respuesta) {
  return respuesta.status >= 200 && respuesta.status < 300 ? respuesta.json() : null;
}

function esDelPaciente(filas, id) {
  return Array.isArray(filas) && filas.length > 0 && filas.every(({ patientId }) => patientId === id);
}

// Pide todo junto y registra lo que tarda en estar completo, como lo espera la pantalla.
function pedirJuntas(solicitudes, metrica) {
  const inicio = Date.now();
  const respuestas = http.batch(solicitudes);
  metrica.add(Date.now() - inicio);
  return respuestas;
}

// El recorrido de lectura: el listado de pacientes, una ficha con todas sus pestañas y uno
// de sus planes. Cada respuesta tiene que traer solo datos propios (RNF-05).
export function leer(cuentas) {
  const { token, pacientes, idsPropios } = cuentaDelUsuario(cuentas);
  const vuelta = exec.scenario.iterationInTest;
  const { id, planes } = pacientes[vuelta % pacientes.length];
  const planId = planes[planes.length - 1];
  const pedir = (ruta, tipo) => solicitud(token, 'GET', ruta, tipo);

  const [listado] = http.batch([pedir('/patients', 'GET /patients')]);
  check(cuerpo(listado), {
    'el listado trae solo pacientes de la cuenta': (filas) =>
      filas !== null && filas.length === idsPropios.length && filas.every((fila) => idsPropios.includes(fila.id)),
  });
  sleep(PAUSA_S);

  const respuestas = pedirJuntas(
    [
      pedir(`/patients/${id}`, 'GET /patients/:id'),
      pedir(`/patients/${id}/conditions`, 'GET /patients/:id/conditions'),
      pedir(`/patients/${id}/consultations`, 'GET /patients/:id/consultations'),
      pedir(`/patients/${id}/measurements`, 'GET /patients/:id/measurements'),
      pedir(`/patients/${id}/plans`, 'GET /patients/:id/plans'),
    ],
    ficha,
  );
  listadoDePlanes.add(respuestas[4].timings.duration);
  const [paciente, ...listas] = respuestas.map(cuerpo);
  check(null, {
    'la ficha es la del paciente pedido': () => paciente !== null && paciente.id === id,
    'la ficha trae solo datos de ese paciente': () => listas.every((filas) => esDelPaciente(filas, id)),
    'la ficha trae todos sus planes': () => listas[3] !== null && listas[3].length === planes.length,
  });
  sleep(PAUSA_S);

  // Lo que pide la pantalla del plan.
  const [plan] = pedirJuntas(
    [
      pedir(`/patients/${id}/plans/${planId}`, 'GET /patients/:id/plans/:planId'),
      pedir(`/patients/${id}`, 'GET /patients/:id'),
    ],
    detalleDePlan,
  ).map(cuerpo);
  check(plan, {
    'el plan es el pedido y de ese paciente': (p) => p !== null && p.id === planId && p.patientId === id,
  });
  sleep(PAUSA_S);
}

// Cada usuario genera siempre para su propio paciente.
export function generar(cuentas) {
  const { token, paraGenerar } = cuentaDelUsuario(cuentas);
  const id = paraGenerar[exec.vu.idInTest % paraGenerar.length];
  const planes = `/patients/${id}/plans`;

  const [respuesta] = http.batch([solicitud(token, 'POST', `${planes}/generate`, 'POST /patients/:id/plans/generate', {})]);
  generacion.add(respuesta.timings.duration);
  const plan = cuerpo(respuesta);
  const generado = check(plan, {
    'se generó un plan con la IA simulada': (p) => p !== null && p.patientId === id && p.generation.provider === 'fake',
  });

  if (generado) {
    const [traza] = http.batch([solicitud(token, 'GET', `${planes}/${plan.id}/trace`, 'GET /patients/:id/plans/:planId/trace')]);
    check(cuerpo(traza), {
      'el plan generado tiene su traza (RNF-11)': (t) =>
        t !== null && t.planId === plan.id && t.generation !== null && t.generation.result === 'success',
    });
  }
  sleep(PAUSA_S);
}

const FILAS = [
  ['Ficha completa, solo lecturas', 'ficha_completa{scenario:lecturas}'],
  ['Ficha completa, con generaciones a la vez', 'ficha_completa{scenario:lecturas_con_generacion}'],
  ['Listado de planes', 'listado_de_planes'],
  ['Detalle de un plan', 'detalle_de_plan'],
  ['Generación con la IA simulada', 'generacion_simulada'],
];

// La tabla en la terminal y el resultado versionado en docs/mediciones-de-carga/. Si la
// carga de datos falló no hay nada que guardar: k6 ya mostró el error.
export function handleSummary({ metrics, setup_data: cuentas }) {
  if (!cuentas || !metrics.ficha_completa) return {};

  const cumple = (metrica) => Object.values(metrics[metrica].thresholds ?? {}).every(({ ok }) => ok);
  const tiempos = FILAS.filter(([, metrica]) => metrics[metrica]?.values.count).map(([nombre, metrica]) => {
    const { count, med, 'p(95)': p95, max } = metrics[metrica].values;
    return {
      nombre,
      n: count,
      p50Ms: Math.round(med),
      p95Ms: Math.round(p95),
      maxMs: Math.round(max),
      umbralP95Ms: metrica === 'generacion_simulada' ? GENERACION_MS : RNF_01_MS,
      cumple: cumple(metrica),
    };
  });
  const incumplidos = Object.keys(metrics).filter((metrica) => !cumple(metrica));
  // La fecha de Argentina (UTC-3): k6 corre en UTC.
  const fecha = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const resultado = {
    fecha,
    entorno: 'local',
    iaSimulada: true,
    volumenPorCuenta: cuentas.map(({ volumen }) => volumen),
    usuarios: { lecturas: LECTORES, generacion: GENERADORES },
    segundosPorFase: SEGUNDOS_POR_FASE,
    tiempos,
    requests: metrics.http_reqs.values.count,
    requestsFallidas: metrics.http_req_failed.values.passes,
    verificaciones: { correctas: metrics.checks.values.passes, fallidas: metrics.checks.values.fails },
    umbralesIncumplidos: incumplidos,
  };

  const lineas = [
    '',
    ...tiempos.map(
      ({ nombre, n, p50Ms, p95Ms, maxMs, umbralP95Ms, cumple: ok }) =>
        `${ok ? 'OK   ' : 'FALLA'} ${nombre.padEnd(42)} n=${String(n).padEnd(5)} P50 ${p50Ms} ms | P95 ${p95Ms} ms (< ${umbralP95Ms}) | máx. ${maxMs} ms`,
    ),
    `Requests: ${resultado.requests}, fallidas: ${resultado.requestsFallidas}. Verificaciones fallidas: ${resultado.verificaciones.fallidas}.`,
    incumplidos.length ? `Umbrales incumplidos: ${incumplidos.join(', ')}` : 'Todos los umbrales se cumplen.',
    '',
  ];
  return {
    stdout: `${lineas.join('\n')}\n`,
    [`/resultados/${fecha}-local.json`]: `${JSON.stringify(resultado, null, 2)}\n`,
  };
}
