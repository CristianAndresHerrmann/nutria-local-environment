# Estrategia de pruebas: un tipo de prueba por objetivo

**Fecha:** 24/10/2026
**Tarea relacionada:** T23
**Actualizada por:** [Pruebas E2E en el repo raíz](pruebas-e2e-en-el-repo-raiz.md) (T75), T76 (carga) y
[Controles automáticos de calidad del código](controles-automaticos-de-calidad.md) (T103)

## Contexto

Hasta el Incremento 2, el proyecto tenía solo pruebas unitarias. En el backend usan
repositorios fake, más una integración liviana de la app sin base (`src/app.test.js`). En
el frontend cubren funciones puras. La regla era sumar integración y E2E "de forma
selectiva".

Al cerrar el Incremento 2 (T23) hubo tres cosas que ninguna prueba cubría:

- El aislamiento por nutricionista contra Postgres real, los `CHECK` de las migraciones
  y las transacciones.
- El recorrido por las pantallas y los errores de validación junto a cada campo.
- El tiempo de carga de la ficha (RNF-01).

Se verificaron con scripts descartables y a mano. No se quieren scripts sueltos sin un
propósito explícito en los repos: lo que verifica el sistema tiene que ser una prueba,
con su comando y su momento de ejecución.

## Alternativas consideradas

- **Seguir con unitarias y verificación manual al cierre de cada incremento.** No suma
  nada que mantener. En contra: la verificación depende de que alguien la repita a mano,
  y lo que valida no queda en ninguna suite.
- **Versionar los scripts de verificación** (recorrido de la API, seed de volumen,
  medición de RNF-01). Reusa lo que ya existe. En contra: no son pruebas. No tienen
  aserciones mantenidas ni fixtures propias, y quedan como código de propósito ambiguo.
- **Un tipo de prueba por objetivo**, cada uno con su herramienta, su comando y su
  momento. Es lo que se eligió.

Dentro de esa opción se decidió además:

- **Base de la integración:** una base `nutria_test` dentro del mismo Postgres, en vez de
  un contenedor efímero aparte. Aísla igual de los datos de desarrollo, sin sumar un
  servicio ni esperar a que arranque otro Postgres.
- **Datos del E2E:** un stack aislado, en vez de la base de desarrollo con una cuenta
  propia. La cuenta propia era más simple, pero el resultado dependería de lo que hubiera
  en esa base y además la ensuciaría.
- **Carga:** k6, en vez de extender un script propio. Mide con concurrencia, trae
  umbrales de percentil incorporados, y los mismos escenarios sirven después para la
  fase de estrés.
- **Lint en el backend:** no por ahora. El backend ya tiene una suite amplia y valida
  todo con Zod. Lo que agregaría un linter (nombres mal escritos en caminos sin test) no
  justifica sumarlo todavía. Si aparece un error de ese tipo, se reconsidera. *Sumado en
  T103.*

## Decisión

| Tipo | Qué cubre | Herramienta | Dónde vive | Comando | Cuándo se corre | Estado |
|---|---|---|---|---|---|---|
| Unitarias | Lógica de negocio, schemas, aislamiento con fakes, spec OpenAPI | Vitest | Junto al código, `*.test.js` | `npm run test:backend`, `npm run test:frontend` | Cada cambio | Implementadas |
| Lint | Errores de código, y archivos y dependencias sin uso en el frontend | oxlint en backend y frontend, knip en el frontend, ruff en la IA | Config de cada repo | `npm run lint:backend`, `npm run lint:frontend`, `npm run lint:ia` | Cada cambio y en la CI | Implementado (T103) |
| Integración (backend) | API real contra Postgres, repositorios, restricciones y transacciones | Vitest, con config aparte | Junto al módulo, `*.int.test.js` | `npm run test:backend:integration` | Al cerrar cada tarea del backend y en CI | Implementada (AUD-001) |
| E2E | Camino feliz de los flujos necesarios, en el navegador | Playwright | `e2e/`, en el repo raíz | `npm run test:e2e` | Al cerrar cada tarea que toque esos flujos, al cerrar el incremento y en la CI de los PR del frontend y del backend | Implementada para los flujos esenciales (T75) |
| Carga | Umbrales de los RNF medibles, con pocos usuarios | k6 | `carga/`, en el repo raíz | `npm run test:load` | A mano, cuando se quiere comprobar la carga | Implementada (T76). Corrida en local y en staging (T78) |
| Estrés | Dónde se degrada el sistema y qué conviene mejorar | k6 (los mismos escenarios) | Ídem | Ídem, con otra configuración | Cuando haya uso real | Más adelante |

Todo corre dentro de Docker y se lanza desde el `package.json` de la raíz, como el resto
de los comandos. Hasta que exista CI (card T12), "cuándo se corre" es una regla de
trabajo. Cuando exista, CI corre las unitarias y el lint en cada PR, y suma integración
y E2E si los tiempos lo permiten.

### Integración del backend

Implementada para AUD-001: aislamiento de paciente, condición, consulta, medición,
plan y receta privada (API y repositorios reales); atomicidad de `createGenerated`,
`replaceDraft` y consulta con hijos; CHECK de `patient_condition` y `ai_generation`,
FK compuestas, RESTRICT, `citext`, `createManyAndReturn` y seed sobre base vacía.
La validación general de respuestas contra Swagger y los demás escenarios de
integración de esta estrategia siguen pendientes.

- **Base:** `nutria_test`, en el Postgres del compose. Cada corrida arranca con
  `prisma migrate reset --force --skip-seed`, así que de paso prueba las migraciones
  desde base vacía.
- **Protección del destino:** se deriva `nutria_test` desde `DATABASE_URL`. Un
  `TEST_DATABASE_URL` explícito solo se acepta para `nutria_test` y schema `public`;
  se valida antes del reset. La limpieza verifica también la base y schema reales.
- **Datos:** fixtures propias con Prisma, no el seed. Cada archivo vacía las tablas antes
  de cada test, y los archivos corren en serie porque comparten la base. Un test aparte
  verifica que el seed corre sobre base vacía.
- **Cómo:** la app real en un puerto efímero, como `app.test.js`, pero con los
  repositorios reales.
- **Separación:** la config unitaria excluye `*.int.test.js`, así que `test:backend`
  sigue sin base y rápido.
- **Qué cubre:**
  - Por recurso: un nutricionista sobre datos de otro → 404, y los datos del otro quedan
    iguales en la base.
  - Los `CHECK` y las FK `RESTRICT`.
  - Las transacciones: la consulta con sus mediciones y hábitos, y el `updatedAt` del
    paciente.
  - Las reglas que dependen de datos guardados: RF-28 con subgrupos, IMC con las tallas.
  - El contrato con Swagger (ver "Pruebas que se suman").

### E2E

Implementadas en T75 para los flujos esenciales. El stack, los datos y la CI están en
[su decisión](pruebas-e2e-en-el-repo-raiz.md), que cambia lo previsto acá al principio: un
stack propio en el repo raíz, en vez de un *profile* del compose del backend y una base en
el Postgres de desarrollo.

- **Escenarios:**

  | Archivo (`e2e/tests/`) | Qué recorre | Requerimientos |
  |---|---|---|
  | `login.spec.js` | Abrir una ficha sin sesión lleva al login; con la contraseña equivocada no entra; con la correcta vuelve a la ficha pedida; cerrar la sesión exige entrar de nuevo | RNF-05 |
  | `ficha.spec.js` | Alta de un paciente, una alergia y su primera consulta con peso, talla (IMC calculado) y un hábito; editar un dato no pierde los demás | RF-04, RF-07, RF-11, RF-18, RF-22 |
  | `recetas.spec.js` | Crear una receta propia y usarla en un borrador | RF-27, RF-40 |
  | `restricciones.spec.js` | Una alergia registrada después bloquea un borrador que se podía aprobar | RF-43, RF-46 |
  | `generacion.spec.js` | Generar una propuesta y ver su bloqueo, con "Aprobar" deshabilitado y su motivo; reemplazar el ítem, guardar y ver que la revalidación lo levanta | RF-34, RF-40, RF-43, RF-46 |
  | `aprobacion.spec.js` | Aprobar un plan sin bloqueos, verlo en solo lectura (también al reabrirlo) y crear un plan nuevo a partir de él; el vigente sigue siendo el aprobado | RF-42, RF-48 |
  | `aprobacion.spec.js` | Aprobar con un paciente sin datos clínicos: exige la confirmación | RF-45 |
  | `exportacion.spec.js` | Un borrador no ofrece exportar; un plan aprobado descarga un PDF de hasta 500 KB | RF-49, RNF-12 |
  | `cambios-sin-guardar.spec.js` | Editar paciente, una consulta y el editor del plan piden confirmación al salir con cambios, y no sin cambios ni después de guardar; cerrar sesión no pregunta | RNF-04 |

- **Criterio para sumar una:** el flujo cruza varias pantallas y su rotura no la vería
  ninguna otra suite. Por eso quedan afuera las cuentas de nutricionista, el aislamiento
  entre ellas, las recomendaciones y el curado del catálogo, que cubre la integración.
- **Pendiente:** la generación de recetas con IA, cuando se implemente (T69).
- Los errores de validación se cubren con las unitarias de cada mapeo y la revisión de
  cada formulario. No se escriben E2E de errores de formulario.

### Carga y estrés

- **Fase 1, carga (implementada en T76):** comprueba los requerimientos. Cinco usuarios
  leyendo, y después otros tres que además generan planes, durante 90 segundos: alcanza
  para el P95 con margen de sobra. Pasa o falla según el umbral de cada métrica. Los
  resultados están en [`mediciones-de-carga/`](../mediciones-de-carga/README.md).
- **Fase 2, estrés (más adelante):** busca métricas para mejorar. Concurrencia en rampa
  hasta que aparecen errores, más una corrida larga para ver si se degrada con el tiempo.
  El resultado es un informe con la latencia, los errores, CPU y memoria de cada
  contenedor y las consultas lentas de Postgres, no un pasa/falla.
- **Dónde corre:** en un stack aislado propio (`carga/docker-compose.yml`), que hereda los
  servicios del E2E pero con Postgres en disco. La prueba carga el volumen de referencia del
  RNF-01, 100 pacientes ficticios con hasta 20 consultas cada uno, y suma sus planes. Los
  números que cuentan son los de staging: ahí corre el mismo stack, en la VM y sin uso
  ([guía](../despliegue-a-staging-incremento-4.md#medir), paso 17).

| Requerimiento | Qué se mide | Desde |
|---|---|---|
| RNF-01: ficha completa < 5 s en P95 | Las requests de la ficha completa, con sus planes y varios usuarios | Incremento 4, en local (T76) y en staging (T78): cumple |
| RNF-05: aislamiento | Chequeo dentro de la carga: con varios nutricionistas a la vez, cada respuesta trae solo datos propios | Incremento 4 (T76) |
| Generación del plan < 15 s en P95 (RNF propuesto en la tabla 7 del Informe de Avances 2) | De punta a punta: la solicitud, el backend, `nutria-ia`, el proveedor y la validación, con casos ficticios. Con pocos usuarios, por el costo por token y el límite de solicitudes del proveedor. La preliminar del Incremento 3 se hizo sin k6, con un script secuencial contra el stack local (T41, [ficha](medicion-de-la-generacion.md)) | Incremento 3 (preliminar, hecha), Incremento 4 (definitiva en local, T77, y en staging, T78: cumple) |
| Generación con la IA simulada < 1 s en P95 (umbral propio de la prueba, no es un RNF) | Lo que agrega NutrIA a cada generación, con tres a la vez y sin RAG: contexto, validación, escritura y el paso por `nutria-ia` | Incremento 4 (T76) |
| RNF-02: la interfaz sigue operativa durante la generación | La parte del backend: mientras hay generaciones en curso, las demás requests siguen cumpliendo el RNF-01, y con la IA lenta o caída cada generación termina en un error controlado | La primera parte, Incremento 4 (T76). La IA lenta o caída no está en la prueba de carga |
| RNF-11: trazabilidad de la generación | Al terminar una corrida con generaciones concurrentes, hay exactamente una traza por generación | Incremento 4 (T76): cada plan generado tiene su traza. No se cuenta si sobra alguna |

Otros dos requerimientos se miden, pero no con carga. RNF-12 (el tamaño del documento) se
verifica con un test sobre el archivo generado, con un umbral de 500 KB (DA-68). La meta del 95%
de propuestas sin hallazgos bloqueantes es una evaluación del modelo (ver abajo); sus
mediciones, la preliminar y la definitiva (T77), salen del mismo script de T41, sobre los casos clínicos del seed.

### Pruebas que se suman

Cada una entra cuando existe lo que prueba.

**Recomendadas:**

| Prueba | Por qué |
|---|---|
| Aislamiento generado a partir del spec (backend) | RNF-05 es la propiedad más crítica, porque son datos de salud. Recorrer todas las rutas de `/docs.json` y probar "sin token → 401" y "recurso de otro nutricionista → 404" cubre solo cada endpoint nuevo. Un `requireAuth` olvidado ya no depende de que alguien escriba el test a mano |
| Contrato con Swagger (backend, en la integración) | Validar cada respuesta real contra su schema del spec. Swagger es un entregable y el frontend depende de esas formas. Hoy solo se verifica que el spec esté completo, no que coincida con lo que responde la API |
| Sin datos personales hacia el proveedor de IA (`nutria-ia`) | Prohibición de AGENTS.md (RNF-07). Un paciente ficticio con marcas reconocibles en sus datos personales, y el test verifica que ninguna llegue en lo que se envía al proveedor |
| Parseo estricto de la respuesta del modelo (`nutria-ia`) | Respuestas simuladas mal formadas (JSON roto, campos de más o de menos, tipos incorrectos) tienen que rechazarse. Siempre con el proveedor mockeado: gratis, determinístico y sin enviar nada afuera |
| Sugerencia de IA contra el motor de reglas (backend + IA) | La IA no decide restricciones. Si sugiere algo que viola una condición registrada (por ejemplo, gluten a un paciente celíaco), el motor determinístico del backend lo tiene que marcar. Es la garantía clínica central del sistema |
| Contrato backend ↔ `nutria-ia` | Los dos servicios cambian por separado. Lo que manda el cliente del backend y lo que espera el modelo Pydantic tienen que coincidir, por ejemplo contra el spec que publica FastAPI |
| Auditoría de dependencias (`npm audit`, `pip-audit`) | Un comando que detecta vulnerabilidades conocidas en las librerías. Tiene peso en un sistema con datos de salud |

**Opcionales:**

| Prueba | Por qué |
|---|---|
| Versionado de prompts (`nutria-ia`) | Un snapshot de cada prompt con su versión: si el texto cambia sin cambiar la versión, falla. Mantiene la trazabilidad de los prompts |
| Trazas sin datos personales (`nutria-ia`) | Lo mismo que la prueba de envío al proveedor, aplicado a lo que se guarda como traza |
| Embeddings (`nutria-ia`) | 384 dimensiones y el mismo vector para el mismo texto. Una dimensión distinta de la columna de pgvector rompe la búsqueda sin un error claro. Implementada en T48 (`tests/test_embeddings.py`, con el modelo de la imagen) |
| Evaluaciones del modelo real (`nutria-ia`) | Un set fijo de casos ficticios contra el proveedor, corrido a mano y no en cada cambio. Mide la calidad de las propuestas y alimenta la meta del 95% |
| Accesibilidad | Con axe dentro de Playwright, sobre las pantallas de los flujos E2E |
| Migraciones con datos | Cuando una migración transforme datos existentes, probarla sobre una base con datos |

**No por ahora:** regresión visual (el diseño todavía cambia en Figma) y mutation testing
(caro de correr, para una suite que ya es sólida).

## Consecuencias

- Las unitarias, la integración contra Postgres, el E2E de los flujos esenciales y la carga
  en local están implementados. Los demás tipos se implementan en sus propias tareas; el skill `pruebas-vitest` distingue el estado.
- No se versionan scripts de verificación sueltos. Lo que hoy hace un script
  descartable (el recorrido de T23, el volumen de referencia, la medición de RNF-01)
  pasa a ser una prueba de integración, de E2E o de carga.
- El E2E tiene su propio compose (`e2e/docker-compose.yml`). No cambian `npm run up` ni
  `npm run dev`.
- Hay una base más en el Postgres local (`nutria_test`), que la integración recrea en cada
  corrida. La del E2E vive en memoria, en su propio Postgres.
- Las pruebas que llaman al proveedor de IA real (carga de la generación y evaluaciones)
  tienen costo por token y no corren en cada cambio.
- Cuando exista CI (T12), los workflows toman estos mismos comandos.
