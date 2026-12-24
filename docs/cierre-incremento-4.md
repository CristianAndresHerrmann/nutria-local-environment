# Cierre del Incremento 4 — revisión final

Revisión final del Incremento 4 (T78): criterios de cierre de las tareas, pruebas, destino de
lo que no entró y despliegue en staging. Trazabilidad: Plan de Proyecto 5.3, 7 y 9; RNF-08,
RNF-11 y RNF-13; DA-55.

- El registro de decisiones del incremento (DA-39 a DA-72), los requerimientos modificados y
  el estado final de las metas de la Tabla 7 están en
  [`registro-de-decisiones-incremento-4.md`](registro-de-decisiones-incremento-4.md).
- Los cambios de modelo están en los
  [ajustes del Anexo A](decisiones/ajustes-al-modelo-del-anexo-a-incremento-4.md).
- El detalle de cada tarea está en los `CHANGELOG.md` de `nutria-backend`, `nutria-ia` y
  `nutria-frontend`, versión `0.0.4`.

**Fecha de cierre:** 24/12/2026, con la verificación local y el despliegue en staging. Guía y
resultado del pase:
[`despliegue-a-staging-incremento-4.md`](despliegue-a-staging-incremento-4.md).

✅ verificado con código, tests, mediciones o contra el stack · ⏳ pendiente, con destino

## Qué suma el incremento

- **RAG sobre 21 guías** oficiales, con citas verificables en la traza de cada plan.
- **Aprobación, versionado y exportación a PDF** del plan.
- **Recetas propuestas por la IA** desde el borrador.
- **Evaluadores** de la validez nutricional, y las dos metas de la Tabla 7 cumplidas, en local y en staging.
- **Pruebas E2E y de carga**, y un límite de generaciones por nutricionista.

## Criterios de cierre de las tareas

### RAG

| Tarea | Criterio de cierre | Estado | Evidencia |
|---|---|---|---|
| **T45** Diseño del RAG | Documento con alternativas; cambio de contrato especificado | ✅ | DA-55 |
| **T46** Inventario del corpus | Inventario versionado y revisión de la nutricionista, o su registro como pendiente | ✅ · ⏳ T65 | DA-56, [`corpus-rag.md`](corpus-rag.md). La revisión profesional sigue pendiente |
| **T82** Extracción con Docling | 469 páginas procesadas, sin OCR sin revisar; procedimiento documentado | ✅ | README de `nutria-ia`, `test_corpus.py` |
| **T47** Base vectorial separada | Stack con las dos bases y aislamiento probado | ✅ | DA-57, `database-isolation.int.test.js`, `test_base_rag.py` |
| **T48** Ingesta | Corpus ingerido en local; en staging, en T78 | ✅ | `test_ingesta_rag.py`. `/health` local y de staging: `corpus-v4`, 1.773 fragmentos |
| **T49** Recuperación en la generación | Generación con RAG y proveedor real; recall registrado | ✅ | DA-58, `test_recuperacion.py`; en el recorrido, recuperación `ok` |
| **T50** Fragmentos usados y fuentes | Recorrido con la traza consultable | ✅ con cambio | `GET …/plans/:planId/trace`. Las fuentes quedan solo en la traza: el editor no las muestra (CHANGELOG del frontend) |
| **T51** Evaluación del RAG | Resultados y decisión | ✅ | DA-59, DA-60, [`cierre-t51.md`](cierre-t51.md): el RAG queda activo |
| **T79** Población y objetivos; consultas generales del RAG | Datos en la ficha, consulta con prueba, corpus v3 y mediciones | ✅ | DA-63, DA-64, DA-65 |
| **T83** Uso de la bibliografía | Menos de 10 de 120 planes sin citas | ✅ con excepción | DA-66: 2 de 120 con la v16. Una de 326 citas con respaldo insuficiente |
| **T86** Corpus v4 | C4, C5, C7, C9 y C12 citan su guía en 7 de 10, o el motivo | ✅ con motivo | DA-71. C7 y C9 no llegan: siguen en T89 |

### Validez de la generación

| Tarea | Criterio de cierre | Estado | Evidencia |
|---|---|---|---|
| **T53** Catálogo ampliado y objetivo | Medición, y ninguna receta privada en la otra cuenta | ✅ | DA-39, `planGeneration.service.int.test.js` |
| **T54** Restringir lo que se ofrece a la IA | Tests, DA y medición sin regresiones | ✅ | DA-40, `allowedCatalog.test.js`, `recipeMealType.test.js` |
| **T55** Matriz de reglas ampliada | Matriz con fichas, seed y medición | ✅ | DA-51, [`reglas-clinicas.md`](reglas-clinicas.md) |
| **T56** Categorías contra la GAPA | Tabla con origen y fuente | ✅ | DA-52, [`catalogo-de-alimentos.md`](catalogo-de-alimentos.md) |
| **T57** Pautas de adecuación | Fuente por pauta y preguntas para T65 | ✅ | DA-41 a DA-43, [`pautas-de-adecuacion.md`](pautas-de-adecuacion.md) |
| **T58** Evaluadores de validez | Métricas con tests y línea de base | ✅ | DA-44, `proposal-metrics.test.js`, `adequacy-guidelines.test.js` |
| **T59** Comida comprada y sin repetir | 95 % o más sin bloqueantes | ✅ | DA-45 |
| **T60** Composición e ingredientes a la IA | 10 % o menos de armadas incompletas | ✅ | DA-47. En T77, de 2,9 % a 8 % |
| **T61** y **T62** Objetivo, equipamiento y tiempo | Campos con tests; sin horno, sin recetas de horno | ✅ | DA-48, DA-49, DA-50 |
| **T84** Avisos de variedad | Tres advertencias con pruebas | ✅ | DA-72, `planVariety.test.js` |
| **T77** Medición definitiva | RNF-14 y 95 % con su estado final | ✅ | [Mediciones](mediciones-de-generacion/README.md#23122026--t77-medición-definitiva-de-rnf-14-y-del-95-) |

### Plan aprobado, PDF y recetas

| Tarea | Criterio de cierre | Estado | Evidencia |
|---|---|---|---|
| **T63** Aprobación y versionado | Generar, editar, aprobar y crear desde el aprobado | ✅ | DA-61, `plan.service.test.js`, `aprobacion.spec.js`, recorrido |
| **T72** Modificaciones del profesional | Diferencia registrada en cada aprobación | ✅ | DA-62, `planModifications.test.js`, recorrido |
| **T64** Exportación a PDF | Exportación de un caso de T41, revisada a mano en A4 y en el celular | ✅ | DA-68, `planDocument.test.js`, `exportacion.spec.js`. Recorrido: 96 y 76 KB. Revisión a mano en el recorrido de staging, a cargo del responsable del proyecto |
| **T70** Recursos gráficos | Origen y licencia; revisión de la ilustración en T65 | ✅ · ⏳ T65 | DA-67; pregunta P-57 |
| **T71** Contenido reutilizable (RF-32) | Alternativa elegida | ✅ | DA-54: sección de estación en el PDF |
| **T69** Recetas con IA (RF-39) | Con el proveedor real, proponer, editar e incorporar | ✅ | DA-70, `recipeGeneration.service.int.test.js`, `recetas.spec.js`, recorrido |

### Operación y pruebas

| Tarea | Criterio de cierre | Estado | Evidencia |
|---|---|---|---|
| **T52** Límite de la imagen de la IA | CI sin el chequeo de tamaño | ✅ | DA-14 actualizada |
| **T73** Límite de generaciones | Activo y documentado; en staging, en T78 | ✅ | DA-53, `app.test.js` |
| **T74** Detectar el proveedor simulado | CD en rojo con `fake` | ✅ | Step "Proveedor de IA real" |
| **T75** E2E | En verde en local y en la CI | ✅ | DA-69, 10 pruebas |
| **T76** Carga | Corrida en local versionada; en staging, en T78 | ✅ | [Mediciones de carga](mediciones-de-carga/README.md) |
| **T85**, **T87** y **T88** Correcciones y HTTPS local | Suites en verde | ✅ | CHANGELOG `0.0.4` |
| **T78** Integración, staging y cierre | Suites, recorrido, aislamiento, staging y documentación | ✅ | Este documento |

## Estado de las pruebas

Corridas el 24/12/2026 dentro de los contenedores, desde la raíz `nutria/`:

| Suite | Resultado |
|---|---|
| `npm run test:backend` | 88 archivos, 1.726 tests ✅ |
| `nutria-backend`, integración contra Postgres | 10 archivos, 136 tests ✅ |
| `npm run test:ia` | 335 tests ✅ |
| `nutria-ia`, integración con `nutria_rag` | 24 tests ✅ |
| `npm run test:frontend` | 35 archivos, 378 tests ✅ |
| `npm run test:e2e` | 10 tests ✅ |
| `npm run test:load` | Todos los umbrales ✅, 6.470 requests sin fallas ([JSON](mediciones-de-carga/2026-12-24-local.json)) |

El contrato entre el backend y la IA se controla dentro de las suites unitarias. Las dos de
integración se lanzaron con `docker compose` directo, después de `npm run rag:esquema`, para
correrlas a la vez. Al cierre del Incremento 3 eran 1.257 tests unitarios y 58 de integración en
el backend, 85 en la IA y 312 en el frontend, sin E2E ni carga.

**Control del RAG en el CD (T78).** El step "RAG disponible" se probó con respuestas de ejemplo:
pasa con el RAG completo y falla si no viene informado, si está deshabilitado, sin base, sin
modelo o con 0 fragmentos.

## Recorrido y aislamiento contra la base real

Con un script descartable contra la API local, con GPT-6 Luna (`low`), `plan_proposal_v17` y el
RAG activo. **90 verificaciones, todas OK.** Se hizo dos veces: con una cuenta creada por el
administrador y un paciente como C1, y con el C1 del seed.

| Paso | Qué se verificó |
|---|---|
| Cuenta | El administrador la crea, la nutricionista entra y carga un paciente con celiaquía |
| Generar | 201 en 9,3 y 13,8 s, con dos generaciones a la vez. Recuperación `ok` y dos citas en cada plan (GAPA, pp. 43 y 45). El contexto enviado no lleva nombre, email ni teléfono |
| Hallazgos y edición | Pan francés da un bloqueo por patología, y con bloqueos no se aprueba. Al sacarlo, el plan queda sin bloqueos |
| Receta | Propuesta en unos 2 s, sin hallazgos, incorporada al borrador y con su traza |
| Aprobar | El plan aprobado no se edita, y queda el registro de modificaciones |
| Exportar | PDF de 96 y 76 KB, contra un máximo de 500 KB. Un borrador no se exporta |
| Plan nuevo | Borrador con la versión siguiente, vinculado al aprobado |
| Aislamiento | La otra nutricionista recibe 404 al ver, editar, aprobar, copiar, exportar, generar, ver la traza y proponer o guardar recetas, también si usa un paciente propio en la ruta. Los planes quedan iguales y no se crea ninguna generación |
| Roles | 403 del administrador en planes y de la nutricionista en `/admin`; 401 sin token y con la cuenta desactivada |

La base local queda con la cuenta "Recorrido Incremento Cuatro", desactivada, y sus planes.

## Metas de la Tabla 7 y RNF medidos

| Meta | Resultado en local | Staging |
|---|---|---|
| RNF-14: generación en 15 s o menos (P95) | **Cumple:** 10,9 a 11,4 s en tres corridas de 120 (T77) | **Cumple:** 12,4 s, en una corrida de 120 |
| 95 % o más de propuestas sin bloqueantes | **Cumple:** 99,2 %, 100 % y 100 % (T77) | **Cumple:** 100 % (120 de 120) |
| RNF-01: ficha en 5 s o menos (P95) | **Cumple:** P95 de 80 ms solo con lecturas y 68 ms con generaciones a la vez (T76) | **Cumple:** 57 y 169 ms |
| RNF-12: PDF de 500 KB o menos | **Cumple:** 96 y 76 KB en el recorrido | Exportado sin problemas. No se midió el tamaño |

El 95 % se mide contra las reglas cargadas, que esperan la revisión de la nutricionista. Que un
plan no tenga bloqueantes no equivale a una validación clínica.

**RAG (T51):** queda activo. Aporta trazabilidad, y no movió el menú más allá del ruido por sí
solo. Las mejoras más grandes salieron de ordenar las recetas según el paciente (DA-60).

## Conclusión de las pruebas

**El Incremento 4 queda técnicamente listo para que lo use la nutricionista en staging.** Lo que falta
saber es si los planes son buenos para un profesional, y eso no lo responde ninguna de estas pruebas.

- **Funcionamiento:** las suites, el E2E y las 90 verificaciones del recorrido pasan, y el aislamiento
  entre nutricionistas se sostiene también con carga. En staging, el recorrido por pantallas no tuvo fallas.
- **Generación:** staging da lo mismo que local. 240 generaciones entre las dos corridas comparadas, con
  una sola falla (un timeout del proveedor, en local) y ningún bloqueante. El RAG respondió en todas.
- **Tiempo:** el P95 en staging es de 12,4 s, con 2,6 s de margen. Casi todo es del proveedor (9,6 s de
  los 10,1 s de media), así que depende de OpenAI más que de la VM. Una de las 120 pasó los 15 s.
- **Carga:** la VM alcanza para unas pocas nutricionistas a la vez. No se buscó el límite, ni se midieron
  varias generaciones simultáneas con RAG y el proveedor real
  ([detalle](mediciones-de-carga/README.md#en-staging-t78)).
- **Validez nutricional:** los evaluadores comparan contra pautas y reglas cargadas por el equipo. Sirven
  para detectar retrocesos entre versiones, no para afirmar que un plan es correcto. Eso queda en T65.

## Feedback de las nutricionistas

Hubo un encuentro con las nutricionistas sobre la versión de staging del 16/11, **sin registro
escrito**. Lo que sigue es el resumen de quien estuvo:

| Observación | Tipo | Destino |
|---|---|---|
| El sistema les gustó | Usabilidad, general | Sin cambios |
| Cada una trabaja con su propio criterio ("librito"), según sus pacientes y necesidades | Criterio profesional | Coincide con lo que ya permite el sistema: catálogo y recetas propios, y toda propuesta editable. Es un insumo para T67 (priorizar las recetas propias), en el Incremento 5 |

**No cuenta como validación de los planes ni de las reglas.** Ningún supuesto pasa a origen E.
La validación profesional empieza con este despliegue: la nutricionista revisa los planes que
genera staging y da su feedback, que se registra en T65.

## Lo que no entró y su destino

| Ítem | Destino |
|---|---|
| **Validación profesional de los planes con RAG**, las reglas, las pautas y el corpus | T65, en el Incremento 5. Las preguntas están en [`preguntas-para-la-nutricionista.md`](preguntas-para-la-nutricionista.md) |
| Registro del feedback del Incremento 3 (T43) | Se cierra con el resumen de arriba, o sigue en T65 |
| Separar diabetes tipo 1 y tipo 2 (T80) | Incremento 5. Cambia las reglas de C2: obliga a repetir la medición de T77 |
| Guías para adolescentes y para subir de peso en personas mayores (T89) | Incremento 5 |
| Restricciones más finas (lactosa y gluten); recetas y pautas para las poblaciones nuevas | Backlog, después de T65 |
| `unavailable` con el corpus vacío; prueba cruzada entre patologías y alcances | Backlog. Desde T78, el CD detecta el corpus vacío al desplegar |
| Mandar menos recetas candidatas; variedad entre planes de un mismo paciente ([`cierre-t51.md`](cierre-t51.md)) | Propuestas sin card. Se deciden con el feedback |
| Notas breves del modelo entre corchetes en los textos ([`cierre-t51.md`](cierre-t51.md)) | Propuesta sin card. En T51 fueron 0 a 2 de 80 planes por corrida |
| Optimizar el tiempo de generación (T66) | Deja de ser necesaria para RNF-14, que ya se cumple. Decide quien gestiona el tablero |
| Priorizar las recetas propias (T67); mostrar el alcance de reglas y condiciones (T68) | Incremento 5 |
| Distribución del corpus y licencias para uso comercial (T81) | Post-académico |

El tablero lo actualiza quien gestiona el proyecto.

## Incidencias y destino

| Incidencia | Destino |
|---|---|
| La guía de despliegue decía que para volver atrás alcanzaba con el commit anterior. Una migración elimina `patient.goal_category`, que el backend anterior lee | Corregida: volver exige restaurar el respaldo. Procedimiento ensayado |
| El CD pasaba en verde con el RAG caído, porque la generación sigue sin bibliografía | Resuelta: step "RAG disponible" |
| El primer CD de `nutria-ia` y el de `nutria-backend` quedan en rojo en este pase, aunque todo esté bien | Esperado y documentado en la guía, con el orden para dejarlos en verde |
| La card pedía `RAG_DATABASE_URL` y `RAG_INGEST_DATABASE_URL` en el `.env` de la VM | No van: el compose las arma con las contraseñas de los roles |
| El seed borra lo cargado en las dos cuentas de demo | Advertencia en el README y control previo en la guía |
| La base local no tenía cuenta de administrador | Creada con `npm run db:create-admin` |
| El modelo de embeddings no se pudo probar en ARM desde local | Resuelta: probado en la VM antes del pase, y funciona |

## Ensayo del pase

En un Postgres descartable, con el backend del 16/11 y el actual:

1. Base con el seed del 16/11 y una cuenta creada desde el panel, con dos pacientes y cuatro
   borradores.
2. El backend nuevo no arranca sin su rol, como se espera.
3. `postgres-setup` corre dos veces seguidas sin errores, y se aplican las 7 migraciones.
4. Las cuentas, los pacientes y los borradores quedan iguales. Los objetivos pasan a la columna
   nueva y los planes quedan numerados.
5. El seed nuevo no toca la cuenta del panel.
6. Al restaurar el respaldo, el backend anterior lee los datos y todo coincide con el original.

El ensayo no cubre ARM, HTTPS, el CD ni la ingesta en la VM.

## Limitaciones

- **Sin validación profesional** de los planes, las reglas (origen S y V) ni el corpus.
- **Mediciones con casos ficticios,** de a una generación. En staging, una sola corrida.
- **El recorrido de las 90 verificaciones fue por la API.** Las pantallas las cubren el E2E, con
  la IA simulada, y el recorrido manual en staging.

## Despliegue en staging

**Desplegado el 24/12/2026:** backend `035bac9`, ia `875dd43` y frontend `94f8e24`. Detalle e
incidencias en la [guía](despliegue-a-staging-incremento-4.md#resultado).

- [x] Prueba del modelo en ARM, respaldo copiado fuera de la VM y foto de lo cargado
- [x] Variables nuevas y las 21 guías de `corpus-v4` en la VM
- [x] `nutria-ia`, `nutria-backend`, ingesta y `nutria-frontend`, con los tres CD en verde
- [x] `/health/ia`: `openai`, `corpus-v4` y 1.773 fragmentos
- [x] Datos de las cuentas iguales a la foto, y seed recargado
- [x] Recorrido por HTTPS desde las pantallas, a cargo del responsable del proyecto: sin fallas
- [x] Mediciones de generación y de carga
- [ ] Aviso a la nutricionista: validar los planes, solo con pacientes ficticios (RNF-08)
