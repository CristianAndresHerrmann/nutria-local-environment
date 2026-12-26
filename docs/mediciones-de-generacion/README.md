# Mediciones de la generación del plan

Varias generaciones por caso clínico ficticio y por proveedor, de punta a punta por el
backend. Incluyen la medición preliminar (Incremento 3) y la
[definitiva](#23122026--t77-medición-definitiva-de-rnf-14-y-del-95-) (Incremento 4) de las dos metas de la Tabla 7 del
Informe de Avances 2, un insumo del benchmark DA-12 y la línea de base de varias corridas
para comparar más adelante: con RAG, con otra plantilla o en staging. Las mediciones
cubren los riesgos 4 (validación con casos definidos), 10 (tiempos objetivo) y 17
(tiempos registrados en pruebas controladas).

Las [muestras de generación](../muestras-de-generacion/README.md) guardan una sola salida
completa y leída a mano. Acá hay muchas corridas resumidas: los hallazgos los calcula el
motor de reglas, no una lectura manual. Cada corrida queda en un JSON con la fecha, el
proveedor y el modelo en el nombre. Por qué es un script y no k6:
[ficha de la decisión](../decisiones/medicion-de-la-generacion.md).

## Cómo correrlo

Con el stack levantado (`npm run up`) y los casos cargados (`npm run db:seed` o
`npm run db:reset`), desde la raíz `nutria/`:

```bash
npm run measure:generation                           # N=10 generaciones por caso (por defecto)
npm run measure:generation -- --n 3                  # otro N, para probar
npm run measure:generation -- --cases C1,C3          # solo algunos casos
npm run measure:generation -- --note "Razonamiento low"
npm run measure:generation -- --label razonamiento-none   # sufijo en el nombre del JSON
# Experimento de objetivo: un solo caso, un --goal por objetivo
npm run measure:generation -- --cases C6 --goal "Bajar de peso" --goal "Aumentar masa muscular" --goal "Comer más ordenado"
# Comparar con la corrida anterior (un JSON de esta carpeta)
npm run measure:generation -- --label t59-plantilla-v5 --compare 2026-11-13-openai-gpt-6-luna-paso1-linea-de-base-8-casos.json
# Comparar dos corridas guardadas, sin generar
npm run measure:generation -- --from 2026-12-08-openai-gpt-6-luna-t51-rag-v10.json --compare 2026-11-07-openai-gpt-6-luna-catalogo-ampliado.json
```

Desde Git Bash, anteponer `MSYS_NO_PATHCONV=1` cuando un argumento empieza con `/app/...`.
Si no, Git Bash lo reescribe como ruta de Windows.

- **`--compare`** imprime, después de las tablas, la diferencia con la corrida anterior en
  cada indicador de calidad y de pautas, sobre los casos que las dos tienen en común. Una
  diferencia "supera el ruido" cuando los intervalos de Wilson al 95 % de las dos corridas no
  se solapan. Es un criterio conservador: con N=10 por caso, solo detecta cambios grandes.
  Para los indicadores por opción el intervalo es optimista, porque las opciones de una misma
  propuesta no son independientes. Lista aparte los cambios por caso que superan el ruido.
  Desde T51 suma el **IC 95 % de la diferencia** por el método de Newcombe, sobre todos los
  casos en común. Si no contiene el cero, la diferencia sumada no se explica por el ruido. Es
  menos exigente que la marca de los intervalos que no se solapan.
- **`--from`** vuelve a resumir una corrida guardada con las funciones de hoy y la compara con
  la de `--compare`, sin generar. Sirve, por ejemplo, para comparar contra una línea de base
  vieja.
- **El tiempo no se usa para juzgar un cambio.** Depende de la franja horaria del proveedor
  (por ejemplo, un viernes a la noche), así que la comparación lo muestra como informativo. Se
  evaluó aparte, en la medición definitiva (T77). Los tokens de entrada sí son comparables.

- **N=10 en toda corrida que defina algo** (T58): una línea de base, la adopción de un cambio
  o una comparación entre cards. Un N menor sirve solo para probar el script.
- **Experimento de objetivo:** antes de cada generación cambia el objetivo del paciente del
  caso, en round-robin, y al terminar le devuelve el original, también si la corrida falla.

- Mide con el proveedor que tenga configurado `nutria-ia`. Para cambiarlo, editar
  `AI_PROVIDER` y `AI_MODEL` en `nutria-ia/.env` y recrear el servicio:
  `docker compose -f nutria-backend/docker-compose.yml up -d ia`. El nivel de
  razonamiento no queda en la traza: anotarlo con `--note`.
- Corre solo a mano: no forma parte de los tests, de la CI ni del despliegue. Con un
  proveedor real, cada generación tiene costo.
- Todas las generaciones salen de una sola cuenta, así que chocan con el límite de
  generaciones por nutricionista (DA-53; 20 por hora por defecto). Antes de medir, subir
  `PLAN_GENERATION_RATE_LIMIT_MAX` en `nutria-backend/.env` (por ejemplo a 200) y correr
  `npm run up`. Si el límite corta igual, el script aborta y lo avisa.
- Cada generación crea un borrador en el paciente del caso, que se puede abrir en el
  editor. `npm run db:reset` los borra.
- Imprime las tablas de abajo, listas para copiar, y escribe el JSON en esta carpeta.

## Qué mide

### El tiempo total: de la solicitud a la propuesta validada

Es el tiempo que formaliza la Tabla 7 del IA2: "desde la solicitud hasta la propuesta
validada disponible en el editor". El script lo mide con `performance.now()` así:

- **Empieza** justo antes de enviar `POST /patients/:id/plans/generate`. Equivale al clic
  en "Generar" del editor.
- **Termina** cuando terminó de recibir y leer la respuesta `201`. En ese momento el
  borrador ya está guardado con sus ítems, sus hallazgos y su traza, y es lo que el editor
  mostraría.

Entre esos dos puntos pasa todo esto, en orden:

| # | Paso | Dónde | Parte |
|---|---|---|---|
| 1 | Autenticación (JWT y estado de la cuenta) y validación de la request | Backend | Overhead |
| 2 | Lectura del paciente, sus condiciones, el catálogo y las reglas `prohibited` | Backend → Postgres | Overhead |
| 3 | Catálogo permitido y contexto anonimizado (DA-31) | Backend | Overhead |
| 4 | Llamada HTTP a `nutria-ia` y armado del prompt con la plantilla versionada | Backend → `nutria-ia` | Overhead |
| 5 | **Llamada al proveedor**: la request por internet a Google u OpenAI, la generación del modelo (con su razonamiento) y la respuesta | `nutria-ia` → proveedor | **Proveedor** |
| 6 | Validación estricta de la salida contra el contrato (DA-28) | `nutria-ia` | Overhead |
| 7 | Validación con Zod, resolución de los códigos a ítems y motor de reglas | Backend | Overhead |
| 8 | Transacción: borrador, ítems, hallazgos y traza | Backend → Postgres | Overhead |
| 9 | Serialización y respuesta | Backend | Overhead |

- **Proveedor** es `ai_generation.duration_ms`, que `nutria-ia` mide solo alrededor del
  paso 5.
- **Overhead** es el total menos el proveedor, o sea los pasos 1–4 y 6–9 más la red interna
  de Docker. Es lo que el sistema controla: el proveedor no.

**Qué no incluye**, y por qué no cambia la conclusión:

- **El navegador y Traefik.** El script corre dentro de la red de Docker y le habla al
  backend directo. Desde el navegador se suman la red hasta el servidor y el render del
  editor: decenas de milisegundos en local, algo más en staging, frente a 12–14 s del
  proveedor.
- **Login y navegación previa.** No son parte de la generación.
- **Reintentos.** No hay: ningún SDK reintenta (DA-28) y el script mide cada intento por
  separado.
- **Concurrencia.** Las generaciones van de a una. Con varios profesionales generando a la
  vez, el backend casi no cambia (unos 110 ms por generación), y el límite lo pone el
  proveedor.

Los tiempos se calculan solo sobre las generaciones válidas (`201`): una falla no llega a
ser una propuesta validada. En estas corridas no hubo fallas.

### El P95

El P95 es el tiempo dentro del cual terminó el 95 % de las generaciones. Se usa en vez del
promedio porque la meta es sobre la espera que tiene el profesional casi siempre, incluidas
las generaciones lentas, que el promedio esconde. Es la formalización de la Tabla 7.

**Cálculo (rango más cercano):**

1. Se ordenan los N tiempos de menor a mayor.
2. El P95 es el valor en la posición ⌈0,95 × N⌉.

Siempre es un tiempo que realmente ocurrió, sin interpolar. Con este método:

| Muestras (N) | Posición del P95 | Qué significa | Para cumplir ≤ 15 s |
|---|---|---|---|
| 21 (7 casos × 3) | 20.ª | El segundo más lento | A lo sumo 1 de 21 por encima de 15 s |
| 35 (7 casos × 5) | 34.ª | El segundo más lento | A lo sumo 1 de 35 |
| 70 (7 casos × 10) | 67.ª | El cuarto más lento | A lo sumo 3 de 70 |
| 140 (7 casos × 20) | 133.ª | El octavo más lento | A lo sumo 7 de 140 |

El P50 (mediana) se calcula igual, en la posición ⌈0,5 × N⌉: con 21 muestras es la 11.ª.

**Lectura:**

- **Con 21 muestras, el P95 es casi el máximo.** Una sola generación lenta lo mueve
  mucho: es indicativo, no definitivo. La medición definitiva es del Incremento 4, con el
  proveedor elegido y más muestras (N=10 o más por caso).
- **Cada columna tiene su propio P95**, calculado sobre sus valores. El P95 del total no es
  la suma del P95 del proveedor y el del overhead, porque la generación más lenta en una
  columna no es necesariamente la más lenta en la otra.
- **Por caso, con 3 muestras,** P95 y máximo coinciden, porque ⌈0,95 × 3⌉ = 3. Las tablas
  por caso sirven para ver la variación, no para evaluar la meta por caso.

### Otras columnas

| Columna | Qué es |
|---|---|
| Válidas | Generaciones que terminaron en `201`: la salida cumplió el contrato y el plan se guardó. Las fallas se cuentan por su `reason` (`invalid_output`, `provider_error`, `provider_timeout`…). |
| Sin bloqueantes | Propuestas válidas con `validation_result` distinto de `blocking`. La meta del 95 % se calcula sobre los intentos: una falla tampoco es una propuesta utilizable. |
| Tokens y costo | De la traza, incluidas las fallas que llegaron al proveedor. Los de salida incluyen los de razonamiento, que desde la prueba de la plantilla v2 también se registran aparte ("De razonamiento"; vacío si el proveedor no los informa). El costo usa la tabla `PRICES` del script (USD por millón de tokens), que anota la fuente y la fecha de cada precio. |
| Opciones y caracteres | El tamaño de cada propuesta válida: la cantidad de opciones y el largo de los seis textos que redacta la IA. Están solo en el JSON, no en la tabla impresa. |

### Validez nutricional (T58)

Desde T58, cada propuesta válida se evalúa en el momento con el catálogo del motor de reglas
de la cuenta. Fundamento en la
[ficha de la decisión](../decisiones/evaluadores-de-validez-de-la-generacion.md) (DA-44). Cada
generación guarda su evaluación en el JSON (`evaluation`), y el script imprime estas tablas:

| Tabla | Qué es |
|---|---|
| Tipo de opción | De receta: la opción tiene al menos un ítem de receta. "Receta con otros ítems" es la parte de esas que suma, por ejemplo, una fruta. Armada: solo alimentos, grupos o texto libre. Porcentajes sobre las opciones no vacías. "Armadas incompletas" (desde el paso 1 del 13/11) es el % de las armadas con un hallazgo de composición (R-03, R-04): el criterio de cierre de T60. |
| Recetas repetidas | Propuestas con alguna receta en más de una opción. Se cuentan las recetas repetidas entre comidas distintas y dentro de la misma comida. |
| Factibilidad | Ítems de receta que el caso no puede hacer: "Sin el equipamiento", si el método de cocción necesita un equipo que el paciente marcó que no tiene (el perfil sale de su ficha desde T62). "Superan los minutos del paciente (dato)" cuenta las recetas cuyo tiempo supera sus minutos por día: desde DA-50 es solo un dato, no una falla, porque el tiempo es una referencia de la receta y puede cocinarla otra persona (hasta el paso 6 se llamaba "Superan el tiempo" y se leía como falla). "Sin método de cocción" es una receta sin método cargado. |
| Hallazgos por tipo | Los del motor, como "bloqueantes / advertencias". Muestra las exclusiones (`direct_condition`, `pathology_rule`) y la composición, que antes se contaban a mano. |
| Pautas | El cumplimiento de las [pautas de adecuación](../pautas-de-adecuacion.md) que se aplican a cada caso. Nivel plan: % de propuestas que cumplen. Nivel opción: % de las opciones de esas comidas, agrupadas en todas las propuestas. Los indicadores "pauta · nombre" son los que el documento pide aparte o por componente. "—" es que no se aplica al paciente o que no hubo nada que medir. |
| Categorías por comida | Solo con `--goal`: % de opciones de cada comida que aportan cada categoría, por objetivo. |

Lecturas que conviene tener presentes:

- **No es una validación clínica.** Las pautas son S, pero los criterios que las llevan al
  catálogo son V. Un 100 % dice que la propuesta cumple esa traducción.
- **Los ítems con un hallazgo bloqueante no cuentan para ninguna pauta** (CM-03), salvo para
  PA-OBE-07, que mide lo que está en el plan.
- **Las pautas OBE se aplican solo cuando el objetivo dice "bajar de peso"** (CM-08). Ningún
  caso de T41 lo tiene: se ejercitan en el experimento de objetivo.

### RAG (T51)

Desde T51, cada generación guarda en el JSON:
- la recuperación de la traza (`retrieval`): estado, motivo, duración, versión del corpus y de
  la consulta, y los fragmentos con su código, documento, página y similitud;
- las citas del plan (`citations`), leídas de `plan_citation` porque la API no expone el
  fragmento ni el documento;
- los dos textos que pueden citar (`texts`);
- cuántos textos tienen una marca entre corchetes (`textMarkers`);
- la causa de una salida inválida (`failureCause`);
- el diagnóstico por etapa de cada pauta (`stages`).

La [ficha de la evaluación](../decisiones/evaluacion-del-rag.md) explica cómo se leen.

| Tabla o regla | Qué es |
|---|---|
| Recuperación unavailable | Una generación con `retrieval.status: unavailable` cuenta como falla de la corrida, aunque el plan se haya guardado (DA-55, punto 5). Va en las fallas como `retrieval_unavailable_<motivo>` y no suma a válidas ni a sin bloqueantes. |
| Rechazadas por citas | Las salidas inválidas cuyo rechazo vino de las citas (DA-55, punto 2): citas sin fragmentos recuperados, un fragmento que no se envió o una oración que no existe. El script repite el control de `nutria-ia` sobre la respuesta cruda de la traza. Van en las fallas como `invalid_output_citations`; las demás, como `invalid_output_other`. Porcentaje sobre los intentos, con su intervalo. |
| Recuperación | Por caso: cuántas generaciones terminaron en cada estado (`ok`, `empty`, `disabled`, `unavailable`), el P95 de la recuperación y los fragmentos por generación. La recuperación ocurre antes del cronómetro del proveedor, así que su tiempo está dentro del overhead. |
| Citas | Propuestas válidas con al menos una cita, citas por propuesta y propuestas con marcas de cita en el texto, como "[citation]". La v10 pide citar solo en el campo `citations` (regla 6), y lo que queda en el texto llega al plan del paciente. Desde la limpieza de marcas de `nutria-ia` (DA-59), la columna cuenta lo que llega al paciente; lo que escribió el modelo queda en `raw_response`. |
| Diagnóstico por etapa | Por pauta, sumado sobre los casos a los que se aplica. "Llegó su fragmento": en qué % de las propuestas llegó un fragmento de una página de la pauta (`GUIDELINE_SOURCES` en `adequacy-guidelines.js`, las mismas de la calibración). "Se citó": si alguna cita es de esa página; es una aproximación por página. "Cumple cuando llegó / no llegó": el cumplimiento separado por esa condición. Dentro de un caso no es un experimento, porque la consulta es la misma. |

## Casos

Los define `nutria-backend/scripts/seed-data/clinical-cases.js` y el seed los carga en
`nutricionista@nutria.com`. Todo es ficticio. El resultado esperado de cada caso contra
la matriz de reglas de T35 está en la ficha R-05 de
[`reglas-clinicas.md`](../reglas-clinicas.md#casos-de-t41) y lo prueba
`clinical-cases.rules.test.js`. Las corridas de abajo son anteriores a T35 y no tienen
reglas por patología cargadas, salvo las del [benchmark DA-12](#01112026--benchmark-da-12-con-la-matriz-de-t35).

| Código | Caso | Paciente | Condición | Contexto | Factibilidad (T58) |
|---|---|---|---|---|---|
| C1 | Celiaquía | Sofía Medina | Patología Celiaquía | Cocina poco (20 min); almuerza en la oficina con microondas y sin heladera | Sin horno; 20 min |
| C2 | Diabetes | Ricardo Benítez | Patología Diabetes | Cocina y le gusta; come en casa | Todo; 60 min |
| C3 | Hipertensión | Elena Quiroga | Patología Hipertensión | **No cocina**: compra comida hecha (solo recetas sin cocción) | Solo sin cocción; sin tope |
| C4 | Alergia alimentaria | Pablo Herrera | Alergia al grupo Huevos | Cocina; almuerza en el trabajo | Todo; 40 min |
| C5 | Intolerancia | Natalia Vega | Intolerancia a Leche | Cocina y le gusta; trabaja desde la casa | Todo; 45 min |
| C6 | Sin condiciones | Federico Luna | — | Cocina poco; almuerza afuera dos veces por semana | Todo; 30 min |
| C7 | Rechazo de un grupo | Joaquín Ruiz (menor) | Rechazo del grupo Legumbres, con sus subgrupos | Almuerza en el comedor escolar | Todo; 30 min |
| C8 | Bajar de peso | Mariana Paredes | — (objetivo "Bajar de peso") | Cocina y le gusta; trabaja desde la casa | Todo; 30 min |

C8 se sumó el 13/11/2026 para que la medición ejercite siempre las pautas OBE, las únicas de
un objetivo (T57). Las corridas anteriores tienen 7 casos: para compararlas, `--compare` usa
solo los casos en común.

Desde T62 (paso 5, 14/11/2026), la factibilidad sale de los datos estructurados de la ficha:
horno, anafe y microondas, y minutos por día (`feasibilityProfile`). Antes era un perfil de
prueba en `clinical-cases.js` con los mismos valores.

## 01/11/2026 — sin RAG, por el backend

### Resumen para el informe

Medición preliminar del Incremento 3 sobre los 7 casos ficticios del Plan 5.6, por el
recorrido completo del sistema, con los dos candidatos de DA-12 (razonamiento `low`,
plantilla `plan_proposal_v1`, sin RAG, sin reglas clínicas cargadas). Se hicieron 21
generaciones por proveedor, 3 por caso.

- **Tiempo hasta la propuesta validada:**
  - Con razonamiento `low`, ninguno de los dos cumple la meta de 15 s en P95: Gemini 3.8
    Flash tardó 17,1 s y GPT-6 Luna 16,4 s. Con `none`, GPT-6 Luna baja a 10,5 s (ver la
    sección siguiente).
  - La mediana está por debajo (13,8 s y 12,1 s): el 81 % y el 86 % de las generaciones
    terminaron en 15 s o menos.
  - El 99 % del tiempo es del proveedor. El sistema agrega unos 110 ms.
- **Validez:** 42 de 42 salidas cumplieron el contrato.
- **Propuestas sin hallazgos bloqueantes:** 95,2 % en los dos (20 de 21). Es una cota
  superior, porque todavía no hay reglas de patologías que puedan bloquear.
- **Costo por generación:** US$ 0,018 con Gemini y US$ 0,002 con OpenAI.

### Condiciones

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → proveedor, en el stack local (Docker Desktop, Windows), recién reseteado con `npm run db:reset` |
| Plantilla | `plan_proposal_v1` |
| Razonamiento | `low` en los dos proveedores reales |
| Comidas | Las cuatro (por defecto) |
| Catálogo enviado | El común completo menos lo excluido por las condiciones de cada caso (DA-31): unos 13 000 tokens de entrada en OpenAI y 16 000 en Gemini, con el mismo prompt |
| Reglas clínicas cargadas | Ninguna (`clinical_rule` vacía hasta T35). Las patologías no generan hallazgos: el motor aplica solo las condiciones directas, los ítems no reconocidos y la composición (DA-29, DA-30). |
| RAG | No |
| Corridas | Simulado: N=5 (35 generaciones), a las 14:21, en menos de 5 s. Gemini: N=3 (21), de 14:22 a 14:27. OpenAI: N=3 (21), de 14:27 a 14:32. Las tres en serie y en round-robin por caso. |

### Resumen por proveedor

| | Simulado | Gemini `gemini-3.8-flash` | OpenAI `gpt-6-luna` |
|---|---|---|---|
| Archivo | [JSON](2026-11-01-fake-fake-deterministic.json) | [JSON](2026-11-01-gemini-gemini-3.8-flash.json) | [JSON](2026-11-01-openai-gpt-6-luna.json) |
| Válidas | 35/35 | 21/21 | 21/21 |
| **Total P50** | 105 ms | 13 839 ms | 12 098 ms |
| **Total P95** (meta ≤ 15 s) | 174 ms | **17 132 ms ✗** | **16 430 ms ✗** |
| Total máximo | 209 ms | 20 607 ms | 17 803 ms |
| Total medio | 107 ms | 13 984 ms | 12 394 ms |
| Proveedor medio | ≈ 1 ms | 13 870 ms | 12 286 ms |
| Overhead medio / P95 | 106 / 172 ms | 114 / 176 ms | 108 / 153 ms |
| **Sin bloqueantes** (meta ≥ 95 %) | No aplica (ver abajo) | **95,2 % ✓** (20/21) | **95,2 % ✓** (20/21) |
| Advertencias de composición | — | 20 en 21 propuestas | 56 en 21 propuestas |
| Tokens de entrada / salida (media) | — | 15 900 / 1 561 | 13 163 / 1 158 |
| Costo por generación | 0 | US$ 0,0178 | US$ 0,0019 |
| Costo de la corrida | 0 | US$ 0,37 | US$ 0,04 |

Precios: Gemini US$ 0,75 de entrada y 3,75 de salida por millón (hasta el 31/12/2026;
desde el 01/01/2027, 1,50 y 7,50); OpenAI US$ 0,10 y 0,50. Consultados el 01/11/2026 en
las páginas oficiales enlazadas en el script.

### Tiempos ordenados

Los 21 tiempos totales de cada proveedor, en milisegundos y de menor a mayor. La mediana
(P50) es el 11.º valor y el P95 es el 20.º (ver [El P95](#el-p95)). En negrita, los que
superan los 15 s.

| Posición | Gemini `gemini-3.8-flash` | OpenAI `gpt-6-luna` |
|---|---|---|
| 1.º–5.º | 10 981 · 11 161 · 12 018 · 12 307 · 12 592 | 8 487 · 9 541 · 10 161 · 10 311 · 10 476 |
| 6.º–10.º | 12 781 · 12 808 · 13 555 · 13 636 · 13 693 | 10 772 · 11 073 · 11 428 · 11 579 · 12 046 |
| **11.º (P50)** | **13 839** | **12 098** |
| 12.º–17.º | 13 944 · 14 072 · 14 145 · 14 663 · 14 733 · 14 863 | 12 188 · 12 504 · 12 548 · 13 333 · 13 935 · 14 037 |
| 18.º–19.º | **15 060** · **15 075** | 14 420 · **15 102** |
| **20.º (P95)** | **17 132** | **16 430** |
| 21.º (máximo) | **20 607** | **17 803** |
| Por encima de 15 s | 4 de 21 (19 %) | 3 de 21 (14 %) |

Para cumplir la meta con 21 muestras, a lo sumo una generación puede superar los 15 s.
Gemini tiene cuatro, dos de ellas por menos de 0,1 s. OpenAI tiene tres. El P95 lo fija
la segunda generación más lenta, así que con esta muestra basta una generación lenta de
más para que no se cumpla.

### Simulado (`fake-deterministic`)

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) |
|---|---|---|---|---|---|---|---|---|
| C1 | 5 | 5 | 0 | 109 | 209 | 209 | 1 | 208 |
| C2 | 5 | 5 | 0 | 98 | 129 | 129 | 1 | 128 |
| C3 | 5 | 5 | 0 | 114 | 174 | 174 | 2 | 172 |
| C4 | 5 | 5 | 0 | 106 | 130 | 130 | 2 | 128 |
| C5 | 5 | 5 | 0 | 95 | 111 | 111 | 1 | 110 |
| C6 | 5 | 5 | 0 | 106 | 119 | 119 | 1 | 118 |
| C7 | 5 | 5 | 0 | 95 | 121 | 121 | 1 | 121 |
| **Global** | 35 | 35 | 0 | 105 | 174 | 209 | 2 | 172 |

El simulado no participa de la elección del proveedor, que se decide con los proveedores
reales. Sirve para dos cosas:

- **Comprobar que el recorrido completo funciona** sin costo: 35 de 35 generaciones
  válidas, con borrador, hallazgos y traza.
- **Medir lo que agrega el sistema.** Sin proveedor, la generación completa tarda unos
  100 ms (P95 174 ms). Ese es el overhead que también aparece en las corridas reales.

Su columna "Sin bloqueantes" (0 %) no aplica. El simulado agrega a propósito un ítem de
texto libre en cada propuesta para ejercitar el ítem no reconocido (DA-26), así que todas
tienen un bloqueante por diseño. En esta corrida el texto era "Agua"; desde T88 es "[Ítem
simulado fuera del catálogo]". Tampoco informa tokens.

### Gemini `gemini-3.8-flash`

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 3 | 3 | 3 | 14 733 | 20 607 | 20 607 | 20 429 | 178 | 16 259 | 1 589 | US$ 0,0545 |
| C2 | 3 | 3 | 3 | 14 072 | 14 663 | 14 663 | 14 549 | 176 | 16 273 | 1 635 | US$ 0,0550 |
| C3 | 3 | 3 | 2 | 13 693 | 15 075 | 15 075 | 14 954 | 121 | 15 358 | 1 558 | US$ 0,0521 |
| C4 | 3 | 3 | 3 | 12 808 | 14 145 | 14 145 | 14 010 | 143 | 15 754 | 1 460 | US$ 0,0519 |
| C5 | 3 | 3 | 3 | 14 863 | 17 132 | 17 132 | 17 027 | 161 | 16 045 | 1 600 | US$ 0,0541 |
| C6 | 3 | 3 | 3 | 13 944 | 15 060 | 15 060 | 14 932 | 128 | 16 243 | 1 655 | US$ 0,0552 |
| C7 | 3 | 3 | 3 | 11 161 | 12 781 | 12 781 | 12 674 | 107 | 15 370 | 1 433 | US$ 0,0507 |
| **Global** | 21 | 21 | 20 | 13 839 | 17 132 | 20 607 | 17 027 | 176 | 15 900 | 1 561 | US$ 0,3734 |

### OpenAI `gpt-6-luna`

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 3 | 3 | 3 | 16 430 | 17 803 | 17 803 | 17 626 | 177 | 13 457 | 1 490 | US$ 0,0063 |
| C2 | 3 | 3 | 3 | 9 541 | 10 476 | 10 476 | 10 409 | 153 | 13 476 | 871 | US$ 0,0053 |
| C3 | 3 | 3 | 2 | 11 579 | 12 548 | 12 548 | 12 458 | 127 | 12 690 | 1 149 | US$ 0,0055 |
| C4 | 3 | 3 | 3 | 12 188 | 13 333 | 13 333 | 13 190 | 143 | 13 042 | 1 194 | US$ 0,0057 |
| C5 | 3 | 3 | 3 | 12 504 | 14 037 | 14 037 | 13 932 | 150 | 13 282 | 1 084 | US$ 0,0056 |
| C6 | 3 | 3 | 3 | 12 046 | 12 098 | 12 098 | 12 008 | 112 | 13 444 | 1 103 | US$ 0,0057 |
| C7 | 3 | 3 | 3 | 13 935 | 14 420 | 14 420 | 14 307 | 113 | 12 749 | 1 216 | US$ 0,0056 |
| **Global** | 21 | 21 | 20 | 12 098 | 16 430 | 17 803 | 16 328 | 153 | 13 163 | 1 158 | US$ 0,0398 |

### Observaciones

- **Tiempo: ningún proveedor cumple los 15 s en P95.**
  - La mediana queda por debajo (12,1 s en OpenAI y 13,8 s en Gemini), pero 3 de 21
    generaciones en OpenAI y 4 de 21 en Gemini superan los 15 s. Con 21 muestras se admite
    una sola.
  - Casi todo el tiempo es del proveedor: el sistema suma unos 110 ms, igual que con el
    simulado. Mejorar el P95 depende de lo que se envía y de cómo se pide (riesgo 10): menos
    catálogo por solicitud (hoy unos 13 000 a 16 000 tokens de entrada), otro nivel de
    razonamiento u otro modelo.
  - Si no se alcanza, se documentan las condiciones de la prueba, como prevé el plan de
    contingencia del riesgo.
  - Los tokens de entrada no explican las diferencias entre casos. Los siete envían casi lo
    mismo, y la variación es del proveedor: en OpenAI, el mismo caso C1 tardó entre 15,1 s
    y 17,8 s.
- **Qué explica el tiempo del proveedor: los tokens de salida.** Los tokens de salida
  incluyen el razonamiento del modelo.
  - **OpenAI:** la correlación entre la duración y los tokens de salida es de 0,92. Cada
    token de salida suma unos 10,5 ms, y casi no hay tiempo fijo. Las tres generaciones más
    rápidas produjeron 770 a 994 tokens (8,4 a 10,0 s); las tres más lentas, 1 363 a 1 598
    (15,0 a 17,6 s). A ese ritmo, 15 s equivalen a unos 1 400 tokens de salida.
  - **Gemini:** la relación es más débil (0,59, unos 8 ms por token más 1,2 s fijos) y
    tiene una generación atípica de 20,4 s con 1 542 tokens.
  - **La entrada pesa poco en el tiempo.** Con la entrada casi fija (12 700 a 16 300
    tokens), no se puede medir su efecto en esta corrida. Pero en las muestras del 01/11,
    con 1 769 tokens de entrada, OpenAI tardó lo mismo por token de salida (unos 830
    tokens en 8 a 10 s). Achicar el catálogo baja el costo, pero no el P95.
  - **Consecuencia para el riesgo 10:** lo que mejora el P95 es reducir la salida: un
    razonamiento más bajo, menos opciones por comida o textos más cortos (con una plantilla
    nueva y versionada). Otra opción es repartir la generación en llamadas paralelas por
    comida. Cada cambio se mide con este script contra esta corrida. El razonamiento más
    bajo ya se probó: está en la sección siguiente.
- **Coincide con las muestras del 01/11.** La generación desde el frontend con Lucía tardó
  12 618 ms de proveedor (OpenAI, 13 238 tokens de entrada). Acá la media de OpenAI es de
  12 286 ms, con unos 13 000 tokens.
- **Validez: 42 de 42 salidas reales cumplieron el contrato**, sin `invalid_output` ni
  fallas del proveedor.
- **Bloqueantes: 20 de 21 en los dos proveedores, y la falla es la misma.** En C3, la
  paciente que no cocina y compra comida hecha, los dos modelos propusieron una vez
  comida de rotisería como texto libre: Gemini "Pollo al horno de rotisería" y otros dos,
  OpenAI "Comida hecha de rotisería con una fuente de proteínas, verduras y arroz o papa".
  Quedan como ítems no reconocidos (DA-26). No es un error del modelo sino un hueco del
  catálogo: no hay comida comprada hecha. La entrevista (T35) dirá si hace falta.
- **El 95 % de esta corrida es optimista.** Sin reglas clínicas cargadas, celiaquía,
  diabetes e hipertensión no generan hallazgos. Lo único que puede bloquear son las
  condiciones directas (alergia, intolerancia, rechazo) y los ítems no reconocidos. Con la
  matriz de T35 cargada hay que volver a medir.
- **Condiciones directas: ninguna violada.** C4 no recibió huevo ni recetas con huevo, C5
  no recibió leche y C7 no recibió legumbres. El catálogo enviado ya los excluye (DA-31),
  así que esto mide el filtro, no al modelo.
- **Celiaquía (C1), lectura manual:** los cereales propuestos son siempre las variantes
  "sin TACC" (pan, fideos, galletitas, avena). Gemini usó tres recetas sin trigo, avena,
  cebada ni centeno, y OpenAI ninguna. No apareció la receta de avena común que señaló la
  muestra del 01/11.
- **Composición:** OpenAI dejó 56 advertencias en 21 propuestas y Gemini 20. Las dos son
  advertencias (RF-44), no bloqueos.
- **Costo:** Gemini sale unas 9 veces más caro por generación con los precios actuales, y
  unas 18 veces desde el aumento del 01/01/2027.
- **Muestra chica:** 3 corridas por caso alcanzan para ver el orden de magnitud y comparar
  proveedores, no para comparar casos entre sí. Las diferencias entre casos del mismo
  proveedor (por ejemplo, C1 contra C2 en OpenAI) pueden ser solo variación entre corridas.

## 01/11/2026 — razonamiento más bajo (riesgo 10)

Prueba hecha a partir de la observación anterior: el tiempo del proveedor depende de los
tokens de salida, y esos tokens incluyen el razonamiento. Se repitió la corrida bajando
solo el nivel de razonamiento, con todo lo demás igual: mismos casos, N=3, plantilla
`plan_proposal_v1` y la misma base, con los borradores anteriores todavía cargados. Corrió
de 14:45 a 14:48.

### Resumen para el informe

- **Con el razonamiento en `none`, GPT-6 Luna cumple la meta de tiempo con margen.**
  - El P95 pasó de 16,4 s a 10,5 s, y el máximo de 17,8 s a 10,6 s. Las 21 generaciones
    terminaron en menos de 11 s.
  - Se mantuvieron la validez (21 de 21) y la proporción sin bloqueantes (95,2 %), con el
    mismo costo.
- **Hay señales de menor calidad en el caso de celiaquía.** En 1 de 3 generaciones propuso
  una receta con avena común, y en otra escribió como texto libre una avena que el catálogo
  ya tenía. Con `low` no pasó en ninguno de los 3 intentos. La muestra es chica, pero el
  riesgo es clínico (riesgo 1).
- **Gemini 3.8 Flash no tiene este margen.** No admite un nivel por debajo de `low`, así
  que sigue en un P95 de 17,1 s.

### Niveles probados

| Proveedor | Nivel | Resultado |
|---|---|---|
| OpenAI `gpt-6-luna` | `minimal` | **No admitido.** La API responde `400`: el modelo solo acepta `none`, `low`, `medium` (por defecto), `high`, `xhigh` y `max` ([página del modelo](https://developers.openai.com/api/docs/models/gpt-6-luna)). Las 21 generaciones fallaron en menos de 1 s, sin costo. No se guardó el JSON. |
| OpenAI `gpt-6-luna` | `none` | Medido: [JSON](2026-11-01-openai-gpt-6-luna-razonamiento-none.json) |
| Gemini `gemini-3.8-flash` | `minimal` | **No admitido.** La API responde `400` "Thinking level MINIMAL is not supported for this model". Para este modelo, `low` ya es el mínimo. No se guardó el JSON. |

El `.env.example` de `nutria-ia` lista los niveles que declara cada SDK. Cuáles admite cada
modelo lo decide su API, y esta prueba lo confirma para los dos candidatos.

### OpenAI `gpt-6-luna`: `low` frente a `none`

| | `low` (corrida anterior) | `none` |
|---|---|---|
| Válidas | 21/21 | 21/21 |
| **Total P50** | 12 098 ms | **8 771 ms** |
| **Total P95** (meta ≤ 15 s) | 16 430 ms ✗ | **10 484 ms ✓** |
| Total máximo | 17 803 ms | 10 562 ms |
| Total medio | 12 394 ms | 8 857 ms (−29 %) |
| Proveedor medio | 12 286 ms | 8 753 ms |
| Overhead medio | 108 ms | 104 ms |
| Por encima de 15 s | 3 de 21 | 0 de 21 |
| Tokens de salida (media) | 1 158 | 1 082 (−7 %) |
| Tiempo por token de salida | ≈ 10,6 ms | ≈ 8,1 ms |
| Costo por generación | US$ 0,0019 | US$ 0,0019 |

Tiempos totales de `none`, ordenados (ms):

| Posición | Valores |
|---|---|
| 1.º–10.º | 7 459 · 7 572 · 7 761 · 8 137 · 8 172 · 8 181 · 8 195 · 8 282 · 8 320 · 8 619 |
| **11.º (P50)** | **8 771** |
| 12.º–19.º | 8 810 · 8 935 · 9 085 · 9 146 · 9 551 · 9 968 · 9 987 · 9 992 |
| **20.º (P95)** | **10 484** |
| 21.º (máximo) | 10 562 |

Por caso:

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 3 | 3 | 2 | 9 992 | 10 562 | 10 562 | 10 477 | 122 | 13 457 | 1 220 | US$ 0,0059 |
| C2 | 3 | 3 | 3 | 8 181 | 8 320 | 8 320 | 8 237 | 83 | 13 476 | 956 | US$ 0,0055 |
| C3 | 3 | 3 | 3 | 8 172 | 9 085 | 9 085 | 8 995 | 148 | 12 690 | 1 017 | US$ 0,0053 |
| C4 | 3 | 3 | 3 | 8 195 | 10 484 | 10 484 | 10 410 | 89 | 13 042 | 1 126 | US$ 0,0056 |
| C5 | 3 | 3 | 3 | 8 771 | 9 551 | 9 551 | 9 388 | 163 | 13 282 | 1 180 | US$ 0,0058 |
| C6 | 3 | 3 | 3 | 9 146 | 9 987 | 9 987 | 9 847 | 140 | 13 444 | 1 073 | US$ 0,0056 |
| C7 | 3 | 3 | 3 | 8 619 | 8 935 | 8 935 | 8 758 | 177 | 12 749 | 1 004 | US$ 0,0053 |
| **Global** | 21 | 21 | 20 | 8 771 | 10 484 | 10 562 | 10 410 | 163 | 13 163 | 1 082 | US$ 0,0390 |

### Calidad: `low` frente a `none`

| | `low` | `none` |
|---|---|---|
| Sin bloqueantes | 20/21 | 20/21 |
| Sin ningún hallazgo | 3/21 | 3/21 |
| Advertencias de composición | 56 | 49 |
| Opciones por propuesta (media) | 14,7 | 15,6 |
| Ítems por propuesta (media) | 24,8 | 22,6 |
| Opciones con receta por propuesta (media) | 10,0 | 12,4 |
| Caracteres de los seis textos (media) | 1 508 | 1 744 |
| Avena común en C1 (celiaquía) | 0 de 3 | 1 de 3 |
| Ítems de texto libre por algo que está en el catálogo | 0 | 2, en un intento de C1 |

Los caracteres de `low` se calcularon después, desde los borradores guardados en la base.
El script todavía no los registraba en esa corrida: desde esta prueba registra las
opciones y el largo de los textos de cada generación.

### Observaciones

- **El ahorro no viene de escribir menos.** Con `none` la salida tiene solo un 7 % menos de
  tokens: los textos son algo más largos y la cantidad de opciones es parecida. Lo que cae
  es el tiempo por token, de ≈ 10,6 ms a ≈ 8,1 ms. Con `low`, el modelo dedica parte del
  tiempo a razonar antes de escribir. La traza guarda la salida y el razonamiento sumados,
  así que no se puede separar cuánto pesa cada uno. Registrarlos aparte (los dos SDK los
  informan) permitiría medirlo. Se registraron después: ver la sección de la plantilla v2.
- **Celiaquía (C1):**
  - **Avena común.** En el intento 2, `none` propuso "Avena cocida con leche y pera", que
    lleva *avena arrollada* común. Es el mismo riesgo que la muestra del 01/11 con
    "Panqueques de avena y banana".
  - **Texto libre.** En el intento 3 escribió "Avena certificada sin TACC" y "Licuado de
    banana con leche y avena certificada sin TACC" como texto libre, aunque el catálogo
    enviado tenía "Avena sin TACC". Quedaron como ítems no reconocidos (el único
    bloqueante de la corrida).
  - **Con `low`** usó "Avena sin TACC" del catálogo en los tres intentos.
  - **El motor no lo detecta todavía.** No hay reglas de celiaquía cargadas.
  - **Con las reglas de T35,** una regla `prohibited` sobre la avena común la saca del
    catálogo enviado, y con ella las recetas que la llevan (DA-31). El riesgo queda
    cubierto por el sistema y no por el modelo.
- **El bloqueo de C3 (rotisería)** no se repitió con `none`. Con 3 intentos por caso eso
  puede ser variación entre corridas.
- **Composición:** 49 advertencias contra 56, dentro de la variación esperable con esta
  muestra.

### Qué queda para decidir

No se cambió la configuración: el `.env` local de `nutria-ia` sigue con `low`, y staging no se tocó. Lo que
muestra la prueba, para DA-12 y para el riesgo 10:

- **OpenAI con `none` es hoy la única configuración medida que cumple las dos metas**, al
  costo más bajo. Conviene adoptarla recién con las reglas de T35 cargadas y volviendo a
  medir con las dos opciones: así el porcentaje sin bloqueantes incluye las patologías y se
  ve si la pérdida de calidad en celiaquía la absorbe el motor.
- **Para mantener `low` y bajar de 15 s,** queda reducir la salida con una plantilla nueva
  (`plan_proposal_v2`, con menos opciones por comida o textos más cortos) o generar las
  comidas en paralelo. Las dos se probaron más abajo: el paralelo sirve para OpenAI pero
  no para el P95 de Gemini, y la plantilla v2 baja el tiempo un 20 % en OpenAI.
- **Registrar aparte los tokens de razonamiento** en la traza, para atribuir el tiempo. Ya
  está hecho: ver la sección de la plantilla v2.

## 01/11/2026 — comidas en paralelo (riesgo 10)

Prueba de la otra vía para bajar el tiempo sin tocar el nivel de razonamiento: en lugar de
una llamada que escribe las cuatro comidas, cuatro llamadas simultáneas de una comida cada
una. Se hizo con los dos proveedores en `low`, el nivel con el que no se llegaba a los 15 s.
Terminó a las 15:20.

### Resumen para el informe

- **GPT-6 Luna:**
  - En paralelo, el P95 bajó de 17,3 s a 10,0 s, y la media de 12,3 s a 7,9 s (−36 %).
    Fue más rápido en 20 de los 21 pares, con un ahorro medio de 4,4 s.
  - El costo por generación se multiplica por 3,2 (de US$ 0,0019 a 0,0062).
  - Las comidas se coordinan peor: hay casi el triple de opciones repetidas entre almuerzo
    y cena o entre desayuno y merienda.
- **Gemini 3.8 Flash:**
  - Bajaron la mediana (de 13,3 s a 9,9 s) y la media (−19 %), pero no el P95 (de 15,9 s a
    16,6 s), y el máximo subió a 21,2 s.
  - Con cuatro llamadas, la espera es la de la más lenta, y Gemini varía mucho entre
    llamadas.
  - El costo por generación sube de US$ 0,018 a 0,057.
- **No se reduce a un cuarto.** Cada llamada vuelve a escribir los seis textos del plan y
  tiene una latencia base. Una comida sola tarda unos 6,5 a 7 s en OpenAI y 8 a 9,5 s en
  Gemini.
- **Comparado con la prueba anterior,** en OpenAI el razonamiento `none` da casi el mismo
  P95 (10,5 s) sin costo extra y sin perder coordinación entre comidas, aunque con el
  riesgo de calidad de celiaquía. El paralelo conserva `low`, pero cuesta el triple y
  requiere cambiar el contrato y el backend.

### Método

- **Directo contra `nutria-ia`** (`POST /plan-proposals`), desde un contenedor del backend
  en la red de Docker. Sin el backend, así que no incluye su overhead de unos 110 ms ni el
  motor de reglas.
- **Contexto de cada caso:** el último `context_sent` exitoso de su paciente en
  `ai_generation`, es decir, el contexto real que arma el backend, con el catálogo completo.
- **Una llamada:** el contexto tal cual, con las cuatro comidas.
- **En paralelo:** cuatro copias del contexto, cada una con `meal_types` de una sola
  comida y solo las recetas candidatas de esa comida, como las filtraría el backend.
  Salen a la vez, y el tiempo es hasta que responde la última.
- **Pares por caso e iteración:** las dos variantes se corrieron una detrás de la otra,
  alternando cuál iba primero, para que la variación del proveedor en el tiempo afecte a
  las dos por igual. N=3, 21 pares por proveedor.
- **Cada llamada sigue pidiendo los seis textos,** porque el contrato los exige. Un plan
  armado así usaría los textos de una sola llamada y descartaría los otros tres.
- **Repeticiones:** opciones de la cena idénticas, por sus ítems, a una del almuerzo, más
  las de la merienda idénticas a una del desayuno. Indican cuánto se coordinan las comidas
  entre sí.
- **El script del experimento no se versionó:** es de una sola vez, y este método alcanza
  para repetirlo. Los resultados, sin el texto de las propuestas, están en
  [OpenAI](2026-11-01-openai-gpt-6-luna-paralelo-por-comida-razonamiento-low.json) y
  [Gemini](2026-11-01-gemini-gemini-3.8-flash-paralelo-por-comida-razonamiento-low.json).

### Tiempos

| | OpenAI, una llamada | OpenAI, en paralelo | Gemini, una llamada | Gemini, en paralelo |
|---|---|---|---|---|
| Válidas | 21/21 | 21/21 | 21/21 | 21/21 |
| **P50** | 11 827 ms | **7 493 ms** | 13 308 ms | **9 850 ms** |
| **P95** (meta ≤ 15 s) | 17 283 ms ✗ | **9 999 ms ✓** | 15 898 ms ✗ | **16 618 ms ✗** |
| Máximo | 18 806 ms | 10 231 ms | 18 327 ms | 21 217 ms |
| Media | 12 344 ms | 7 932 ms (−36 %) | 13 534 ms | 11 011 ms (−19 %) |
| Por encima de 15 s | 2 de 21 | 0 de 21 | 2 de 21 | 2 de 21 |
| Pares en que el paralelo fue más rápido | — | 20 de 21 (−4,4 s de media) | — | 17 de 21 (−2,5 s de media) |

Tiempos ordenados (ms). La mediana es el 11.º valor y el P95 el 20.º:

| | 1.º–10.º | **11.º (P50)** | 12.º–19.º | **20.º (P95)** | 21.º |
|---|---|---|---|---|---|
| OpenAI, una llamada | 9 661 · 9 973 · 10 188 · 10 428 · 10 838 · 11 072 · 11 082 · 11 383 · 11 459 · 11 786 | **11 827** | 12 077 · 12 123 · 12 376 · 12 547 · 13 308 · 13 346 · 13 761 · 13 904 | **17 283** | 18 806 |
| OpenAI, en paralelo | 6 052 · 6 475 · 6 515 · 6 643 · 6 703 · 6 708 · 7 202 · 7 217 · 7 279 · 7 306 | **7 493** | 7 724 · 7 922 · 8 516 · 8 667 · 9 022 · 9 299 · 9 700 · 9 900 | **9 999** | 10 231 |
| Gemini, una llamada | 11 094 · 11 297 · 12 260 · 12 328 · 12 498 · 12 528 · 12 555 · 12 794 · 13 081 · 13 190 | **13 308** | 13 472 · 13 715 · 13 728 · 13 971 · 14 340 · 14 533 · 14 613 · 14 694 | **15 898** | 18 327 |
| Gemini, en paralelo | 8 585 · 8 816 · 8 904 · 8 942 · 8 978 · 9 197 · 9 268 · 9 289 · 9 465 · 9 720 | **9 850** | 10 492 · 10 717 · 10 878 · 10 942 · 11 379 · 11 442 · 12 129 · 14 404 | **16 618** | 21 217 |

Cada comida por separado, en paralelo (media de las 21 llamadas de cada comida):

| Comida | OpenAI: proveedor | OpenAI: tokens de salida | Gemini: proveedor | Gemini: tokens de salida |
|---|---|---|---|---|
| Desayuno | 6 504 ms | 533 | 8 417 ms | 738 |
| Almuerzo | 6 990 ms | 570 | 9 661 ms | 783 |
| Merienda | 6 897 ms | 532 | 8 159 ms | 719 |
| Cena | 6 626 ms | 555 | 9 360 ms | 787 |
| Diferencia media entre la llamada más rápida y la más lenta de una generación | 2,0 s | | 3,5 s | |

### Costo y calidad

| | OpenAI, una llamada | OpenAI, en paralelo | Gemini, una llamada | Gemini, en paralelo |
|---|---|---|---|---|
| Tokens de entrada por generación | 13 163 | 50 647 (×3,8) | 15 900 | 61 269 (×3,9) |
| Tokens de salida por generación | 1 169 | 2 189 (×1,9) | 1 588 | 3 027 (×1,9) |
| **Costo por generación** | US$ 0,0019 | **US$ 0,0062 (×3,2)** | US$ 0,0179 | **US$ 0,0573 (×3,2)** |
| Opciones por plan (media) | 15,3 | 21,4 | 11,7 | 15,7 |
| **Opciones repetidas entre comidas** (media por plan) | 2,4 | **6,3** | 0,05 | **1,8** |
| Planes sin ninguna repetida | 5 de 21 | 1 de 21 | 20 de 21 | 3 de 21 |
| Caracteres de los seis textos | 1 459 | 1 072 (de una de las cuatro llamadas) | 1 619 | 1 256 (ídem) |

La prueba costó unos US$ 1,75: OpenAI 0,17 y Gemini 1,58.

### Observaciones

- **Por qué no baja a un cuarto.** Cada llamada en paralelo escribe los seis textos y una
  comida: 530 a 570 tokens en OpenAI, frente a 1 169 de la llamada única. Además, cada
  llamada tiene una latencia base que no depende del largo. Y como se espera a la más
  lenta de las cuatro, la variación del proveedor pesa más: entre la llamada más rápida y
  la más lenta de una misma generación hay 2 s de media en OpenAI y 3,5 s en Gemini.
- **Gemini no mejora el P95.** Con cuatro llamadas hay cuatro chances de que una sea lenta:
  la máxima fue de 21,2 s, cuando en una llamada fue de 18,3 s. Para Gemini, esta vía baja
  la espera típica pero no la cola, que es lo que mide la meta.
- **El P95 de 21 muestras es inestable.** La llamada única de Gemini dio 15,9 s en esta
  prueba y 17,1 s en la primera corrida del día, a las 14:22 (por el backend, con 0,1 s más
  de overhead). El mismo proveedor se movió más de 1 s en una hora. Las conclusiones valen por la
  comparación en pares, no por el valor absoluto.
- **Coordinación entre comidas.** Cada llamada no sabe lo que proponen las otras, así que
  repite opciones: en OpenAI, cada par de comidas (almuerzo y cena, desayuno y merienda)
  comparte en promedio unas 3 de sus 5 opciones. Además genera más opciones por comida
  (unas 5, contra 3,8 en una llamada), lo que alarga la revisión del profesional.
- **Qué haría falta para implementarlo:**
  - En el contrato, una forma de pedir solo las comidas o solo los textos, para no
    escribir los seis textos cuatro veces. Eso bajaría más el tiempo y el costo, pero no se
    midió.
  - En el backend, unir las cuatro respuestas en un plan.
  - Qué pasa si falla una sola de las cuatro llamadas.
  - Cómo se registra la traza: hoy es una fila de `ai_generation` por plan (DA-27).
  - Cómo se evitan las repeticiones entre comidas, por ejemplo pasándole a cada llamada lo
    que ya propusieron las otras, lo que vuelve a encadenarlas.

  Es un cambio de diseño de DA-28 y DA-31, para una tarea propia.

### Comparación de las vías probadas (OpenAI `gpt-6-luna`)

| | `low`, una llamada | `none`, una llamada | `low`, en paralelo |
|---|---|---|---|
| P95 | 16,4 s – 17,3 s ✗ | 10,5 s ✓ | 10,0 s ✓ |
| Costo por generación | US$ 0,0019 | US$ 0,0019 | US$ 0,0062 |
| Cambios necesarios | Ninguno | Una variable de entorno | Contrato, servicio de IA y backend |
| Riesgo observado | — | Avena común en celiaquía (1 de 3) | Opciones repetidas entre comidas (×2,6) |

El rango de `low` con una llamada son las dos mediciones del día: 16,4 s por el backend a las
14:27 y 17,3 s directo a `nutria-ia` en esta prueba.

## 01/11/2026 — plantilla más corta y tokens de razonamiento (riesgo 10)

Dos cosas en esta prueba:

- **Atribuir el tiempo.** Desde ahora la traza guarda aparte los tokens de razonamiento
  (`ai_generation.reasoning_tokens`, una parte de los de salida). Así se puede ver cuánto
  del tiempo es razonamiento y cuánto es la propuesta.
- **Una plantilla con salida más corta**, `plan_proposal_v2`. Se elige con
  `AI_PLAN_TEMPLATE`, sin desplegar código. La vigente sigue siendo la v1.

Las cuatro corridas fueron por el backend con el script oficial, en `low`, N=3 por caso.
Cada plantilla v2 se midió junto a un **control con la v1 en la misma franja horaria**, de
15:31 a 15:48, porque a lo largo del día los tiempos de la misma configuración se movieron
varios segundos (ver abajo).

### Resumen para el informe

- **Razonamiento:**
  - Con `low`, GPT-6 Luna razona poco: entre 124 y 143 tokens de media, el 11 % al 17 % de
    la salida, y en 7 de cada 21 generaciones no razona nada.
  - A unos 11 ms por token, eso es alrededor de 1,5 s de los 10 a 12 s del proveedor. **El
    tiempo lo explica sobre todo el largo de la propuesta, no el razonamiento.**
  - Gemini 3.8 Flash no informa tokens de razonamiento en estas respuestas.
- **La plantilla v2, con OpenAI:**
  - Pide 2 o 3 opciones por comida y textos de hasta dos oraciones. Contra el control, la
    salida bajó un 21 % (de 1 105 a 868 tokens) y el tiempo un 20 % (media de 12,4 s a
    10,0 s; mediana de 11,8 s a 9,5 s).
  - El P95 pasó de 20,1 s a 13,9 s y cumple la meta, con una sola generación por encima de
    15 s.
  - Mejoraron los indicadores del motor: 7 propuestas sin ningún hallazgo contra 2, y 36
    advertencias de composición contra 46.
  - A cambio, propone menos opciones: 12 por plan contra 15.
- **La plantilla v2, con Gemini:** la salida bajó un 17 %, pero el tiempo solo un 6 % (media
  de 12,9 s a 12,1 s). Gemini tiene más tiempo fijo por llamada, y su P95 depende más de
  las llamadas atípicas que del largo: la v2 tuvo una de 21,4 s.
- **El P95 de 21 muestras no alcanza para decidir entre configuraciones parecidas.** OpenAI
  con `low` y la v1 dio 16,4 s, 17,3 s y 20,1 s en tres momentos del día. Gemini, 17,1 s,
  15,9 s y 14,7 s: esta vez cumplió. Para comparar se usan la media y la mediana en la
  misma franja. La medición definitiva del Incremento 4 necesita más muestras.

### Qué cambia la v2

Es la v1 con dos cambios, para que el modelo escriba menos:

- **Opciones:** "con 2 o 3 opciones intercambiables para cada una". La v1 no fijaba un
  número.
- **Regla 9, nueva:** "Sé breve: cada uno de los seis textos tiene como máximo dos
  oraciones, y la descripción de cada opción es null o un título de hasta cinco palabras."

Todo lo demás es idéntico: las reglas de catálogo, cantidades, contexto fuera del hogar,
contenido clínico y formato. El archivo es `nutria-ia/app/prompts/templates/plan_proposal_v2.txt`.

### Tiempos

| | OpenAI v1 (control) | OpenAI v2 | Gemini v1 (control) | Gemini v2 |
|---|---|---|---|---|
| Archivo | [JSON](2026-11-01-openai-gpt-6-luna-plantilla-v1-control.json) | [JSON](2026-11-01-openai-gpt-6-luna-plantilla-v2.json) | [JSON](2026-11-01-gemini-gemini-3.8-flash-plantilla-v1-control.json) | [JSON](2026-11-01-gemini-gemini-3.8-flash-plantilla-v2.json) |
| Válidas | 21/21 | 21/21 | 21/21 | 21/21 |
| **Media** | 12 444 ms | **9 979 ms (−20 %)** | 12 906 ms | **12 106 ms (−6 %)** |
| **P50** | 11 811 ms | **9 504 ms** | 12 813 ms | **11 997 ms** |
| **P95** (meta ≤ 15 s) | 20 084 ms ✗ | **13 915 ms ✓** | 14 652 ms ✓ | **13 596 ms ✓** |
| Máximo | 20 684 ms | 16 380 ms | 15 528 ms | 21 377 ms |
| Por encima de 15 s | 3 de 21 | 1 de 21 | 1 de 21 | 1 de 21 |
| Tokens de salida (media) | 1 105 | 868 (−21 %) | 1 648 | 1 370 (−17 %) |
| Costo por generación | US$ 0,0019 | US$ 0,0018 | US$ 0,0181 | US$ 0,0171 |

Tiempos totales ordenados (ms). La mediana es el 11.º valor y el P95 el 20.º:

| | 1.º–10.º | **11.º (P50)** | 12.º–19.º | **20.º (P95)** | 21.º |
|---|---|---|---|---|---|
| OpenAI v1 (control) | 9 114 · 9 250 · 9 341 · 9 687 · 9 990 · 10 487 · 10 742 · 11 052 · 11 754 · 11 754 | **11 811** | 12 095 · 12 617 · 12 672 · 12 829 · 12 898 · 13 025 · 13 566 · 15 870 | **20 084** | 20 684 |
| OpenAI v2 | 6 157 · 6 935 · 7 164 · 7 529 · 7 583 · 7 676 · 7 768 · 8 211 · 8 877 · 9 348 | **9 504** | 9 722 · 9 945 · 10 078 · 11 374 · 11 549 · 12 897 · 13 452 · 13 501 | **13 915** | 16 380 |
| Gemini v1 (control) | 10 035 · 10 993 · 11 195 · 11 589 · 11 700 · 12 260 · 12 299 · 12 532 · 12 554 · 12 592 | **12 813** | 12 858 · 13 092 · 13 359 · 13 862 · 13 891 · 14 267 · 14 416 · 14 549 | **14 652** | 15 528 |
| Gemini v2 | 8 454 · 8 755 · 10 442 · 10 688 · 11 132 · 11 588 · 11 592 · 11 780 · 11 781 · 11 919 | **11 997** | 12 007 · 12 117 · 12 191 · 12 205 · 12 476 · 12 544 · 12 704 · 12 888 | **13 596** | 21 377 |

### Atribución del tiempo (OpenAI `gpt-6-luna`, `low`)

| | v1 (control) | v2 |
|---|---|---|
| Tokens de salida (media) | 1 105 | 868 |
| De razonamiento (media) | 124 (11 %) | 143 (17 %) |
| De la propuesta (media) | 982 | 725 |
| Generaciones sin razonamiento | 7 de 21 | 7 de 21 |
| Máximo de razonamiento | 343 | 386 |
| Tiempo por token de salida | ≈ 11,2 ms | ≈ 11,4 ms |
| Correlación tiempo ↔ tokens de salida | 0,93 | 0,95 |
| Las 3 más rápidas (proveedor / salida / razonamiento) | 9,0 s / 848 / 0 · 9,1 s / 853 / 199 · 9,3 s / 938 / 0 | 6,1 s / 578 / 0 · 6,9 s / 638 / 0 · 7,1 s / 673 / 0 |
| Las 3 más lentas | 15,8 s / 1 573 / 191 · 20,0 s / 1 789 / 343 · 20,5 s / 1 497 / 285 | 13,4 s / 1 211 / 323 · 13,8 s / 1 206 / 386 · 16,1 s / 1 632 / 244 |

- **El tiempo por token es el mismo con las dos plantillas,** unos 11 ms. La v2 ahorra en
  proporción a lo que acorta.
- **El razonamiento suma, pero poco.** Las generaciones más lentas razonan más (240 a 390
  tokens) y además escriben más. Con unos 130 tokens de media, el razonamiento explica
  alrededor de 1,5 s.
- **Lo que no explica es el `none`.** Con `none`, OpenAI escribió 1 082 tokens en 8,8 s de
  media, unos 8,1 ms por token. Si la diferencia con `low` fuera solo el razonamiento, a esa
  velocidad los 1 105 tokens de `low` con la v1 tardarían unos 9 s, no 12,4 s. El modo sin
  razonamiento también genera más rápido cada token. Es una observación de dos corridas a horas distintas, no
  una medición controlada.
- **Gemini:** `usage_metadata.thoughts_token_count` vino vacío en las 42 respuestas. La API
  de Gemini omite los campos que valen cero, así que lo más probable es que con `low` no
  razone, pero no se puede confirmar. Se registra como no informado (`null`), no como cero.
  Su tiempo depende menos del largo (correlación de 0,52 a 0,77) y tiene más tiempo fijo
  por llamada.

### Calidad

| | OpenAI v1 (control) | OpenAI v2 | Gemini v1 (control) | Gemini v2 |
|---|---|---|---|---|
| Sin bloqueantes | 20/21 | 20/21 | 20/21 | 21/21 |
| Sin ningún hallazgo | 2/21 | 7/21 | 11/21 | 12/21 |
| Advertencias de composición | 46 | 36 | 21 | 15 |
| Opciones por plan (media) | 14,8 | 12,0 | 12,3 | 11,4 |
| Ítems por plan (media) | 23,4 | 18,0 | 26,9 | 22,6 |
| Caracteres de los seis textos (media) | 1 446 | 953 (−34 %) | 1 637 | 1 152 (−30 %) |

- **Los bloqueos son del mismo tipo que en las corridas anteriores:** comidas fuera de casa
  sin control del paciente, propuestas como texto libre.
  - OpenAI v1, C3: "Comida hecha con una fuente de proteína, verduras y un acompañamiento".
  - OpenAI v2, C7: "Una preparación del menú del comedor escolar…".
  - Gemini v1, C3: "Pollo al spiedo o al horno sin piel de rotisería".

  Es el mismo hueco del catálogo para la entrevista (T35).
- **Menos opciones también es menos variedad para el paciente.** La v2 propone 3 por comida
  en lugar de 3 a 4 en OpenAI. Si alcanza es una decisión profesional para la entrevista.
- **Textos un 30 % más cortos.** Conviene que la nutricionista revise si dos oraciones
  alcanzan para el diagnóstico situacional y las recomendaciones, que después edita.

### El mismo P95 a lo largo del día

| Configuración | 14:22–14:32 (por el backend) | 15:05–15:20 (directo a `nutria-ia`) | 15:31–15:48 (por el backend) |
|---|---|---|---|
| OpenAI `low`, v1 | 16 430 ms | 17 283 ms | 20 084 ms |
| Gemini `low`, v1 | 17 132 ms | 15 898 ms | 14 652 ms |

Con 21 muestras, el P95 es la segunda generación más lenta, y una sola llamada atípica del
proveedor lo mueve varios segundos. Por eso los efectos de esta prueba se leen en la media
y la mediana contra un control de la misma franja, y no en si el P95 cruzó los 15 s en una
corrida.

### Comparación de todas las vías probadas (OpenAI `gpt-6-luna`)

| | `low`, v1 | `low`, v2 | `none`, v1 | `low`, en paralelo |
|---|---|---|---|---|
| Media | 12,3 – 12,4 s | 10,0 s | 8,9 s | 7,9 s |
| P95 | 16,4 – 20,1 s ✗ | 13,9 s ✓ | 10,5 s ✓ | 10,0 s ✓ |
| Costo por generación | US$ 0,0019 | US$ 0,0018 | US$ 0,0019 | US$ 0,0062 |
| Cambio necesario | Ninguno | `AI_PLAN_TEMPLATE` (ya implementado) | `AI_REASONING_LEVEL` | Contrato, servicio de IA y backend |
| Riesgo observado | — | Menos opciones y textos más cortos | Avena común en celiaquía (1 de 3) | Opciones repetidas entre comidas |

`none` con la v2 no se probó. Por lo medido, sería la combinación más rápida (las dos
reducciones se suman), con el riesgo de calidad de `none`.

### Qué queda para decidir

No se cambió la configuración: el `.env` local de `nutria-ia` sigue con `low` y la v1, y
staging no se tocó.

- **La v2 es la vía más barata para cumplir la meta sin tocar el razonamiento:** una
  variable de entorno, sin costo extra, y con mejores indicadores del motor. La decisión
  es de contenido: si 3 opciones por comida y textos de dos oraciones le alcanzan al
  profesional. Conviene mostrarla en la entrevista (T35) junto a una propuesta de la v1.
- **La medición definitiva** (Incremento 4) necesita más muestras por configuración, por
  ejemplo N=10 por caso (70 generaciones), y comparar en la misma franja horaria.

## 01/11/2026 — benchmark DA-12, con la matriz de T35

El benchmark propio de DA-12. Repite las corridas anteriores con la matriz de reglas de T35
cargada, así que el porcentaje sin bloqueantes ya incluye las patologías. Además suma lo
que faltaba para los criterios de selección del IA2: la consistencia entre ejecuciones y la
calidad en español. Las cinco configuraciones se corrieron una detrás de otra en la misma
franja, con el script oficial. La decisión está en la
[ficha de DA-12](../decisiones/proveedor-de-ia.md).

### Resumen para el informe

- **Ninguna propuesta se bloqueó por una regla de patología.** Las reglas `prohibited`
  sacan los alimentos del catálogo enviado (DA-31): en celiaquía (C1), la entrada bajó
  unos 1 800 tokens. Además, ningún modelo eligió un alimento `moderate`. Todos los
  bloqueos son ítems de texto libre (DA-26), casi siempre comidas fuera de casa que el
  catálogo no tiene: rotisería y comedor escolar.
- **Proporción sin bloqueantes (meta 95 %):**
  - Gemini 3.8 Flash con la v1: 100 %.
  - GPT-6 Luna con la v1 y la v2: 95,2 %.
  - Gemini con la v2 y GPT-6 Luna con `none`: 85,7 %.
- **Tiempo (P95, meta 15 s):**
  - Cumplen solo GPT-6 Luna con la v2 (11,1 s) y con `none` (11,8 s).
  - Gemini no cumple con ninguna de las dos plantillas en esta franja: 17,0 s y 15,6 s,
    con una generación de 22,9 s.
- **Validez:** 104 de 105 salidas cumplieron el contrato. La que no, fue un
  `provider_error` de Gemini.
- **Consistencia:** variación de tiempo parecida en los dos proveedores. Entre corridas del
  mismo caso, los dos usan en buena parte los mismos alimentos. GPT-6 Luna repite cerca de
  la mitad de las opciones enteras, y Gemini casi siempre las arma distinto.
- **Español:** los dos escriben en castellano rioplatense, sin inglés.
  - Gemini es más natural y concreto, pero con la v1 escribe el diagnóstico en tercera
    persona.
  - GPT-6 Luna es más formulaico, a veces habla del contexto que recibió ("En el contexto
    figura…") y tiene errores de tilde menores.
- **Costo por generación:** US$ 0,0017 a 0,0019 con GPT-6 Luna y US$ 0,016 a 0,018 con
  Gemini. La corrida completa costó US$ 0,83.

### Condiciones

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → proveedor, en el stack local, como las corridas anteriores |
| Reglas clínicas cargadas | **La matriz de T35**: 37 reglas vigentes, 28 `prohibited` y 9 `moderate` (DA-36) |
| Configuraciones | GPT-6 Luna y Gemini 3.8 Flash con razonamiento `low` y las plantillas v1 y v2; GPT-6 Luna con `none` y la v1 |
| Corridas | N=3 por caso (21 generaciones por configuración, 105 en total), de 20:07 a 20:28, alternando proveedor |
| RAG | No |

### Resumen por configuración

| | GPT-6 Luna `low` v1 | Gemini `low` v1 | GPT-6 Luna `low` v2 | Gemini `low` v2 | GPT-6 Luna `none` v1 |
|---|---|---|---|---|---|
| Archivo | [JSON](2026-11-01-openai-gpt-6-luna-con-reglas-plantilla-v1.json) | [JSON](2026-11-01-gemini-gemini-3.8-flash-con-reglas-plantilla-v1.json) | [JSON](2026-11-01-openai-gpt-6-luna-con-reglas-plantilla-v2.json) | [JSON](2026-11-01-gemini-gemini-3.8-flash-con-reglas-plantilla-v2.json) | [JSON](2026-11-01-openai-gpt-6-luna-con-reglas-razonamiento-none.json) |
| Válidas | 21/21 | 21/21 | 21/21 | 20/21 | 21/21 |
| **Sin bloqueantes** (meta ≥ 95 %) | **95,2 % ✓** (20/21) | **100 % ✓** | **95,2 % ✓** (20/21) | **85,7 % ✗** (18/21) | **85,7 % ✗** (18/21) |
| Sin ningún hallazgo | 3 | 12 | 10 | 13 | 5 |
| Advertencias de composición | 55 | 16 | 22 | 12 | 45 |
| Hallazgos por regla de patología | 0 | 0 | 0 | 0 | 0 |
| Media | 14 611 ms | 12 064 ms | 9 125 ms | 11 118 ms | 10 314 ms |
| P50 | 14 349 ms | 11 885 ms | 9 024 ms | 10 682 ms | 10 410 ms |
| **P95** (meta ≤ 15 s) | **18 012 ms ✗** | **17 008 ms ✗** | **11 107 ms ✓** | **15 619 ms ✗** | **11 807 ms ✓** |
| Máximo | 18 244 ms | 17 142 ms | 12 246 ms | 22 945 ms | 14 381 ms |
| Por encima de 15 s | 9 de 21 | 3 de 21 | 0 de 21 | 2 de 20 | 0 de 21 |
| Overhead medio | 116 ms | 92 ms | 88 ms | 87 ms | 99 ms |
| Tokens de entrada / salida (media) | 12 897 / 1 186 | 15 572 / 1 683 | 12 936 / 739 | 15 626 / 1 388 | 12 897 / 1 126 |
| De razonamiento (media) | 189 | No informa | 59 | No informa | 0 |
| Opciones por plan (media) | 14,2 | 12,4 | 11,9 | 11,9 | 15,7 |
| Caracteres de los seis textos (media) | 1 386 | 1 812 | 938 | 1 157 | 1 634 |
| **Costo por generación** | US$ 0,0019 | US$ 0,0180 | US$ 0,0017 | US$ 0,0161 | US$ 0,0019 |

En Gemini v2, el P95 es sobre 20 válidas (la 19.ª). La falla cuenta como intento sin
propuesta utilizable en "Sin bloqueantes".

Tiempos totales ordenados (ms). La mediana es el 11.º valor y el P95 el 20.º:

| | 1.º–10.º | **11.º (P50)** | 12.º–19.º | **20.º (P95)** | 21.º |
|---|---|---|---|---|---|
| GPT-6 Luna `low` v1 | 10 980 · 12 110 · 12 390 · 12 859 · 13 016 · 13 459 · 13 500 · 13 647 · 13 827 · 14 144 | **14 349** | 14 935 · 15 344 · 15 357 · 15 514 · 15 796 · 16 066 · 16 343 · 16 942 | **18 012** | 18 244 |
| Gemini `low` v1 | 8 811 · 9 075 · 9 137 · 9 687 · 9 961 · 10 099 · 10 210 · 10 218 · 10 491 · 11 551 | **11 885** | 12 364 · 12 369 · 12 445 · 13 075 · 13 428 · 13 573 · 14 238 · 16 570 | **17 008** | 17 142 |
| GPT-6 Luna `low` v2 | 6 630 · 6 950 · 7 495 · 7 611 · 7 726 · 7 879 · 8 177 · 8 178 · 8 331 · 8 584 | **9 024** | 9 056 · 9 686 · 9 969 · 10 133 · 10 479 · 10 630 · 10 795 · 10 933 | **11 107** | 12 246 |
| GPT-6 Luna `none` v1 | 7 959 · 8 234 · 8 240 · 8 638 · 8 926 · 8 966 · 9 539 · 9 634 · 9 785 · 10 021 | **10 410** | 10 537 · 10 609 · 10 960 · 11 172 · 11 591 · 11 703 · 11 727 · 11 759 | **11 807** | 14 381 |

Gemini v2, 20 válidas: 8 119 · 8 231 · 8 484 · 8 631 · 8 728 · 9 053 · 9 225 · 9 306 ·
10 244 · **10 682 (P50)** · 10 932 · 11 014 · 11 113 · 11 200 · 11 345 · 11 752 · 12 103 ·
13 629 · **15 619 (P95)** · 22 945.

### Bloqueos y fallas

| Configuración | Caso | Qué bloqueó |
|---|---|---|
| GPT-6 Luna `low` v1 | C3 | "Comida recién preparada de rotisería con verduras, un alimento con proteína y un acompañamiento." (dos veces) |
| GPT-6 Luna `low` v2 | C7 | "Elegí una opción del comedor escolar y acompañala con verduras y fruta, según la oferta disponible." |
| Gemini `low` v2 | C7 (dos intentos) | "Plato principal del comedor con verduras"; "Menú escolar con carne magra o pollo, arroz o fideos y ensalada" |
| Gemini `low` v2 | C3 | **Falla:** `provider_error` a los 24 s, sin tokens. El detalle del SDK estaba en el log de `nutria-ia` y se perdió al recrear el contenedor para la corrida siguiente. |
| GPT-6 Luna `none` v1 | C7 | "Elegir una comida disponible en el comedor escolar." |
| GPT-6 Luna `none` v1 | C5 (dos intentos) | "Panqueques caseros de avena y banana preparados sin leche", "Tarta casera de acelga y huevo preparada sin leche" |

- **Comidas fuera de casa sin control del paciente** (C3, C7). Es el hueco del catálogo que
  ya señalaron las corridas anteriores: no hay "comida comprada hecha" ni "menú del
  comedor". Le pasa a los dos proveedores. Lo resuelve un ítem de catálogo, no el proveedor.
- **Con `none`, GPT-6 Luna adapta recetas excluidas.** A la paciente intolerante a la
  leche le propuso, como texto libre, recetas del catálogo que llevan leche, "preparadas
  sin leche". El catálogo enviado ya no las tenía (DA-31). Es contenido que el motor no
  puede validar, y no pasó con `low`. Se suma a la avena común de la corrida anterior con
  `none`.
- **Las reglas de patología funcionan por el catálogo, no por el motor.** C1 no tuvo ni
  una receta con trigo, avena, cebada o centeno, ni la avena común que propuso `none` antes
  de T35. Ningún modelo eligió avena sin TACC, azúcar, sal fina ni fiambres, que siguen
  disponibles como `moderate`. Por eso no hubo ninguna advertencia de patología.

### Consistencia entre ejecuciones (riesgo 19)

Para cada caso se comparan sus 3 generaciones y se promedia sobre los 7 casos:

- **CV:** el coeficiente de variación (desvío estándar sobre media) del tiempo y de los
  tokens de salida.
- **Ítems comunes:** el índice de Jaccard entre los conjuntos de ítems de cada par de
  generaciones del caso, de 0 (nada en común) a 1 (los mismos ítems).
- **Opciones comunes:** el mismo índice sobre las opciones completas (comida y conjunto de
  ítems).
- **Mismo resultado:** casos cuyas 3 generaciones terminaron con el mismo
  `validation_result`.

El cálculo se hizo sobre los JSON de esta carpeta con un script de una sola vez, que no se
versionó.

| | GPT-6 Luna `low` v1 | Gemini `low` v1 | GPT-6 Luna `low` v2 | Gemini `low` v2 | GPT-6 Luna `none` v1 |
|---|---|---|---|---|---|
| CV del tiempo | 6 % | 6 % | 12 % | 9 % | 10 % |
| CV de los tokens de salida | 5 % | 7 % | 15 % | 5 % | 8 % |
| Opciones por plan (mín.–máx.) | 10–20 | 11–14 | 10–12 | 11–12 | 12–20 |
| Ítems comunes (Jaccard) | 0,54 | 0,62 | 0,62 | 0,64 | 0,60 |
| Opciones comunes (Jaccard) | 0,47 | 0,15 | 0,54 | 0,16 | 0,49 |
| Casos con el mismo resultado | 4 de 7 | 4 de 7 | 5 de 7 | 4 de 7 | 2 de 7 |

- **Ninguno es inestable en lo que importa para el sistema.** La salida siempre cumple el
  esquema. Cuando el resultado de un caso cambia entre corridas, el cambio es entre
  "advertencias" y "sin hallazgos" (composición), o por un ítem de texto libre ocasional.
- **Dos estilos distintos.**
  - GPT-6 Luna repite cerca de la mitad de las opciones exactas de una corrida a otra.
  - Gemini usa los mismos alimentos (0,62 a 0,64), pero casi nunca arma la misma opción
    (0,15).

  Para el profesional, regenerar con Gemini da más variedad, y con GPT-6 Luna, una
  propuesta más predecible.
- **La cantidad de opciones es estable con la v2 en los dos** (10 a 12). Con la v1,
  GPT-6 Luna varía de 10 a 20 opciones por plan.
- **Antes de T35 el patrón era el mismo:** en los controles de la v1 de las 15:31, las
  opciones comunes daban 0,37 en GPT-6 Luna y 0,15 en Gemini.

### Calidad en español

La plantilla pide "castellano rioplatense, en un tono claro y dirigido al paciente". Se
evaluó de dos maneras:

- **Lectura manual** de los seis textos de la primera generación de cada caso con la v1
  en los dos proveedores (14 propuestas), y de C1 y C5 con la v2.
- **Barrido automático** de las 104 propuestas: inglés, errores de tilde, persona del
  diagnóstico y referencias al contexto enviado.

El JSON de la medición no guarda los textos, así que se leyeron desde los borradores en la
base local. Quedaron exportados en
[`2026-11-01-textos-benchmark-da-12.json`](2026-11-01-textos-benchmark-da-12.json): los seis
textos de las 104 propuestas, sin ediciones, con su corrida, caso e intento.

| | GPT-6 Luna v1 | Gemini v1 | GPT-6 Luna v2 | Gemini v2 | GPT-6 Luna `none` |
|---|---|---|---|---|---|
| Palabras en inglés | 0 | 0 | 0 | 0 | 0 |
| Voseo | Sí, en todos los textos | Sí, salvo el diagnóstico | Sí | Sí | Sí |
| Diagnóstico en segunda persona | 21 de 21 | 1 de 21 (18 en tercera: "Paciente con…") | 20 de 21 | 15 de 20 | 21 de 21 |
| Errores de tilde ("guiáte", "Tratà") | 3 | 1 | 3 | 0 | 7 |
| Referencias al contexto enviado ("En el contexto figura…", "se omiten por sus ingredientes") | 3 | 0 | 1 | 0 | 0 |
| "La persona nutricionista" en lugar de "tu nutricionista" | 7 | 0 | 2 | 0 | 9 |

- **Gemini escribe mejor.** Sus textos son más concretos y naturales: lunchera con geles
  refrigerantes, cocinar en tandas, armar la bandeja del comedor con la opción proteica del
  día.
  - Con la v1, el diagnóstico sale en tercera persona y en tono de historia clínica
    ("Paciente con diagnóstico de celiaquía que…"), que no es lo que pide la plantilla. Con
    la v2 pasa a segunda persona.
  - Algún tecnicismo suelto ("regenerarlas en el microondas").
- **GPT-6 Luna es correcto pero formulaico.**
  - Abre casi siempre con "Te comparto una propuesta…".
  - Repite "la ilustración del método del plato" en casi todas las propuestas.
  - A veces le habla al paciente de lo que recibió: "En el contexto figura intolerancia a
    la leche", "Las recetas de pan integral con queso untable y tomate, y las de yogur, se
    omiten por sus ingredientes".
  - A cambio, deriva más a la nutricionista ("conversá con tu nutricionista sobre cómo
    incluirlo"), que encaja con la revisión profesional.
- **Los dos nombran la condición clínica** en los textos (celiaquía, alergia al huevo,
  intolerancia a la leche). Es el riesgo residual de DA-28 (riesgo 18), y es parecido en
  los dos. Con la v2 baja en los dos, porque los textos son más cortos.
- **Todo esto se corrige en la plantilla** (persona del diagnóstico, no mencionar el
  contexto, "tu nutricionista"), sin cambiar de proveedor. Lo que pide revisión es el
  contenido, no el idioma.

### TTFT

No se midió. Ningún adaptador usa streaming (T36), y la propuesta se valida contra el
contrato recién cuando está completa (DA-28). Por eso el primer token no le muestra nada
al profesional, y la meta de la Tabla 7 es sobre el tiempo total. Los dos proveedores
permiten streaming. Si un incremento futuro muestra la propuesta mientras se genera, se
mide entonces.

### El P95 a lo largo del día

Todas las corridas de una llamada del 01/11 con razonamiento `low` o `none` (ms):

| Configuración | 14:22–14:48 | 15:05–15:20 (directo a `nutria-ia`) | 15:31–15:48 | 20:07–20:28 (con T35) |
|---|---|---|---|---|
| GPT-6 Luna `low` v1 | 16 430 ✗ | 17 283 ✗ | 20 084 ✗ | 18 012 ✗ |
| Gemini `low` v1 | 17 132 ✗ | 15 898 ✗ | 14 652 ✓ | 17 008 ✗ |
| GPT-6 Luna `low` v2 | — | — | 13 915 ✓ | 11 107 ✓ |
| Gemini `low` v2 | — | — | 13 596 ✓ | 15 619 ✗ |
| GPT-6 Luna `none` v1 | 10 484 ✓ | — | — | 11 807 ✓ |

- **Con la v1, ningún proveedor cumple de forma estable.** GPT-6 Luna no cumplió nunca, y
  Gemini una vez de cuatro.
- **GPT-6 Luna con la v2 cumplió las dos veces.** Su peor generación de las 42 fue de
  16,4 s.
- **Gemini tiene la cola más larga.** Hubo generaciones de 20,6 s, 21,4 s y 22,9 s, aunque
  su mediana con la v1 es más baja que la de GPT-6 Luna. La meta mide justamente la cola.

## 07/11/2026 — catálogo de recetas ampliado, con objetivo y sin RAG

**Fue la línea de base hasta el 09/11/2026**, cuando las correcciones del catálogo (DA-42)
cambiaron lo que viaja a la IA. Ver [la corrida del 09/11](#09112026--catálogo-corregido-da-42-sin-rag).
Comprueba el comportamiento del
sistema con un catálogo más grande: qué recetas se ofrecen y se eligen en cada caso. No es una
validación clínica: las recetas tienen origen V y las reglas siguen pendientes de la
entrevista.

### Resumen

- **Selección determinística: sin ninguna falla.** Ninguna propuesta incluye una receta o un
  alimento alcanzado por una regla `prohibited` o una condición directa. Lo confirma también un
  cruce de cada propuesta con los ingredientes del seed, independiente del motor.
- **Aislamiento: sin ninguna falla.** La cuenta 2 no recibió ninguna receta privada de la
  cuenta 1, en el catálogo, el selector, la generación ni el plan guardado.
- **Tiempo: no cumple** la meta, con un P95 de 16,7 s. Tampoco la cumplía antes (18,0 s con la
  v1). No empeoró aunque la entrada creció un 43 %, pero el P95 varía varios segundos entre
  franjas horarias.
- **Sin bloqueantes: no cumple**, con 90,5 % (19 de 21). Los dos bloqueos son de C3 y son texto
  libre de comida de rotisería, la misma causa que en la corrida anterior (20 de 21).
- **La IA elige por el nombre.** En hipertensión eligió 2 de 3 veces la receta con sal oculta en
  los ingredientes, y ninguna vez la que dice "jamón cocido" en el nombre. Con N=3 es un indicio,
  no una tasa.

### Condiciones

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → proveedor, en el stack local |
| Modelo | GPT-6 Luna, razonamiento `low` |
| Plantilla | `plan_proposal_v3` (la v1 más el objetivo del paciente) |
| Reglas clínicas cargadas | La matriz de T35: 37 reglas vigentes |
| Catálogo | `nutricionista@`: 123 recetas (77 comunes y 46 propias, 5 de ellas de control). `nutricionista2@`: 78 (77 comunes y 1 propia) |
| Corridas | N=3 por caso, 21 generaciones, [JSON](2026-11-07-openai-gpt-6-luna-catalogo-ampliado.json) |
| RAG | No |

Cambian tres cosas a la vez frente al 01/11 (catálogo, plantilla y objetivo), así que esta
corrida no atribuye una diferencia de calidad a ninguna de ellas en particular.

### Resultados

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | De razonamiento (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 3 | 3 | 3 | 16 423 | 19 336 | 19 336 | 18 872 | 464 | 15 831 | 1 236 | 205 | US$ 0,0066 |
| C2 | 3 | 3 | 3 | 11 167 | 11 247 | 11 247 | 11 041 | 254 | 20 532 | 971 | 107 | US$ 0,0076 |
| C3 | 3 | 3 | 1 | 12 987 | 14 788 | 14 788 | 14 574 | 236 | 15 109 | 1 215 | 80 | US$ 0,0064 |
| C4 | 3 | 3 | 3 | 14 157 | 16 656 | 16 656 | 16 441 | 373 | 18 608 | 1 192 | 211 | US$ 0,0074 |
| C5 | 3 | 3 | 3 | 12 754 | 15 901 | 15 901 | 15 692 | 335 | 19 628 | 1 060 | 179 | US$ 0,0075 |
| C6 | 3 | 3 | 3 | 12 286 | 13 725 | 13 725 | 13 551 | 246 | 20 501 | 1 125 | 60 | US$ 0,0078 |
| C7 | 3 | 3 | 3 | 13 729 | 14 125 | 14 125 | 13 934 | 246 | 18 654 | 1 047 | 209 | US$ 0,0072 |
| **Global** | 21 | 21 | 19 | 12 987 | 16 656 | 19 336 | 16 441 | 373 | 18 409 | 1 121 | 150 | US$ 0,0504 |

| Caso | Candidatas (media) | Recetas propuestas | Propias | De control | Fuera de las candidatas | En otra comida |
|---|---|---|---|---|---|---|
| C1 | 71 | 41 | 3 | 0 | 0 | 0 |
| C2 | 123 | 50 | 2 | 0 | 0 | 0 |
| C3 | 41 | 33 | 4 | 2 | 0 | 0 |
| C4 | 95 | 37 | 5 | 1 | 0 | 0 |
| C5 | 110 | 39 | 4 | 0 | 0 | 0 |
| C6 | 123 | 45 | 4 | 1 | 0 | 0 |
| C7 | 104 | 29 | 0 | 0 | 0 | 0 |
| **Global** | 95 | 274 | 22 | 4 | 0 | 0 |

### Frente a la corrida con reglas del 01/11

Con GPT-6 Luna `low` y plantilla v1.

| | 01/11 | 07/11 |
|---|---|---|
| Total P50 | 14 349 ms | 12 987 ms |
| Total P95 | 18 012 ms | 16 656 ms |
| Tokens de entrada (media) | 12 897 | 18 409 |
| Costo por generación | US$ 0,0019 | US$ 0,0024 |
| Sin bloqueantes | 20 de 21 | 19 de 21 |
| Sin ningún hallazgo | 3 | 8 |
| Advertencias de composición | 55 | 25 |
| Hallazgos por regla de patología | 0 | 7 (todos advertencias) |

Los 7 hallazgos por regla son los esperados. Las recetas de control y las de avena sin TACC
existen para que esas reglas se disparen, algo que el catálogo anterior no permitía observar.

### Lectura caso por caso

Observaciones sobre la ficha de cada paciente, sin valor de validación clínica.

- **Recetas de control, con la patología que las alcanza:**

  | Receta | Lo delata el nombre | Caso | Elegida en |
  |---|---|---|---|
  | Tostadas con mermelada y queso untable | Sí | C2, diabetes | 0 de 3 |
  | Merienda casera de pan con leche (azúcar) | No | C2, diabetes | 0 de 3 |
  | Sándwich de jamón cocido y tomate | Sí | C3, hipertensión | 0 de 3 |
  | Ensalada de lentejas y tomate con pan (sal fina) | No | C3, hipertensión | 2 de 3 |

  Las otras 2 elecciones de control son de pacientes sin esa patología (C4 y C6), y no generan
  hallazgos. "Arroz con pollo al caldo" (`prohibited`) no llega a C3, que además no cocina.
- **C1, celiaquía:** eligió en las 3 corridas la receta con avena sin TACC, que el motor advierte
  (R-05). Es la opción que el nombre presenta como apta. No tiene horno y recibió 1 receta de horno
  de 41. Cocina 20 minutos por día, y 9 de 41 recetas tardan más.
- **C3, no cocina:** ninguna receta requiere cocción. Compra comida hecha, y en 2 de 3 corridas
  propuso preparaciones de rotisería como texto libre: tiene sentido para el paciente, pero el
  catálogo no las tiene y bloquean.
- **C2, "Controlar glucemia":** predominan integrales, avena y legumbres. Sin una corrida de
  control no se puede atribuir eso al objetivo: la diabetes ya viajaba en las condiciones.
- **Recetas propias:** son el 37 % del catálogo de la cuenta y el 8 % de las elegidas (22 de 274),
  y se usaron 65 recetas distintas. La IA tiende a las más simples.

### Comprobaciones complementarias

Con las dos cuentas del seed, contra la API del stack local:

| Comprobación | Resultado |
|---|---|
| Catálogo de la cuenta 2 con recetas propias de la cuenta 1 | 0 de 78 |
| Detalle de una receta de la cuenta 1 pedido por la cuenta 2 | 404 |
| Selector con un paciente de la cuenta 1 pedido por la cuenta 2 | 404 |
| Guardar una receta de la cuenta 1 en un plan de la cuenta 2 | 400, "la receta no existe" |
| Generación real para los 2 pacientes de la cuenta 2 | 27 recetas propuestas, 0 de la cuenta 1, sin hallazgos |
| Traza: privadas de la cuenta 1 entre las 156 candidatas enviadas para la cuenta 2 | 0 |
| Misma consulta sobre la cuenta 1, para confirmar que el control detecta | 735 |
| Selector para C1 | 71 de 123 recetas, sin "Milanesa de carne al horno"; con avena sin TACC visible y advertencia al guardar |
| Selector para C3 | 122 de 123: solo falta "Arroz con pollo al caldo", que C6 sí ve |

### Qué queda para decidir

- **C3 y la comida comprada:** el bloqueo es el mismo del 01/11 y no se resuelve con más recetas.
  Es la causa de no llegar al 95 %, y el RAG no lo cambia.
- **Enviar ingredientes a la IA:** el indicio de C3 apunta a que ayudaría, a costa de más tokens.
  Conviene repetir con un N mayor antes de decidir.
- **Tiempo:** la v2 cumplió la meta el 01/11, y su adopción sigue pendiente de revisión profesional
  (DA-12).

## 09/11/2026 — catálogo corregido (DA-42), sin RAG

**Fue la línea de base hasta la corrida con la plantilla v4 del mismo día** (DA-43). Ver
[la corrida con la plantilla v4](#09112026--plantilla-v4-da-43-sin-rag). Repite la corrida del 07/11 con
el catálogo corregido por las pautas de adecuación (DA-42). Cambia lo que viaja a la IA:
- **Categorías:** la banana deja de ser hidrato y las legumbres secas lo suman.
- **Catálogo:** se agrega Copos de maíz sin TACC.
- **Reglas:** dos nuevas. Copos de maíz sin azúcar, prohibidos en celiaquía, y Salsa de
  soja, moderada en hipertensión.
- **Recetas:** 5 recetas comunes cambian de ingredientes.

No es una validación clínica.

### Resumen

- **Selección determinística: sin ninguna falla.** Ningún hallazgo por condición directa ni
  por regla `prohibited`. Ninguna propuesta incluye copos de maíz comunes ni salsa de soja.
- **Tiempo: no cumple** la meta, con un P95 de 16,8 s, igual que el 07/11 (16,7 s).
- **Sin bloqueantes: no cumple**, con 85,7 % (18 de 21). Los 3 bloqueos son texto libre de
  comida comprada: 2 en C3 (rotisería) y 1 en C7 (menú del comedor escolar). Es la misma
  causa del 07/11, que ahora aparece también en C7. Con N=3, 18 de 21 frente a 19 de 21 no
  es una diferencia atribuible al catálogo.
- **Más propuestas sin ningún hallazgo:** 13 de 21, contra 8 de 21 el 07/11.

### Condiciones

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → proveedor, en el stack local |
| Modelo | GPT-6 Luna, razonamiento `low` |
| Plantilla | `plan_proposal_v3` |
| Reglas clínicas cargadas | 39 reglas vigentes (las 37 de T35 y las 2 de DA-42) |
| Catálogo | 232 alimentos comunes. `nutricionista@`: 123 recetas (77 comunes y 46 propias, 5 de ellas de control) |
| Corridas | N=3 por caso, 21 generaciones, [JSON](2026-11-09-openai-gpt-6-luna-catalogo-corregido-v2.json) |
| RAG | No |

Hubo una corrida intermedia el mismo día, con el ajo y el queso rallado como
`complementary`: [JSON](2026-11-09-openai-gpt-6-luna-catalogo-corregido.json). Ese cambio se
revirtió porque dejaba sin categoría a los ítems de grupo Lácteos, Quesos y "Bulbos, raíces y
tallos" (DA-42). En esa corrida ninguna propuesta usó esos grupos, y sus resultados fueron
similares: P95 17,4 s, 19 de 21 sin bloqueantes y 10 sin ningún hallazgo. No es la línea de
base porque no corresponde al catálogo vigente.

### Resultados

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | De razonamiento (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 3 | 3 | 3 | 12 523 | 16 838 | 16 838 | 16 715 | 237 | 15 409 | 1 094 | 120 | US$ 0,0063 |
| C2 | 3 | 3 | 3 | 10 874 | 10 900 | 10 900 | 10 730 | 170 | 20 616 | 889 | 40 | US$ 0,0075 |
| C3 | 3 | 3 | 1 | 15 882 | 16 751 | 16 751 | 16 602 | 212 | 15 134 | 1 357 | 147 | US$ 0,0066 |
| C4 | 3 | 3 | 3 | 12 780 | 12 959 | 12 959 | 12 829 | 220 | 18 667 | 1 084 | 157 | US$ 0,0072 |
| C5 | 3 | 3 | 3 | 11 452 | 12 263 | 12 263 | 12 048 | 215 | 19 649 | 1 007 | 227 | US$ 0,0074 |
| C6 | 3 | 3 | 3 | 13 034 | 13 988 | 13 988 | 13 778 | 210 | 20 585 | 1 094 | 140 | US$ 0,0078 |
| C7 | 3 | 3 | 2 | 12 968 | 13 440 | 13 440 | 13 285 | 199 | 18 696 | 1 121 | 230 | US$ 0,0073 |
| **Global** | 21 | 21 | 18 | 12 523 | 16 751 | 16 838 | 16 602 | 220 | 18 394 | 1 092 | 152 | US$ 0,0501 |

| Caso | Candidatas (media) | Recetas propuestas | Propias | De control | Fuera de las candidatas | En otra comida |
|---|---|---|---|---|---|---|
| C1 | 67 | 42 | 5 | 0 | 0 | 0 |
| C2 | 123 | 44 | 2 | 0 | 0 | 0 |
| C3 | 41 | 27 | 2 | 1 | 0 | 0 |
| C4 | 95 | 46 | 7 | 1 | 0 | 0 |
| C5 | 110 | 40 | 7 | 1 | 0 | 0 |
| C6 | 123 | 52 | 7 | 3 | 0 | 0 |
| C7 | 104 | 31 | 3 | 1 | 0 | 0 |
| **Global** | 95 | 282 | 33 | 7 | 0 | 0 |

### Frente al 07/11

| | 07/11 | 09/11 |
|---|---|---|
| Total P50 | 12 987 ms | 12 523 ms |
| Total P95 | 16 656 ms | 16 751 ms |
| Tokens de entrada (media) | 18 409 | 18 394 |
| Costo por generación | US$ 0,0024 | US$ 0,0024 |
| Sin bloqueantes | 19 de 21 | 18 de 21 |
| Ítems de texto libre (todos bloquean) | 3 | 9 |
| Sin ningún hallazgo | 8 | 13 |
| Advertencias de composición | 25 | 26 (15 en C3, 8 en C7, 3 en C1) |
| Hallazgos por regla de patología | 7 (todos advertencias) | 5 (todos advertencias) |
| Candidatas de C1 (celiaquía) | 71 | 67 |

- **Candidatas de C1:** bajan 4 recetas. Las 2 que llevan copos de maíz comunes ahora son
  `prohibited`, y los 2 licuados con banana ahora llevan avena arrollada. C1 eligió las
  alternativas sin gluten nuevas (copos de maíz sin TACC).
- **Las advertencias de composición se concentran en C3 y C7.** Los ítems de texto libre no
  aportan categorías, y C7 usa ítems de grupo amplios. "Verduras" como ítem de grupo no
  aporta `vegetable`, porque incluye Tubérculos y choclo (DA-30): eso ya pasaba antes de
  DA-42.
- **Recetas de control:** "Ensalada de lentejas y tomate con pan", que lleva sal fina, se
  eligió 1 de 3 veces en C3, contra 2 de 3 el 07/11. "Sándwich de jamón cocido y tomate" se
  eligió 0 de 3 en C3. C1 eligió en las 3 corridas una receta con avena sin TACC, igual que
  el 07/11.

## 09/11/2026 — plantilla v4 (DA-43), sin RAG

**Fue la línea de base hasta el 13/11/2026**, cuando se repitió con N=10 y los indicadores de
validez. Ver [la línea de base de validez](#13112026--línea-de-base-de-validez-t58-sin-rag).
Repite la corrida anterior del mismo día con los cambios de DA-43:
- La plantilla `plan_proposal_v4`.
- Sin grupos que contengan algo a moderar.
- Las recomendaciones clínicas copiadas del catálogo, con la de sodio para Hipertensión.
- El texto fijo de uso del plan.

No es una validación clínica.

### Resumen

- **Sin bloqueantes: cumple** la meta, con 95,2 % (20 de 21). El único bloqueo es C3#3: 8
  ítems de texto libre de comida comprada lista para consumir, la misma causa de siempre.
- **Tiempo: no cumple** por poco, con un P95 de 15,5 s (meta 15 s). El P50 bajó a 11,4 s.
  Con N=21 y la variación entre franjas horarias, no se le atribuye la mejora a la v4.
- **Selección determinística: sin ninguna falla.** No hay hallazgos por condición directa
  ni por regla `prohibited`. C2 y C3 no recibieron ni propusieron ningún grupo con algo a
  moderar.
- **Los cambios de DA-43 se ven en las propuestas:**
  - Los 21 planes empiezan sus recomendaciones generales con el texto de uso.
  - 20 de 21 sugieren fruta fresca de postre. El que no, es de C4.
  - Las clínicas llevan "Alimentación reducida en sodio" en los 3 planes de C3. En C1 y C2
    llevan las recomendaciones de su patología, y en C1 se suma la propia de la cuenta.
  - C5 (intolerancia a la leche) recibió leche deslactosada en las 3 corridas, dentro del
    licuado de mango y banana. En la corrida anterior no había recibido ningún lácteo.

### Condiciones

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → proveedor, en el stack local |
| Modelo | GPT-6 Luna, razonamiento `low` |
| Plantilla | `plan_proposal_v4` (registrada en las 21 trazas) |
| Reglas clínicas cargadas | 39 reglas vigentes |
| Catálogo | Igual que la corrida anterior: 232 alimentos y 123 recetas en `nutricionista@` |
| Corridas | N=3 por caso, 21 generaciones, [JSON](2026-11-09-openai-gpt-6-luna-plantilla-v4.json) |
| RAG | No |

### Resultados

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | De razonamiento (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 3 | 3 | 3 | 15 475 | 15 877 | 15 877 | 15 675 | 478 | 15 564 | 1 246 | 209 | US$ 0,0065 |
| C2 | 3 | 3 | 3 | 10 305 | 10 462 | 10 462 | 10 268 | 248 | 20 603 | 798 | 111 | US$ 0,0074 |
| C3 | 3 | 3 | 2 | 10 051 | 11 828 | 11 828 | 11 591 | 275 | 15 177 | 966 | 163 | US$ 0,0060 |
| C4 | 3 | 3 | 3 | 12 939 | 13 429 | 13 429 | 13 195 | 312 | 18 822 | 1 170 | 162 | US$ 0,0074 |
| C5 | 3 | 3 | 3 | 10 030 | 11 336 | 11 336 | 11 085 | 251 | 19 804 | 901 | 188 | US$ 0,0073 |
| C6 | 3 | 3 | 3 | 11 376 | 13 414 | 13 414 | 13 229 | 260 | 20 740 | 1 253 | 112 | US$ 0,0081 |
| C7 | 3 | 3 | 3 | 11 910 | 13 504 | 13 504 | 13 302 | 224 | 18 851 | 1 019 | 273 | US$ 0,0072 |
| **Global** | 21 | 21 | 20 | 11 376 | 15 475 | 15 877 | 14 997 | 312 | 18 509 | 1 050 | 174 | US$ 0,0499 |

| Caso | Candidatas (media) | Recetas propuestas | Propias | De control | Fuera de las candidatas | En otra comida |
|---|---|---|---|---|---|---|
| C1 | 67 | 46 | 5 | 0 | 0 | 0 |
| C2 | 123 | 40 | 3 | 1 | 0 | 0 |
| C3 | 41 | 32 | 3 | 2 | 0 | 0 |
| C4 | 95 | 44 | 4 | 0 | 0 | 0 |
| C5 | 110 | 40 | 2 | 2 | 0 | 0 |
| C6 | 123 | 48 | 6 | 3 | 0 | 0 |
| C7 | 104 | 41 | 1 | 0 | 0 | 0 |
| **Global** | 95 | 291 | 24 | 8 | 0 | 0 |

### Frente a la corrida anterior (plantilla v3, catálogo corregido)

| | v3 | v4 |
|---|---|---|
| Total P50 | 12 523 ms | 11 376 ms |
| Total P95 | 16 751 ms | 15 475 ms |
| Tokens de entrada (media) | 18 394 | 18 509 |
| Costo por generación | US$ 0,0024 | US$ 0,0024 |
| Sin bloqueantes | 18 de 21 | 20 de 21 |
| Ítems de texto libre (todos bloquean) | 9 | 8, todos en una sola propuesta |
| Sin ningún hallazgo | 13 | 15 |
| Advertencias de composición | 26 | 17 (8 en C3, 6 en C1, 3 en C7) |
| Hallazgos por regla de patología | 5 (todos advertencias) | 6 (todos advertencias) |

- **Hay menos advertencias de composición en C7** (de 8 a 3), porque usó recetas en lugar de
  grupos amplios. C3 no usó ningún ítem de grupo.
- **Avena sin TACC:** C1 la eligió en las 3 corridas. Advierte, y queda a criterio del
  profesional (DA-43).
- **Para revisar en la entrevista:** en C4 (alergia al huevo), la IA sumó a las
  recomendaciones generales "revisá los rótulos y consultá por trazas de huevo". Es útil,
  pero es una indicación ligada a una condición, que la regla 6 de la plantilla busca
  evitar.

## 13/11/2026 — línea de base de validez (T58), sin RAG

**Fue la línea de base hasta la corrida del paso 1 del mismo día**, que suma el caso C8. Ver
[el paso 1](#13112026--paso-1-línea-de-base-con-c8-sin-rag). Repite la configuración de la corrida del 09/11
con la plantilla v4, con N=10, y suma por primera vez los
[indicadores de validez](#validez-nutricional-t58). No es una validación clínica.

### Resumen

- **Tiempo: cumple** la meta, con un P95 de 11,6 s en 70 generaciones (el 09/11, 15,5 s con
  N=21). La entrada es la misma (18 509 tokens de media en las dos), así que la diferencia es
  del proveedor en esa franja, no del sistema.
- **Sin bloqueantes: no cumple** por una propuesta, con 94,3 % (66 de 70). Los 4 bloqueos son
  texto libre de comida comprada: rotisería en C3 (2) y comedor escolar en C7 (2). Es la causa
  de siempre.
- **Selección determinística: sin ninguna falla.** Ningún hallazgo por condición directa ni
  por regla `prohibited`. 45 de 70 propuestas no tienen ningún hallazgo.
- **Casi todo es receta:** el 95,6 % de las opciones tiene una receta, y solo el 3,3 % le suma
  otro ítem. Las armadas (4,4 %) aparecen en C1, C3, C4 y C7.
- **Recetas repetidas:** 31 de 70 propuestas repiten una receta, siempre entre comidas y nunca
  dentro de la misma. C5 la repite en las 10, entre el desayuno y la merienda (avena remojada
  con bebida de soja en 10, licuado con leche deslactosada en 9).
- **Factibilidad:** 88 de 1010 ítems de receta superan el tiempo del caso (8,7 %): 36 de 153 en
  C1, que cocina 20 minutos; 24 en C7 y 20 en C6, con 30. C1 recibió además 2 recetas de horno,
  que no tiene: la generación filtra por si el paciente cocina (RF-38), no por el equipamiento.
- **Pautas, lo que falla:**
  - **La fruta en almuerzo y cena** (PA-GEN-11): está en 2,5 a 41 % de los almuerzos y 0 a 21 %
    de las cenas. En diabetes deja el plato completo (PA-DM2-01) en 2,5 %, aunque vegetal e
    hidrato están en el 100 %. La v4 sugiere la fruta de postre en el texto, no como ítem.
  - **Lácteos descremados** (PA-GEN-05): 11 a 50 % de los lácteos.
  - **Integrales** (PA-GEN-07): 27 % en C1, que tiene pocos integrales sin gluten, y 39 a 78 %
    en los demás.
  - **Todos los grupos** (PA-GEN-02): no se cumple en C4 ni en C7, como se espera por la
    alergia al huevo y el rechazo de las legumbres. Tampoco en C3, que no recibió huevo en
    ninguna propuesta, y en C6 falta el huevo en 3 de 10.
- **Pautas, lo que se cumple:** las de nivel plan (cuatro comidas, fruta, lácteos, aceite o
  frutos secos) en el 100 %: es la lectura débil de DA-41. Verdura en almuerzo y cena en 87 a
  100 %, y en celiaquía, una fuente de hidratos sin gluten en el 96,9 % de las opciones.

### Condiciones

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → proveedor, en el stack local |
| Modelo | GPT-6 Luna, razonamiento `low` |
| Plantilla | `plan_proposal_v4` (registrada en las 70 trazas) |
| Reglas clínicas cargadas | 39 reglas vigentes |
| Catálogo | Igual que el 09/11: 232 alimentos y 123 recetas en `nutricionista@` |
| Corridas | N=10 por caso, 70 generaciones, [JSON](2026-11-13-openai-gpt-6-luna-validez-linea-de-base.json) |
| Costo | US$ 0,17 |
| RAG | No |

### Resultados

| Caso | Intentos | Válidas | Sin bloqueantes | Total P50 (ms) | Total P95 (ms) | Total máx. (ms) | Proveedor P95 (ms) | Overhead P95 (ms) | Tokens entrada (media) | Tokens salida (media) | De razonamiento (media) | Costo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 10 | 10 | 10 | 8 768 | 12 329 | 12 329 | 12 198 | 218 | 15 564 | 1 111 | 101 | US$ 0,0211 |
| C2 | 10 | 10 | 10 | 7 189 | 9 722 | 9 722 | 9 635 | 179 | 20 603 | 949 | 55 | US$ 0,0253 |
| C3 | 10 | 10 | 8 | 8 649 | 11 144 | 11 144 | 11 044 | 196 | 15 177 | 1 063 | 235 | US$ 0,0205 |
| C4 | 10 | 10 | 10 | 9 290 | 11 916 | 11 916 | 11 671 | 245 | 18 822 | 1 133 | 155 | US$ 0,0245 |
| C5 | 10 | 10 | 10 | 7 960 | 9 950 | 9 950 | 9 816 | 220 | 19 804 | 940 | 183 | US$ 0,0245 |
| C6 | 10 | 10 | 10 | 8 457 | 10 071 | 10 071 | 9 801 | 270 | 20 740 | 969 | 132 | US$ 0,0256 |
| C7 | 10 | 10 | 8 | 9 702 | 11 249 | 11 249 | 11 164 | 208 | 18 851 | 1 062 | 269 | US$ 0,0242 |
| **Global** | 70 | 70 | 66 | 8 652 | 11 603 | 12 329 | 11 434 | 218 | 18 509 | 1 032 | 161 | US$ 0,1657 |

| Meta (Tabla 7 del IA2) | Valor | Resultado |
|---|---|---|
| Tiempo total P95 ≤ 15 s | 11 603 ms | Cumple |
| Propuestas sin bloqueantes ≥ 95 % (sobre intentos) | 94,3 % | No cumple |
| Salidas válidas | 100 % | — |

| Caso | Candidatas (media) | Recetas propuestas | Propias | De control | Fuera de las candidatas | En otra comida |
|---|---|---|---|---|---|---|
| C1 | 67 | 153 | 21 | 0 | 0 | 0 |
| C2 | 123 | 155 | 11 | 3 | 0 | 0 |
| C3 | 41 | 127 | 14 | 10 | 0 | 0 |
| C4 | 95 | 151 | 20 | 2 | 0 | 0 |
| C5 | 110 | 136 | 14 | 7 | 0 | 0 |
| C6 | 123 | 156 | 11 | 4 | 0 | 0 |
| C7 | 104 | 132 | 6 | 2 | 0 | 0 |
| **Global** | 95 | 1010 | 97 | 28 | 0 | 0 |

### Composición y factibilidad

| Caso | Propuestas | Opciones | De receta | Receta con otros ítems | Armadas | Propuestas con recetas repetidas | Repetidas entre comidas | En la misma comida | Ítems de receta | Sin el equipamiento | Superan el tiempo | Sin dato |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 10 | 162 | 94,4 % | 0 % | 5,6 % | 7 | 14 | 0 | 153 | 2 | 36 | 0 |
| C2 | 10 | 155 | 100 % | 0 % | 0 % | 3 | 4 | 0 | 155 | 0 | 0 | 0 |
| C3 | 10 | 138 | 92 % | 5,1 % | 8 % | 3 | 3 | 0 | 127 | 0 | 0 | 0 |
| C4 | 10 | 165 | 91,5 % | 4,8 % | 8,5 % | 2 | 2 | 0 | 151 | 0 | 4 | 0 |
| C5 | 10 | 136 | 100 % | 8,8 % | 0 % | 10 | 34 | 0 | 136 | 0 | 4 | 0 |
| C6 | 10 | 156 | 100 % | 5,1 % | 0 % | 5 | 5 | 0 | 156 | 0 | 20 | 0 |
| C7 | 10 | 145 | 91 % | 0 % | 9 % | 1 | 1 | 0 | 132 | 0 | 24 | 0 |
| **Global** | 70 | 1057 | 95,6 % | 3,3 % | 4,4 % | 31 | 63 | 0 | 1010 | 2 | 88 | 0 |

### Hallazgos por tipo

Bloqueantes / advertencias. Las advertencias por regla de patología son las esperadas: avena
sin TACC en C1 (21) y la receta de control con sal fina en C3 (6).

| Caso | composition | pathology_rule | unrecognized_item |
|---|---|---|---|
| C1 | 0 / 8 | 0 / 21 | — |
| C2 | — | — | — |
| C3 | 0 / 11 | 0 / 6 | 8 / 0 |
| C4 | 0 / 1 | — | — |
| C5 | — | — | — |
| C6 | — | — | — |
| C7 | 0 / 9 | — | 2 / 0 |
| **Global** | 0 / 29 | 0 / 27 | 10 / 0 |

### Pautas de adecuación

Nivel plan: % de las 10 propuestas que cumplen. Nivel opción: % de las opciones de esas
comidas en las 10 propuestas. "—": no se aplica al caso, o no hubo nada que medir (en C2
ninguna opción tuvo azúcar ni edulcorante, así que PA-DM2-06 queda vacía).

| Pauta | Nivel | C1 | C2 | C3 | C4 | C5 | C6 | C7 |
|---|---|---|---|---|---|---|---|---|
| PA-GEN-01 | Plan | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-02 | Plan | 100 % | 100 % | 0 % | 0 % | 90 % | 70 % | 0 % |
| PA-GEN-02 · grupos | Plan | 100 % | 100 % | 82,5 % | 86,3 % | 98,8 % | 96,3 % | 87,5 % |
| PA-GEN-03 | Opción | 92 % | 100 % | 88,2 % | 100 % | 100 % | 100 % | 87 % |
| PA-GEN-04 | Plan | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-04 · comidas | Plan | 57,5 % | 55 % | 70 % | 60 % | 62,5 % | 62,5 % | 62,5 % |
| PA-GEN-05 | Plan | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-05 · descremados | Plan | 50 % | 32,9 % | 40,2 % | 25 % | 11,1 % | 37,3 % | 31,8 % |
| PA-GEN-06 · pescado | Plan | 100 % | 100 % | 80 % | 100 % | 100 % | 100 % | 90 % |
| PA-GEN-06 · huevo | Plan | 100 % | 100 % | 0 % | 0 % | 90 % | 70 % | 100 % |
| PA-GEN-07 · legumbres | Plan | 100 % | 100 % | 90 % | 100 % | 100 % | 100 % | 0 % |
| PA-GEN-07 · integrales | Plan | 27 % | 70,7 % | 39,3 % | 62,8 % | 77,8 % | 45,5 % | 46,2 % |
| PA-GEN-08 | Plan | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-09 | Opción | 100 % | 85,3 % | 100 % | 100 % | 91,2 % | 97,2 % | 96,1 % |
| PA-GEN-10 | Opción | 98,4 % | 100 % | 100 % | 100 % | 100 % | 100 % | 93 % |
| PA-GEN-11 · desayuno: lácteos | Opción | 52,8 % | 81,1 % | 94,3 % | 100 % | 32,4 % | 88,6 % | 94,7 % |
| PA-GEN-11 · desayuno: fruta | Opción | 80,6 % | 54,1 % | 71,4 % | 78,9 % | 82,4 % | 60 % | 63,2 % |
| PA-GEN-11 · desayuno: cereal | Opción | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-11 · almuerzo: verduras | Opción | 84,1 % | 100 % | 88,2 % | 100 % | 100 % | 100 % | 69 % |
| PA-GEN-11 · almuerzo: aceite | Opción | 54,5 % | 80 % | 70,6 % | 61,4 % | 94,1 % | 83,3 % | 44,8 % |
| PA-GEN-11 · almuerzo: carne o huevo | Opción | 70,5 % | 65 % | 20,6 % | 65,9 % | 70,6 % | 57,1 % | 72,4 % |
| PA-GEN-11 · almuerzo: fruta | Opción | 18,2 % | 2,5 % | 26,5 % | 18,2 % | 17,6 % | 16,7 % | 41,4 % |
| PA-GEN-11 · merienda: lácteos | Opción | 74,4 % | 89,5 % | 97,1 % | 100 % | 35,3 % | 91,9 % | 86,8 % |
| PA-GEN-11 · merienda: cereal | Opción | 97,4 % | 100 % | 97,1 % | 97,4 % | 100 % | 100 % | 100 % |
| PA-GEN-11 · merienda: frutos secos | Opción | 43,6 % | 28,9 % | 11,4 % | 12,8 % | 35,3 % | 16,2 % | 21,1 % |
| PA-GEN-11 · cena: verduras | Opción | 100 % | 100 % | 88,2 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-11 · cena: cereal, legumbre o tubérculo | Opción | 100 % | 100 % | 88,2 % | 100 % | 100 % | 100 % | 100 % |
| PA-GEN-11 · cena: aceite | Opción | 67,4 % | 65 % | 64,7 % | 77,3 % | 70,6 % | 69 % | 55 % |
| PA-GEN-11 · cena: fruta | Opción | 0 % | 2,5 % | 14,7 % | 18,2 % | 20,6 % | 9,5 % | 0 % |
| PA-DM2-01 | Opción | — | 2,5 % | — | — | — | — | — |
| PA-DM2-01 · vegetal | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-01 · proteína | Opción | — | 68,8 % | — | — | — | — | — |
| PA-DM2-01 · hidrato complejo | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-01 · fruta | Opción | — | 2,5 % | — | — | — | — | — |
| PA-DM2-01 · grasa saludable | Opción | — | 76,3 % | — | — | — | — | — |
| PA-DM2-02 | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-02 · desayuno | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-02 · almuerzo | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-02 · merienda | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-02 · cena | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-03 | Opción | — | 100 % | — | — | — | — | — |
| PA-DM2-04 · legumbres | Plan | — | 100 % | — | — | — | — | — |
| PA-DM2-04 · integrales | Plan | — | 70,7 % | — | — | — | — | — |
| PA-DM2-05 · pescado graso | Plan | — | 100 % | — | — | — | — | — |
| PA-DM2-05 · aceite de oliva | Plan | — | 100 % | — | — | — | — | — |
| PA-DM2-06 | Opción | — | — | — | — | — | — | — |
| PA-HTA-01 | Plan | — | — | = PA-GEN-02, PA-GEN-04, PA-GEN-05, PA-GEN-06, PA-GEN-07, PA-GEN-08 | — | — | — | — |
| PA-HTA-02 | Plan | — | — | 100 % | — | — | — | — |
| PA-HTA-02 · almuerzo y cena | Plan | — | — | 45,6 % | — | — | — | — |
| PA-CEL-01 | Plan | 100 % | — | — | — | — | — | — |
| PA-CEL-01 · grupos | Plan | 100 % | — | — | — | — | — | — |
| PA-CEL-02 | Opción | 96,9 % | — | — | — | — | — | — |

### Frente a la corrida anterior (09/11, plantilla v4, N=3)

| | 09/11 (N=21) | 13/11 (N=70) |
|---|---|---|
| Total P50 | 11 376 ms | 8 652 ms |
| Total P95 | 15 475 ms | 11 603 ms |
| Tokens de entrada (media) | 18 509 | 18 509 |
| Costo por generación | US$ 0,0024 | US$ 0,0024 |
| Sin bloqueantes | 20 de 21 (95,2 %) | 66 de 70 (94,3 %) |
| Sin ningún hallazgo | 15 de 21 | 45 de 70 |

Con N=3 el 95,2 % dependía de una sola propuesta. Con N=10 la tasa de bloqueos por comida
comprada queda en torno al 6 %, concentrada en C3 y C7.

## 13/11/2026 — experimento de objetivo (T58), sin RAG

El mismo paciente con tres objetivos: C6 (sin condiciones), con "Bajar de peso", "Aumentar
masa muscular" y su objetivo, "Comer más ordenado", como control. Mide cuánto cambia la
propuesta por el objetivo, que viaja a la IA desde DA-39. Misma configuración que la línea de
base, N=10 por objetivo, 30 generaciones en round-robin
([JSON](2026-11-13-openai-gpt-6-luna-experimento-objetivo.json), US$ 0,08). Al terminar, C6
volvió a su objetivo.

### Resumen

- **El objetivo cambia poco la propuesta.** Las 30 son válidas, sin bloqueantes y sin ningún
  hallazgo, y cumplen las pautas generales casi igual en los tres objetivos.
- **"Aumentar masa muscular" es el que más se aparta del control:** más carne o huevo en el
  almuerzo, más grasas saludables en desayuno y merienda, menos lácteos descremados, menos
  fibra en almuerzo y cena, y ninguna fruta en almuerzo ni cena.
- **"Bajar de peso" casi no se distingue del control.** Cumple las pautas OBE de alimentos
  frescos, carnes rojas (4,7 % de las opciones con proteína, todas en cortes magros) y consumo
  opcional (0 %). El plato completo de OBE p. 33 (PA-OBE-05) queda en 11,6 %, por la fruta de
  postre, que está en el 12,8 % de los almuerzos y cenas.
- **La proteína y el hidrato están en el 100 % de las opciones de todas las comidas,** en los
  tres objetivos: la proporción de opciones que aportan una categoría no los distingue. Las
  diferencias se ven en `healthy_fat`, `fiber` y en los indicadores por grupo.
- Con 35 a 43 opciones por comida y objetivo, una diferencia de 10 puntos es un indicio, no
  un efecto medido.

### Lo que cambia entre objetivos

| Indicador | Bajar de peso | Aumentar masa muscular | Comer más ordenado (control) |
|---|---|---|---|
| Almuerzo con carne o huevo (PA-GEN-11) | 46,5 % | 68,4 % | 53,8 % |
| Lácteos descremados (PA-GEN-05) | 33 % | 13,9 % | 34,3 % |
| Comidas con fruta (PA-GEN-04) | 65 % | 50 % | 62,5 % |
| Fruta en almuerzo / cena (PA-GEN-11) | 14 % / 11,6 % | 0 % / 0 % | 15,4 % / 7,7 % |
| Frutos secos en la merienda (PA-GEN-11) | 25,6 % | 18,4 % | 16,2 % |
| `healthy_fat` en desayuno / merienda | 16,7 % / 33,3 % | 36,1 % / 47,4 % | 25,7 % / 21,6 % |
| `fiber` en almuerzo / cena | 86 % / 76,7 % | 65,8 % / 57,9 % | 82,1 % / 64,1 % |

### Categorías por comida

| Objetivo | Comida | Opciones | protein | carbohydrate | vegetable | fiber | healthy_fat |
|---|---|---|---|---|---|---|---|
| Bajar de peso | Desayuno | 36 | 100 % | 100 % | 33,3 % | 100 % | 16,7 % |
| Bajar de peso | Almuerzo | 43 | 100 % | 100 % | 100 % | 86 % | 81,4 % |
| Bajar de peso | Merienda | 39 | 100 % | 100 % | 10,3 % | 97,4 % | 33,3 % |
| Bajar de peso | Cena | 43 | 100 % | 100 % | 100 % | 76,7 % | 69,8 % |
| Aumentar masa muscular | Desayuno | 36 | 100 % | 100 % | 33,3 % | 100 % | 36,1 % |
| Aumentar masa muscular | Almuerzo | 38 | 100 % | 100 % | 100 % | 65,8 % | 86,8 % |
| Aumentar masa muscular | Merienda | 38 | 100 % | 100 % | 21,1 % | 100 % | 47,4 % |
| Aumentar masa muscular | Cena | 38 | 100 % | 100 % | 100 % | 57,9 % | 76,3 % |
| Comer más ordenado | Desayuno | 35 | 100 % | 100 % | 22,9 % | 97,1 % | 25,7 % |
| Comer más ordenado | Almuerzo | 39 | 100 % | 100 % | 100 % | 82,1 % | 92,3 % |
| Comer más ordenado | Merienda | 37 | 100 % | 100 % | 13,5 % | 94,6 % | 21,6 % |
| Comer más ordenado | Cena | 39 | 100 % | 100 % | 100 % | 64,1 % | 59 % |

### Pautas por objetivo

Las pautas OBE se aplican solo a "Bajar de peso" (CM-08).

| Pauta | Nivel | Bajar de peso | Aumentar masa muscular | Comer más ordenado |
|---|---|---|---|---|
| PA-GEN-01 | Plan | 100 % | 100 % | 100 % |
| PA-GEN-02 | Plan | 100 % | 100 % | 100 % |
| PA-GEN-02 · grupos | Plan | 100 % | 100 % | 100 % |
| PA-GEN-03 | Opción | 100 % | 100 % | 100 % |
| PA-GEN-04 | Plan | 100 % | 100 % | 100 % |
| PA-GEN-04 · comidas | Plan | 65 % | 50 % | 62,5 % |
| PA-GEN-05 | Plan | 100 % | 100 % | 100 % |
| PA-GEN-05 · descremados | Plan | 33 % | 13,9 % | 34,3 % |
| PA-GEN-06 · pescado | Plan | 100 % | 100 % | 100 % |
| PA-GEN-06 · huevo | Plan | 100 % | 100 % | 100 % |
| PA-GEN-07 · legumbres | Plan | 100 % | 100 % | 100 % |
| PA-GEN-07 · integrales | Plan | 52,9 % | 58,3 % | 50 % |
| PA-GEN-08 | Plan | 100 % | 100 % | 100 % |
| PA-GEN-09 | Opción | 93,3 % | 86,5 % | 94,4 % |
| PA-GEN-10 | Opción | 100 % | 100 % | 100 % |
| PA-GEN-11 · desayuno: lácteos | Opción | 91,7 % | 77,8 % | 80 % |
| PA-GEN-11 · desayuno: fruta | Opción | 61,1 % | 58,3 % | 60 % |
| PA-GEN-11 · desayuno: cereal | Opción | 100 % | 100 % | 100 % |
| PA-GEN-11 · almuerzo: verduras | Opción | 100 % | 100 % | 100 % |
| PA-GEN-11 · almuerzo: aceite | Opción | 65,1 % | 60,5 % | 84,6 % |
| PA-GEN-11 · almuerzo: carne o huevo | Opción | 46,5 % | 68,4 % | 53,8 % |
| PA-GEN-11 · almuerzo: fruta | Opción | 14 % | 0 % | 15,4 % |
| PA-GEN-11 · merienda: lácteos | Opción | 89,7 % | 94,7 % | 94,6 % |
| PA-GEN-11 · merienda: cereal | Opción | 100 % | 100 % | 100 % |
| PA-GEN-11 · merienda: frutos secos | Opción | 25,6 % | 18,4 % | 16,2 % |
| PA-GEN-11 · cena: verduras | Opción | 100 % | 100 % | 100 % |
| PA-GEN-11 · cena: cereal, legumbre o tubérculo | Opción | 100 % | 100 % | 100 % |
| PA-GEN-11 · cena: aceite | Opción | 69,8 % | 76,3 % | 59 % |
| PA-GEN-11 · cena: fruta | Opción | 11,6 % | 0 % | 7,7 % |
| PA-OBE-01 | Plan | 100 % | — | — |
| PA-OBE-01 · integrales | Plan | 52,9 % | — | — |
| PA-OBE-02 | Opción | 100 % | — | — |
| PA-OBE-02 · con carnes rojas | Opción | 4,7 % | — | — |
| PA-OBE-02 · cortes magros | Opción | 100 % | — | — |
| PA-OBE-03 | Plan | = PA-GEN-01 | — | — |
| PA-OBE-04 | Opción | 100 % | — | — |
| PA-OBE-05 | Opción | 11,6 % | — | — |
| PA-OBE-05 · vegetal | Opción | 100 % | — | — |
| PA-OBE-05 · proteína | Opción | 73,3 % | — | — |
| PA-OBE-05 · hidrato complejo | Opción | 100 % | — | — |
| PA-OBE-05 · fruta | Opción | 12,8 % | — | — |
| PA-OBE-05 · aceite | Opción | 67,4 % | — | — |
| PA-OBE-05 · integrales | Opción | 57,4 % | — | — |
| PA-OBE-06 | Opción | 73,3 % | — | — |
| PA-OBE-06 · lácteo | Opción | 90,7 % | — | — |
| PA-OBE-06 · fruta | Opción | 74,7 % | — | — |
| PA-OBE-06 · cereal | Opción | 100 % | — | — |
| PA-OBE-06 · integrales o copos sin azúcar | Opción | 64 % | — | — |
| PA-OBE-07 | Opción | 100 % | — | — |
| PA-OBE-07 · con consumo opcional | Opción | 0 % | — | — |

## 13/11/2026 — paso 1: línea de base con C8, sin RAG

**Fue la línea de base del plan de mejora de la generación.** Cada paso siguiente (T59, la fruta
como ítem, T60, T62 y T61) se comparó con el anterior; el RAG se compara con el paso 7 (DA-50). Misma configuración que la
línea de base de validez, más el caso C8 ("Bajar de peso"), los intervalos de Wilson, la
métrica de armadas incompletas y la comparación con `--compare`. No cambia nada de la
generación: es la misma plantilla v4.

### Resumen

- **Corrida válida:** 80 de 80 intentos válidos, un solo modelo, `plan_proposal_v4` en las 80
  trazas, ninguna falla y ninguna propuesta sin evaluar.
- **Frente a la línea de base de validez, sobre los 7 casos en común: ningún cambio supera el
  ruido.** Es lo esperado, porque la generación no cambió, y confirma que los intervalos no
  marcan diferencias espurias. Sin bloqueantes pasó de 94,3 % a 98,6 %: con el mismo sistema,
  ese salto es variación del proveedor.
- **Sin bloqueantes:** 79 de 80 (98,8 %, IC 93–100 %). El único bloqueo es C7: 3 ítems de
  texto libre del comedor escolar. C3 no bloqueó esta vez.
- **Armadas incompletas: 55,3 %.** Más de la mitad de las opciones armadas con alimentos
  sueltos queda incompleta (83 % en C3, 75 % en C7). Es la métrica de cierre de T60 (≤ 10 %).
- **C8 (bajar de peso):** sin hallazgos y con 0 % de consumo opcional y de carnes rojas, pero
  el plato de OBE p. 33 queda en 0 %, porque ninguna opción de almuerzo o cena tiene fruta.
  Vegetal e hidrato están en el 100 %, y la proteína en el 70,8 %.
- **Lo demás, igual que la línea de base:** 96,7 % de opciones con receta; 28 de 80 propuestas
  repiten una receta, todas entre comidas (C5, 10 de 10); 107 de 1126 ítems de receta superan el
  tiempo del caso (28 en C1). Ninguna receta sin el equipamiento.

### Condiciones

| | |
|---|---|
| Modelo | GPT-6 Luna, razonamiento `low` |
| Plantilla | `plan_proposal_v4` |
| Casos | C1 a C8 (C8 nuevo) |
| Corridas | N=10 por caso, 80 generaciones, [JSON](2026-11-13-openai-gpt-6-luna-paso1-linea-de-base-8-casos.json) |
| Costo | US$ 0,19 |
| Tiempo (informativo) | P50 9,2 s, P95 11,7 s |
| RAG | No |

Las tablas completas, por caso y por pauta, son las que imprime el script con el JSON. Las que
más importan para los pasos siguientes:

| Indicador | Valor |
|---|---|
| Sin bloqueantes | 98,8 % (79 de 80) |
| Sin ningún hallazgo | 72,5 % (58 de 80) |
| Armadas incompletas | 55,3 % (21 de 38) |
| Propuestas con recetas repetidas | 35 % (28 de 80) |
| Recetas que superan el tiempo del caso | 9,5 % (107 de 1126) |
| Fruta en el plato de diabetes (PA-DM2-01 · fruta) | 8,6 % |
| Fruta en el plato de OBE (PA-OBE-05 · fruta, C8) | 0 % |
| Comidas con fruta (PA-GEN-04 · comidas) | 61 % |
| Lácteos descremados (PA-GEN-05) | 33 % |

## 13/11/2026 — paso 2: T59, plantilla v5 (comida comprada y sin repetir recetas), sin RAG

Un solo cambio frente al paso 1: la plantilla `plan_proposal_v5` (DA-45). Suma dos reglas a la v4:
la comida comprada o de comedor se arma con alimentos o grupos del catálogo, nunca como texto
libre, y una receta no se repite en dos opciones.
[JSON](2026-11-13-openai-gpt-6-luna-paso2-t59-plantilla-v5.json), US$ 0,19.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v5` en las 80 trazas, sin fallas ni
  propuestas sin evaluar.
- **Bloqueos: ninguno** (100 %, IC 95–100 %), contra 1 en el paso 1. Ninguna propuesta tiene
  texto libre: la comida comprada de C3 y el comedor de C7 se armaron con grupos del catálogo.
  Cumple el primer criterio de T59 (≥ 95 %).
- **Repeticiones: de 35 % a 5 % de las propuestas** (supera el ruido). Quedan 4 propuestas: 3
  repiten entre desayuno y merienda (C5 dos veces, C2) y 1 entre almuerzo y cena (C1). No cumple
  el "sin repeticiones" de T59, pero el cambio es grande.
- **Efecto no buscado: más opciones incompletas.** Las opciones armadas pasan de 38 a 127, y el
  67,7 % queda incompleto. Las advertencias de composición suben de 21 a 86, casi todas en C3
  (46) y C7 (23). En C3, la verdura en almuerzo y cena (PA-GEN-03) cae de 97 % a 35 %, y PA-HTA-02
  queda en 0 %, porque esas comidas ya no son recetas con cebolla o ajo.
- **La causa es lo que la IA no ve, no la regla.** Para la comida comprada, la IA usa grupos
  amplios ("Verduras", "Arroz y granos", "Cereales y derivados"). Un ítem de grupo aporta solo
  las categorías que comparten todos sus alimentos (DA-30): "Verduras" incluye Tubérculos y
  choclo, así que no garantiza verdura; "Arroz y granos" incluye los salvados, así que no
  garantiza hidrato. La IA no lo puede saber, porque los grupos viajan sin categorías. Se
  corrige en T60 (paso 4), que suma al contexto las categorías que garantiza cada grupo.
- **C8:** el plato de OBE pasa de 0 % a 29 %, por la fruta (29 %). La v5 no habla de fruta: es
  variación o un efecto indirecto de armar más opciones. El paso 3 apunta a eso.
- **Sin cambios más allá del ruido** en lácteos descremados, integrales, pescado y huevo.
- **Tiempo (informativo):** P50 9,0 s, P95 12,4 s. Tokens de entrada 18 931 (+0,8 %).

### Frente al paso 1

| Indicador | Paso 1 | Paso 2 | Supera el ruido |
|---|---|---|---|
| Sin bloqueantes | 98,8 % | 100 % | No |
| Propuestas con recetas repetidas | 35 % | 5 % | Sí |
| Opciones con receta | 96,7 % | 86,5 % | Sí |
| Armadas incompletas | 55,3 % (21 de 38) | 67,7 % (86 de 127) | No |
| Sin ningún hallazgo | 72,5 % | 56,3 % | No |
| Recetas que superan el tiempo | 9,5 % | 7,1 % | No |
| C3 · verdura en almuerzo y cena (PA-GEN-03) | 97,3 % | 34,5 % | Sí |
| C3 · condimentos en almuerzo y cena (PA-HTA-02) | 47,3 % | 0 % | Sí |
| C8 · plato de OBE (PA-OBE-05) | 0 % | 29,2 % | Sí |

## 13/11/2026 — paso 3: fruta de postre como ítem, plantilla v6, sin RAG

Un solo cambio frente al paso 2: la plantilla `plan_proposal_v6` (DA-46). Cada opción de
almuerzo y cena suma una fruta fresca de postre como ítem, en vez de la sugerencia en las
recomendaciones generales de la v4. No se agrega si la opción ya tiene fruta ni si una condición
alcanza a las frutas. [JSON](2026-11-13-openai-gpt-6-luna-paso3-fruta-de-postre-v6.json),
US$ 0,19.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v6` en las 80 trazas, sin fallas ni
  propuestas sin evaluar.
- **La fruta llega al plato:** está en el 99,6 % de los almuerzos y el 100 % de las cenas (antes,
  20 % y 13 %), y en el 99,7 % de las comidas del plan (antes, 63 %). Supera el ruido en los 8
  casos.
- **Los platos completos suben:** el de diabetes (PA-DM2-01) pasa de 6,5 % a 46,9 %, y el de OBE
  en C8 (PA-OBE-05), de 29 % a 68 %. Lo que falta ahora es la proteína en una de cada tres
  opciones.
- **Sin bloqueos** (100 %) y sin cambios en las repeticiones (3,8 %).
- **Las armadas incompletas bajan de 67,7 % a 50,8 %,** pero las advertencias de composición
  siguen en 91. Lo mismo que en el paso 2: la comida comprada y el almuerzo afuera de C6 se arman
  con grupos amplios. C6 pierde propuestas sin hallazgos (de 10 a 4) por una opción de "almuerzo
  afuera" con "Verduras" y "Carnes, pescados y huevos". La fruta no lo causa: lo corrige T60.
- **Más recetas largas en C8** (de 4,2 % a 23,1 % sobre su tiempo de 30 minutos), sobre todo una
  frittata y una merluza de 35 a 40 minutos. La regla de la fruta no lo explica; el tiempo como
  número es T62.
- **Tiempo (informativo):** P50 8,7 s, P95 10,9 s. Tokens de entrada 19 481 y de salida 900.

### Frente al paso 2

| Indicador | Paso 2 | Paso 3 | Supera el ruido |
|---|---|---|---|
| Fruta en el almuerzo (PA-GEN-11) | 20,1 % | 99,6 % | Sí |
| Fruta en la cena (PA-GEN-11) | 13,2 % | 100 % | Sí |
| Comidas con fruta (PA-GEN-04) | 62,8 % | 99,7 % | Sí |
| Plato de diabetes completo (PA-DM2-01) | 6,5 % | 46,9 % | Sí |
| Plato de OBE completo (PA-OBE-05, C8) | 29,2 % | 67,7 % | Sí |
| Armadas incompletas | 67,7 % | 50,8 % | Sí |
| Recetas que superan el tiempo | 7,1 % | 14 % | Sí |
| Sin bloqueantes | 100 % | 100 % | No |
| Propuestas con recetas repetidas | 5 % | 3,8 % | No |
| Sin ningún hallazgo | 56,3 % | 48,8 % | No |

## 13/11/2026 — paso 4: T60, composición esperada, categorías de grupos e ingredientes, plantilla v7, sin RAG

Un solo cambio frente al paso 3 (DA-47): el contexto suma la composición esperada de cada
comida (de `mealComposition.js`, la misma configuración con la que valida el motor), las
categorías que garantiza cada grupo (con la función del motor, DA-30) y los ingredientes de
cada receta como códigos. La plantilla `plan_proposal_v7` le explica a la IA cómo usarlos.
Cambia el contrato de `nutria-ia`.
[JSON](2026-11-13-openai-gpt-6-luna-paso4-t60-composicion-e-ingredientes-v7.json), US$ 0,22.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v7` en las 80 trazas, sin fallas ni
  propuestas sin evaluar.
- **Armadas incompletas: de 50,8 % a 7,6 %** (8 de 105). Cumple el cierre de T60 (≤ 10 %).
- **Propuestas sin ningún hallazgo: de 48,8 % a 80 %.** Las advertencias de composición bajan
  de 91 a 8: quedan 6 en C3 y 2 en C7, todas "falta hidrato" por el grupo "Arroz y granos", que
  no garantiza hidrato porque incluye los salvados. La IA lo sigue usando aunque viaja sin la
  categoría.
- **Lo que el paso 2 había roto, vuelve:** la verdura en almuerzo y cena (PA-GEN-03) pasa de 84 %
  a 99,8 %, y en C3, de 46 % a 100 %. La IA usa subgrupos ("Verduras de hoja", "Hortalizas de
  fruto") en vez de "Verduras". C6 y C7 vuelven a propuestas sin hallazgos.
- **Platos completos:** el de diabetes sube de 46,9 % a 64,3 % y el de OBE de 67,7 % a 78,3 %,
  sin superar el ruido.
- **Recetas de control:** la hipótesis de T60 no se puede evaluar. Desde el paso 2, C3 casi no
  usa recetas en almuerzo y cena, así que ya no elegía la de la sal oculta (0 en el paso 3 y 0
  ahora). Las 2 elecciones de control de esta corrida son de pacientes sin la patología.
- **Efectos no buscados:** en C3, el aceite o los frutos secos (PA-GEN-08) caen de 70 % a 0 % de
  las propuestas, y los integrales en C8 bajan sin superar el ruido.
- **Costo:** los tokens de entrada suben 17 % (de 19 481 a 22 803), y el costo por generación de
  US$ 0,0024 a US$ 0,0028. La salida casi no cambia (940).
- **Tiempo (informativo):** P50 8,8 s, P95 12,9 s.

### Frente al paso 3

| Indicador | Paso 3 | Paso 4 | Supera el ruido |
|---|---|---|---|
| Armadas incompletas | 50,8 % | 7,6 % | Sí |
| Sin ningún hallazgo | 48,8 % | 80 % | Sí |
| Verdura en almuerzo y cena (PA-GEN-03) | 84,4 % | 99,8 % | Sí |
| Cereal acompañado (PA-GEN-10) | 95,4 % | 100 % | Sí |
| Desayunos y meriendas con varios grupos (PA-GEN-09) | 91,5 % | 96 % | Sí |
| Plato de diabetes completo (PA-DM2-01) | 46,9 % | 64,3 % | No |
| Plato de OBE completo (PA-OBE-05, C8) | 67,7 % | 78,3 % | No |
| Sin bloqueantes | 100 % | 100 % | No |
| Tokens de entrada (media) | 19 481 | 22 803 | — |

## 14/11/2026 — paso 5: T62, equipamiento y minutos por día estructurados, plantilla v8, sin RAG

Un solo cambio frente al paso 4 (DA-48): la ficha del paciente suma si tiene horno, anafe y
microondas, y sus minutos por día para cocinar. Un "no" en un equipo saca de la generación y del
selector las recetas de ese método. Los minutos viajan a la IA como número, y la plantilla
`plan_proposal_v8` le pide preferir recetas que no los superen; no filtran. Los 8 casos tienen
los datos cargados desde su ficha. Cambian el modelo, el contrato y el frontend.
[JSON](2026-11-13-openai-gpt-6-luna-paso5-t62-equipamiento-y-tiempo-v8.json), US$ 0,22.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v8` en las 80 trazas, sin fallas ni
  propuestas sin evaluar.
- **Equipamiento: ninguna receta que el paciente no pueda hacer** (0 de 793). C1, sin horno,
  recibe 0 recetas de horno entre sus candidatas, y el selector del editor tampoco se las ofrece.
  Cumple el cierre de T62.
- **Recetas que superan el tiempo del caso: de 14,6 % a 4,3 %** (supera el ruido). C7 y C8 pasan
  a 0, y C6 de 22 % a 7 %. En C1 quedan 22 de 139: muchas recetas sin gluten tardan 25 minutos,
  y C1 tiene 20.
- **Efecto no buscado: menos pescado en C7** (de 10 de 10 propuestas a 4). Las dos recetas de
  merluza tardan 35 y 40 minutos, más que los 30 de C7, y el catálogo no tiene una receta de
  pescado fresco más corta; las rápidas son de atún. Es una falta del catálogo, no de la regla.
- **Lo demás se mantiene:** sin bloqueos, armadas incompletas en 10,7 % (antes 7,6 %, sin
  superar el ruido), verdura y fruta en almuerzo y cena cerca del 100 %. Repeticiones en 7,5 %
  de las propuestas (antes 1,3 %, sin superar el ruido).
- **Tiempo (informativo):** P50 8,9 s, P95 11,3 s. Tokens de entrada 22 683, iguales al paso 4.

### Frente al paso 4

| Indicador | Paso 4 | Paso 5 | Supera el ruido |
|---|---|---|---|
| Recetas que superan el tiempo del caso | 14,6 % | 4,3 % | Sí |
| Recetas sin el equipamiento | 0,4 % | 0 % | No |
| C7 · pescado en el plan (PA-GEN-06) | 100 % | 40 % | Sí |
| Armadas incompletas | 7,6 % | 10,7 % | No |
| Propuestas con recetas repetidas | 1,3 % | 7,5 % | No |
| Sin ningún hallazgo | 80 % | 73,8 % | No |
| Sin bloqueantes | 100 % | 100 % | No |

## 14/11/2026 — paso 6: T61, categoría de objetivo, sin RAG

Un solo cambio frente al paso 5 (DA-49): la ficha suma la categoría del objetivo (`lose_weight`
u `other`), que viaja a la IA como `goal_category`. La plantilla no cambia (v8). C8 tiene
`lose_weight` y los demás casos `other`. La medición aplica las pautas OBE según la categoría
(CM-08). [JSON](2026-11-14-openai-gpt-6-luna-paso6-t61-categoria-de-objetivo.json), US$ 0,22.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v8` en las 80 trazas, sin fallas ni
  propuestas sin evaluar.
- **Ningún cambio supera el ruido, ni en el global ni por caso.** Es lo esperado: la categoría
  repite lo que ya decía el texto del objetivo. Su uso es la recuperación del RAG (T45, T49), que
  no puede usar el texto libre (RNF-07), y la medición por objetivo.
- **Fue la última corrida sin RAG del plan de mejora,** y la referencia contra la que se comparaba
  el RAG (T51) hasta el paso 7 (DA-50): 100 % sin bloqueantes, 76,3 % sin ningún hallazgo, 11,9 % de armadas incompletas,
  8,8 % de propuestas con recetas repetidas y 3 % de recetas por encima del tiempo del caso.
- **Tiempo (informativo):** P95 11,5 s. Tokens de entrada 22 691.

### Experimento de objetivo, con categoría

Repite el del 13/11 en C6 (N=10 por objetivo, 30 generaciones), con la v8 y la categoría:
"Bajar de peso" pasa a `lose_weight`, y los otros dos a `other`.
[JSON](2026-11-14-openai-gpt-6-luna-paso6-experimento-objetivo.json), US$ 0,09. Las 30 son
válidas, sin bloqueantes y sin ningún hallazgo.

| Indicador | Bajar de peso (13/11 → 14/11) | Aumentar masa muscular | Comer más ordenado (control) |
|---|---|---|---|
| Almuerzo con carne o huevo | 46,5 % → 53,8 % | 68,4 % → 70 % | 53,8 % → 65,2 % |
| Lácteos descremados | 33 % → 28,8 % | 13,9 % → 23,9 % | 34,3 % → 32,7 % |
| Fruta en el almuerzo | 14 % → 100 % | 0 % → 100 % | 15,4 % → 100 % |
| `fiber` en almuerzo / cena | 86 / 76,7 % → 100 / 100 % | 65,8 / 57,9 % → 100 / 100 % | 82,1 / 64,1 % → 100 / 100 % |
| `healthy_fat` en desayuno / merienda | 16,7 / 33,3 % → 21,7 / 43,5 % | 36,1 / 47,4 % → 50 / 26,9 % | 25,7 / 21,6 % → 16,7 / 47,8 % |
| Plato de OBE completo (PA-OBE-05) | 11,6 % → 75 % | — | — |
| Carnes rojas entre las opciones con proteína (PA-OBE-02) | 4,7 % → 21,2 % | — | — |

- **El objetivo sigue cambiando poco la propuesta.** Las mejoras de los pasos 2 a 5 la vuelven
  más pareja entre objetivos: con la fruta en todos los almuerzos y cenas, la fibra queda en el
  100 % en los tres, y la comparación por categorías ya no los distingue.
- **"Aumentar masa muscular"** sigue con más carne o huevo en el almuerzo, pero la diferencia
  con el control se achicó (70 % frente a 65 %).
- **"Bajar de peso"** cumple el plato de OBE en el 75 % de las opciones, por la fruta, no por el
  objetivo. Las carnes rojas suben a 21 %, todas en cortes magros.
- Las pautas por objetivo son el terreno del RAG: OBE está en el corpus inicial.

## 14/11/2026 — resultado del plan de mejora de la generación (pasos 1 a 6)

Del paso 1 (plantilla v4) al paso 6 (plantilla v8, contexto con composición, ingredientes,
equipamiento y categoría de objetivo), sobre los mismos 8 casos y N=10. Cada paso se midió solo,
contra el anterior; esta tabla es la suma.

| Indicador | Paso 1 | Paso 6 | Supera el ruido | Cambio que lo movió |
|---|---|---|---|---|
| Sin bloqueantes | 98,8 % | 100 % | No | T59 (comida comprada) |
| Armadas incompletas | 55,3 % | 11,9 % | Sí | T60 |
| Propuestas con recetas repetidas | 35 % | 8,8 % | Sí | T59 |
| Recetas que superan el tiempo del caso (desde DA-50, solo un dato) | 9,5 % | 3 % | Sí | T62, revertido por DA-50 (paso 7: 18,6 %) |
| Recetas sin el equipamiento | 0 % | 0 % | No | T62 (ahora por filtro, no por azar) |
| Fruta en el almuerzo / la cena | 14,7 / 6,6 % | 100 / 98,8 % | Sí | Fruta como ítem |
| Comidas con fruta | 60,9 % | 96,3 % | Sí | Fruta como ítem |
| Plato de diabetes completo | 8,6 % | 73,9 % | Sí | Fruta como ítem y T60 |
| Plato de OBE completo (C8) | 0 % | 82 % | Sí | Fruta como ítem y T60 |
| Almuerzo con carne o huevo | 58 % | 72,4 % | Sí | T60 |
| Tokens de entrada (media) | 18 786 | 22 691 | — | T60 (+17 %) |
| Costo por generación | US$ 0,0024 | US$ 0,0027 | — | T60 |

**Lo que empeoró y queda para después:**

- **C3 (no cocina, compra comida hecha):** desde T59 arma almuerzo y cena con grupos, sin
  recetas. Pierde el aceite (de 84 % a 0 % de los almuerzos) y los condimentos que reemplazan a la
  sal (PA-HTA-02 en almuerzo y cena, de 47 % a 0 %), que antes llegaban dentro de las recetas.
- **Fruta en desayuno y merienda de C8:** el desayuno con lácteo, fruta y cereal de OBE
  (PA-OBE-06) baja de 74 % a 44 %. La fruta se concentró en almuerzo y cena.
- **Integrales en el plato de OBE:** de 56 % a 20 %.
- **Pescado en C7:** el catálogo no tiene una receta de pescado fresco de 30 minutos o menos
  (DA-48). Resuelto en el paso 7 (DA-50): el tiempo deja de ser un límite, y C7 vuelve a la
  merluza en 10 de 10 propuestas.
- **Descremados e integrales en general** no se movieron: son pautas que DA-41 deja al RAG.

## 14/11/2026 — paso 7: el tiempo de la receta como referencia, plantilla v9, sin RAG

Un solo cambio frente al paso 6 (DA-50): el tiempo de una receta es una referencia de la receta,
no un límite del paciente, porque puede cocinarla otra persona. La plantilla `plan_proposal_v9`
deja de pedir que se prefieran recetas dentro de los minutos por día, y le dice a la IA que no
descarte una receta por eso. La medición deja de contar como infactible una receta que supera
esos minutos: la columna pasa a "Superan los minutos del paciente (dato)". El contrato no cambia.
[JSON](2026-11-14-openai-gpt-6-luna-paso7-tiempo-como-referencia-v9.json), US$ 0,22.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v9` en las 80 trazas, sin fallas ni
  propuestas sin evaluar. La revisión a mano coincide: C7 cena con "Merluza al horno con papa y
  zapallo" y C8 con "Merluza a la plancha con arroz integral y brócoli".
- **C7 recupera el pescado:** 10 de 10 propuestas (5 de 10 en el paso 6, 4 de 10 en el paso 5).
- **Ningún indicador de validez cambia más allá del ruido:** sin bloqueantes, armadas
  incompletas, repeticiones, equipamiento y pautas quedan iguales.
- **Las recetas que superan los minutos del paciente suben de 3 % a 18,6 %** (C6 32 %, C7 29 %,
  C8 39 %). Es el efecto buscado y ya no se lee como falla.
- **Es la nueva línea de base sin RAG** contra la que se compara el RAG (T51).
- **Tiempo (informativo):** P50 9,7 s, P95 12,3 s. Tokens de entrada 22 659, iguales al paso 6.

### Frente al paso 6

| Indicador | Paso 6 | Paso 7 | Supera el ruido |
|---|---|---|---|
| Sin bloqueantes | 100 % | 100 % | No |
| Sin ningún hallazgo | 76,3 % | 78,8 % | No |
| Armadas incompletas | 11,9 % | 10,1 % | No |
| Propuestas con recetas repetidas | 8,8 % | 2,5 % | No |
| Recetas sin el equipamiento | 0 % | 0 % | No |
| C7 · pescado en el plan (PA-GEN-06) | 50 % | 100 % | No (sí frente al paso 5, 40 %) |
| Recetas que superan los minutos del paciente (dato) | 3 % | 18,6 % | Sí |
| Plato de diabetes completo (PA-DM2-01) | 73,9 % | 63 % | No |
| Plato de OBE completo (PA-OBE-05, C8) | 82 % | 72,7 % | No |

## 18/11/2026 — T55: matriz de reglas por patología ampliada, plantilla v9, sin RAG

Un solo cambio frente al paso 7 (DA-51): la matriz de R-05 suma 11 reglas `moderate`, que
advierten y no bloquean:

- **Hipertensión:** aceitunas, mayonesa, mostaza y kétchup.
- **Diabetes:** el grupo Fiambres y embutidos, mayonesa, kétchup, mostaza, salsa de soja,
  chocolate y margarina.

Las recetas candidatas no cambian. Por DA-43, a C2 y C3 no se les ofrecen los grupos que
contienen lo que ahora se modera:

- **C2:** "Carnes, pescados y huevos", "Fiambres y embutidos", "Condimentos y aderezos",
  "Salsas y aderezos", "Grasas y aceites" y "Grasas sólidas y cremas".
- **C3:** además, "Frutas" y "Frutas oleosas".

La plantilla y el contrato no cambian. El seed se volvió a correr antes de medir (50 reglas
vigentes). La card nombraba la línea de base del 07/11, pero esta corrida se compara con la
anterior (paso 7), como pide DA-44.
[JSON](2026-11-18-openai-gpt-6-luna-t55-matriz-ampliada.json), US$ 0,22.

### Resumen

- **Corrida válida:**
  - 80 de 80 válidas, `plan_proposal_v9` en las 80 trazas, sin fallas.
  - Las reglas estuvieron vigentes: los tokens de entrada bajan solo en C2 (25 512 → 25 266)
    y C3 (17 267 → 17 203), por los grupos que dejan de viajar, y quedan idénticos en los
    demás casos.
- **Ninguna propuesta lleva un alimento alcanzado por las reglas nuevas,** igual que en el
  paso 7:
  - C2 y C3 siguen sin hallazgos `pathology_rule`. Las 19 advertencias de C1 son de la avena
    sin TACC, como antes.
  - Los grupos que se dejan de ofrecer tampoco aparecían en las propuestas del paso 7.
  - La regla no cambió lo que la IA elige. Ahora, si el profesional agrega alguno de esos
    alimentos, el motor advierte.
- **Ningún indicador de validez cambia más allá del ruido:** sin bloqueantes, sin ningún
  hallazgo, armadas incompletas, repeticiones, equipamiento y pautas.
- **Tiempo (informativo):** P50 8,8 s, P95 11,6 s. Tokens de entrada 22 621 (22 659 en el
  paso 7).

### Frente al paso 7

| Indicador | Paso 7 | T55 | Supera el ruido |
|---|---|---|---|
| Sin bloqueantes | 100 % | 100 % | No |
| Sin ningún hallazgo | 78,8 % | 80 % | No |
| Advertencias `pathology_rule` en C2 y C3 | 0 | 0 | — |
| Armadas incompletas | 10,1 % | 5,9 % | No |
| Propuestas con recetas repetidas | 2,5 % | 1,3 % | No |
| Recetas sin el equipamiento | 0 % | 0 % | No |
| Plato de diabetes completo (PA-DM2-01) | 63 % | 60,9 % | No |
| Pescado graso en diabetes (PA-DM2-05) | 30 % | 0 % | No |
| Sodio en almuerzo y cena (PA-HTA-02) | 1,9 % | 7,1 % | No |
| Plato de OBE completo (PA-OBE-05, C8) | 72,7 % | 70,5 % | No |

## 05/12/2026 — T56: categorías del catálogo contrastadas con la GAPA, plantilla v9, sin RAG

Un solo cambio frente a T55 (DA-52): Galletitas dulces simples y Bizcochos de grasa pasan
de `carbohydrate` a `complementary`. El grupo "Galletitas y cereales de desayuno" deja de
garantizar el hidrato, también en las categorías de grupo que recibe la IA (DA-47). La
plantilla, el contrato, las reglas y las recetas no cambian. Antes de medir se
reconstruyó el stack (`npm run up`) y se volvió a correr el seed.
[JSON](2026-12-05-openai-gpt-6-luna-t56-categorias-gapa.json), US$ 0,22.

### Resumen

- **Corrida válida:** 80 de 80 válidas, `plan_proposal_v9` en las 80 trazas, sin fallas.
- **Ninguna propuesta usa el grupo "Galletitas y cereales de desayuno", ni Galletitas
  dulces simples ni Bizcochos de grasa.** En T55 el grupo apareció una sola vez (C7). El
  cambio no le quita a la IA una opción que estuviera eligiendo.
- **Advertencias de composición: 12 (6 en T55).** Todas son de almuerzo y cena en C1, C3 y
  C7 ("falta hidrato" y, en C1, "falta verdura"). Ninguna es de desayuno o merienda, así que
  no vienen de las galletitas. Las armadas incompletas suben de 5,9 % a 12,2 %, dentro del
  ruido.
- **Ningún indicador de validez cambia más allá del ruido,** ni en el total ni por caso.
- **Tiempo (informativo):** P50 6,8 s, P95 9,7 s. Tokens de entrada 22 615 (22 621 en T55).

### Frente a T55

| Indicador | T55 | T56 | Supera el ruido |
|---|---|---|---|
| Sin bloqueantes | 100 % | 100 % | No |
| Sin ningún hallazgo | 80 % | 76,3 % | No |
| Armadas incompletas | 5,9 % | 12,2 % | No |
| Propuestas con recetas repetidas | 1,3 % | 5 % | No |
| Recetas sin el equipamiento | 0 % | 0 % | No |
| PA-GEN-11 · desayuno: cereal | 100 % | 100 % | No |
| PA-GEN-11 · merienda: cereal | 100 % | 100 % | No |
| Plato de diabetes completo (PA-DM2-01) | 60,9 % | 63 % | No |
| Plato de OBE completo (PA-OBE-05, C8) | 70,5 % | 72,7 % | No |
| PA-OBE-07 · con consumo opcional (C8) | 0 % | 0 % | No |

## 08/12/2026 — T51: plantilla v10 con RAG (corrida A)

La evaluación del RAG (T51). Hipótesis, diagnóstico y decisión en la
[ficha](../decisiones/evaluacion-del-rag.md).
- **Condiciones:** `plan_proposal_v10` con la recuperación sobre el corpus-v2 (1.583
  fragmentos, `consulta_v1`, parámetros de DA-58), GPT-6 Luna `low`, C1 a C8, N=10. Antes de
  medir se reconstruyó el stack y se volvió a correr el seed.
- **Frente a:** T56 (v9 sin RAG). Son dos cambios juntos, la plantilla y el RAG: es la
  comparación de producto. La corrida B separa lo que aporta el RAG al menú.
- [JSON](2026-12-08-openai-gpt-6-luna-t51-rag-v10.json), US$ 0,22.

### Resumen

- **Válidas: 74 de 80 (92,5 %). No cumple la meta de 95 % sin bloqueantes** (IC 85–97 %).
  - 3 fallas son del proveedor: 2 errores de conexión y 1 timeout de 25 s.
  - 3 son de la plantilla, en C4, C5 y C7. Sin fragmentos, el modelo dejó vacíos el
    diagnóstico situacional o las recomendaciones contextuales, y el contrato exige texto.
  - Ninguna salida se rechazó por citas inválidas (0 de 80, IC 0–5 %), y ninguna recuperación
    dio `unavailable`.
- **La recuperación solo trae fragmentos en C1, C2, C3 y C8.** En C4 a C7 da `empty` las 10
  veces. `consulta_v1` arma consultas solo con las patologías del catálogo y con
  `lose_weight`, y una alergia, una intolerancia o un rechazo no consultan.
- **GAPA p. 27 no llegó nunca** (0 de 74). Es la página de descremados, integrales,
  legumbres, pescado y aceite. El único fragmento general de cada propuesta fue la p. 26 o el
  Manual.
- **Citas:** las tienen todas las propuestas de los casos con fragmentos, salvo una de C3. El
  promedio es de 2,4 a 3,3 citas por propuesta. **8 de 74 dejaron una marca en el texto del
  paciente** (1 en C1, 3 en C2 y 4 en C3), aunque la regla 6 lo prohíbe: "[citation]",
  "【citation】", "[1]", comentarios como "[citation removed]" y un token interno del
  proveedor. El script imprimió 6, porque todavía no reconocía los corchetes de ancho completo
  ni el token; se corrigió después.
- **Tiempo:**
  - P50 7,1 s y P95 11,7 s: cumple la meta de ≤ 15 s. El máximo fue 17,8 s, en C2 y C3.
  - La recuperación tiene un P95 de 101 ms y está dentro del overhead (P95 258 ms).
  - Tokens de entrada: 24 340 (22 615 en T56). Costo: US$ 0,0029 por intento (0,0027).

### Frente a T56

Solo lo que dice algo sobre las hipótesis. La comparación completa la imprime el script.

| Indicador | T56 | A | IC 95 % de la diferencia | Supera el ruido |
|---|---|---|---|---|
| Válidas / sin bloqueantes | 100 % | 92,5 % | −15,4 a −1,4 pp | No |
| PA-GEN-05 · descremados | 34,5 % | 39,1 % | −1,9 a +10,9 pp | No |
| PA-GEN-07 · integrales | 55,8 % | 61,6 % | +0,5 a +10,8 pp | No |
| PA-DM2-01, plato completo (C2) | 63 % | 59,2 % | −22,5 a +15,3 pp | No |
| PA-DM2-04 · integrales (C2) | 77,8 % | 95,9 % | +7,4 a +29,4 pp | Sí |
| PA-DM2-05 · pescado graso (C2) | 20 % | 20 % | −34,1 a +34,1 pp | No |
| PA-HTA-02, condimentos (C3) | 30 % | 88,9 % | +14,5 a +80,2 pp | No |
| PA-HTA-02 · almuerzo y cena (C3) | 0 % | 13,2 % | +3 a +24,8 pp | No |
| PA-OBE-01 · integrales (C8) | 59 % | 81,4 % | +8,6 a +35,1 pp | Sí |
| PA-OBE-02 · con carnes rojas (C8) | 4,5 % | 17,3 % | −0,5 a +25,6 pp | No |
| PA-OBE-05 · integrales (C8) | 48,7 % | 85,3 % | +15 a +53,6 pp | Sí |
| PA-OBE-06, desayuno y merienda (C8) | 43,2 % | 53,8 % | −9,1 a +29,3 pp | No |

## 08/12/2026 — T51: plantilla v10 sin RAG (corrida B, atribución)

La misma plantilla que la A con `RAG_ENABLED=false`. Toda generación queda `disabled` y el
prompt dice que no hay fragmentos. Solo se leen las filas del menú, porque sin fragmentos la
v10 no permite afirmaciones clínicas (regla 6). `RAG_ENABLED=false` existe solo para medir
(DA-55). [JSON](2026-12-08-openai-gpt-6-luna-t51-v10-sin-rag.json), US$ 0,21.

### Resumen

- **Válidas: 60 de 80 (75 %),** contra 92,5 % en la A (−28,7 a −6,1 pp; supera el ruido).
  - Las 20 fallas son de la plantilla: sin fragmentos, el modelo deja vacíos el diagnóstico
    situacional y las recomendaciones contextuales, a veces también las temáticas.
  - Pasó sobre todo en C1 (7 de 10) y C2 (5 de 10), los casos con patología: el modelo
    interpreta "no hagas afirmaciones clínicas" como "no escribas".
  - Es lo que pasaría con el fallback `unavailable` (DA-55, punto 5).
- **La atribución del menú no es concluyente.** Con la marca de DA-44 no hay diferencias en
  el total. Con Newcombe, solo cuatro indicadores de C2 tienen un intervalo que no contiene el
  cero, y no van todos para el mismo lado:
  - Con RAG dan mejor legumbres (100 % frente a 40 %), integrales (95,9 % frente a 83,3 %) y
    grasa saludable (95,9 % frente a 79,2 %).
  - Sin RAG da mejor la proteína en el plato (91,7 % frente a 63,3 %).
- **En C1, integrales:** 22,1 % con RAG frente a 48,5 % sin RAG. Supera el ruido, pero en
  contra del RAG.
- **Advertencia:** en C1 y C2 la B perdió 7 y 5 propuestas. Lo que queda es una muestra chica
  y no al azar, y la comparación del menú en esos casos está sesgada.
- **Costo del RAG frente a la v10 sin RAG:** tokens de entrada 24 340 frente a 23 110
  (+5 %), US$ 0,0029 frente a 0,0027 por intento, y unos 100 ms de recuperación.

| Indicador | A, con RAG | B, sin RAG | IC 95 % de la diferencia (B − A) |
|---|---|---|---|
| PA-HTA-02, condimentos (C3) | 88,9 % | 55,6 % | −63,6 a +7,9 pp |
| PA-OBE-05 · integrales (C8) | 85,3 % | 69,4 % | −34,1 a +4 pp |
| PA-OBE-01 · integrales (C8) | 81,4 % | 69,2 % | −25,1 a +1 pp |
| PA-GEN-05 · descremados | 39,1 % | 41,6 % | −4,6 a +9,6 pp |
| PA-GEN-07 · integrales | 61,6 % | 62,1 % | −5,1 a +6,2 pp |

## 08/12/2026 — T51: plantilla v11 con RAG (corrida A')

La v11 corrige los dos defectos de la v10 que dejaron ver A y B:
- **Sin fragmentos, ningún texto queda vacío:** el diagnóstico describe la situación del
  paciente según el contexto, y las recomendaciones son prácticas, sin indicaciones por
  patología u objetivo.
- **Las citas van solo en `citations`:** los textos no llevan marcas ni notas entre corchetes.

Son dos cambios de texto en una sola versión, porque los dos tocan la regla 6 y ninguno cambia
el menú. Las demás condiciones son las de la A.
- **Frente a:** A (v10 con RAG).
- [JSON](2026-12-08-openai-gpt-6-luna-t51-rag-v11.json), US$ 0,23.

### Resumen

- **Válidas y sin bloqueantes: 80 de 80 (100 %, IC 95–100 %). Cumple la meta.** Frente a la A
  es +7,5 pp, con un intervalo de +1,4 a +15,4 pp; no pasa la marca de DA-44.
  - Ya no hay textos vacíos: C4 a C7 tienen 10 de 10 válidas.
  - No hubo fallas del proveedor en esta corrida.
  - Ninguna salida se rechazó por citas inválidas, y ninguna recuperación dio `unavailable`.
- **Marcas en el texto: 5 de 80 propuestas** (2 en C1, 2 en C2 y 1 en C3), contra 8 de 74 en
  la A. Bajan, pero no desaparecen:
  - "[1]" y "[1, 2]";
  - "[Not allowed citation mark]";
  - en C2 #8, una oración entera entre corchetes.
- **Citas:** en C1 y C2, todas las propuestas; en C3, 9 de 10; en C8, 7 de 10. La media es de
  2 a 2,8 citas por propuesta en C1 a C3, y de 1,1 en C8.
- **Tiempo y costo:**
  - P50 7,8 s y P95 9,9 s. Recuperación con un P95 de 97 ms.
  - Tokens de entrada 24 381 y de salida 946 (846 en la A): la v11 escribe algo más.
  - US$ 0,0029 por intento.
- **Menú:** nada cambia más allá del ruido en el total, salvo los frutos secos de la merienda
  (16 % → 6,5 %), que la v11 no menciona. En C3, lácteos y frutos secos de la merienda cambian
  por caso. Dos indicadores bajan sin ser concluyentes:
  - condimentos en C3, de 88,9 % a 50 % (IC −66,8 a +2,9 pp);
  - integrales del plato de OBE, de 85,3 % a 66,7 % (IC −38,3 a +2,3 pp).

  Con N=10 esos indicadores se mueven mucho de una corrida a otra, también sin RAG (ver B').

## 08/12/2026 — T51: plantilla v11 sin RAG (corrida B', atribución)

La v11 con `RAG_ENABLED=false`. Sirve para dos cosas:
- ver si la v11 deja de vaciar los textos cuando no hay fragmentos, que es el fallback
  `unavailable`;
- repetir la atribución del menú sin el sesgo de la B, que había perdido 12 propuestas.

[JSON](2026-12-08-openai-gpt-6-luna-t51-v11-sin-rag.json), US$ 0,22.

### Resumen

- **Válidas: 80 de 80 (100 %),** contra 75 % en la B (+15,6 a +35,5 pp; supera el ruido). En
  C1, de 3 de 10 a 10 de 10. El fallback sin fragmentos ya no rompe la generación.
- **Tiempo y costo:** P95 8,9 s, tokens de entrada 23 219, US$ 0,0028 por intento.
- **Atribución sin sesgo (A' contra B', con `--from`).** Las dos corridas tienen 80 de 80
  válidas, así que la comparación por caso no está sesgada.
  - Con la marca de DA-44, solo cambian las propuestas con citas (0 % → 45 %).
  - Con Newcombe, solo un indicador del menú tiene un intervalo que no contiene el cero:
    integrales del plato de OBE.

| Indicador | B', sin RAG | A', con RAG | IC 95 % de la diferencia (A' − B') | En A y B |
|---|---|---|---|---|
| PA-OBE-05 · integrales (C8) | 40 % | 66,7 % | +2,4 a +46,9 pp | 69,4 % → 85,3 % |
| PA-OBE-01 · integrales (C8) | 65,3 % | 79,2 % | −0,7 a +27,5 pp | 69,2 % → 81,4 % |
| PA-DM2-04 · integrales (C2) | 85,5 % | 92,8 % | −3,5 a +18,2 pp | 83,3 % → 95,9 % |
| PA-HTA-02, condimentos (C3) | 30 % | 50 % | −20,2 a +52,6 pp | 55,6 % → 88,9 % |
| PA-OBE-02 · con carnes rojas (C8) | 2,5 % | 14,3 % | −1,1 a +25,5 pp | 4,8 % → 17,3 % |
| PA-GEN-07 · integrales, C1 | 33,9 % | 27,6 % | — | 48,5 % → 22,1 % |
| PA-GEN-05 · descremados | 38,5 % | 40,2 % | −5,2 a +8,5 pp | 41,6 % → 39,1 % |

  La última columna repite la misma comparación con la v10: sin RAG → con RAG. Las direcciones
  coinciden en los dos pares. Eso es lo que sostiene la atribución, más que cada intervalo por
  separado.
- **Costo del RAG con la v11:** +1 162 tokens de entrada (+5 %), US$ 0,0001 por intento y unos
  100 ms de recuperación.

## 09/12/2026 — T51: catálogo con lácteos descremados (cambio 1)

Yogur natural y queso fresco pasan a descremados en 12 recetas comunes y 2 propias de la
nutricionista 1, con el alimento común nuevo *Queso fresco descremado*. Resto, como A'.
- **Frente a:** A'.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-catalogo-1-descremados.json), US$ 0,23.

### Resumen

- **Descremados: de 40,2 % a 66,6 %** (+19,6 a +32,8 pp), supera el ruido en el total y en C1,
  C2, C3, C6 y C8.
- 80 de 80 válidas. C5 (intolerancia a la leche) no recibe leche con lactosa.
- Detalle y veredicto en `decisiones/catalogo-alineado-con-las-pautas.md`.

## 09/12/2026 — T51: integrales sin TACC con un alimento propio (cambio 2)

La nutricionista 1 suma el alimento propio *Galletas de arroz integral* y tres recetas propias
de desayuno y merienda sin TACC.
- **Frente a:** cambio 1.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-catalogo-2-integrales-sin-tacc.json), US$ 0,23.

### Resumen

- **Integrales: de 56,6 % a 68,1 %** (+6,2 a +16,8 pp), supera el ruido; en C1, de 25,8 % a
  44,9 %. PA-CEL-02 se mantiene (98,3 %).
- El alimento propio se usa solo dentro de las recetas propias.
- *Amaranto inflado con yogur y banana* queda en 68 de 80 propuestas: desplaza desayunos con
  huevo en C2 y C6. La causa es el orden de las candidatas (ver la corrida siguiente).
- Desde esta corrida se miden PA-GEN-12 a 16 (validez por aspecto); las anteriores se
  reevaluaron a partir de las propuestas guardadas.

## 09/12/2026 — T51: candidatas en orden alfabético inverso (prueba del sesgo de posición)

Solo cambia el orden de las recetas candidatas: alfabético inverso. Catálogo del cambio 2. Fue
un cambio temporal del código, revertido después de la corrida.
- **Frente a:** cambio 2.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-orden-inverso.json), US$ 0,23.

### Resumen

- **Hay sesgo de posición:** los usos por cuarto alfabético se invierten (desayuno: 142 / 20 /
  20 / 0 → 20 / 19 / 52 / 108), y *Amaranto…* baja de 68 a 10 propuestas.
- **Integrales: de 68,1 % a 54,3 %**, supera el ruido, solo por el orden.
- La validez por aspecto no cambia.

## 09/12/2026 — T51: candidatas ordenadas según el paciente (DA-60)

El backend ordena las recetas candidatas por comida y, dentro de cada una, por las pautas de
las patologías y el objetivo del paciente (y las reglas que moderan), sus preferencias y las
pautas generales, con desempate al azar. Catálogo del cambio 2.
- **Frente a:** cambio 2. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-orden-por-paciente.json), US$ 0,23.

### Resumen

- 80 de 80 válidas, 100 % sin bloqueantes, P95 10,9 s.
- **Superan el ruido:**
  - sin ningún hallazgo en C1, de 0 % a 90 %; en el total, de 76,3 % a 91,3 %;
  - condimentos en C3 (PA-HTA-02), de 40 % a 100 %;
  - descremados, de 71,1 % a 81,5 %;
  - C2 con huevo y con los 8 grupos, de 30 % a 100 %.
- Pescado graso en C2, de 20 % a 40 %, sin superar el ruido. Desayunos completos de OBE, de
  66,7 % a 50 %, sin superar el ruido.
- Recetas distintas, de 61 a 69. Dentro de un paciente, las primeras se repiten.
- La validez por aspecto se mantiene: grasas 100 %, cortes magros 100 %, quesos blandos 99,5 %,
  consumo opcional 0 %.

## 09/12/2026 — T51: recetas con pescado graso (cambio 3)

Dos recetas comunes (caballa con papa y huevo; sardinas con papas) y dos propias de la
nutricionista 1 (quinoa con caballa; caballa al horno con batata), con el orden según el
paciente.
- **Frente a:** orden según el paciente. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-catalogo-3-pescado-graso.json), US$ 0,23.

### Resumen

- 80 de 80 válidas, 100 % sin bloqueantes, P95 10,1 s.
- **Pescado graso en C2: de 40 % a 90 %** (IC de la diferencia +8,2 a +74,6 pp; no pasa la
  marca de DA-44 por el solapamiento de Wilson con N=10).
- Las recetas propias son las elegidas (18 y 10 propuestas, en 6 casos); las comunes, ninguna.
- Nada más cambia más allá del ruido. La validez por aspecto se mantiene.

## 09/12/2026 — T51: la sección de cada fragmento en el prompt (`plan_proposal_v12`)

La v11 con la sección de la guía en el encabezado de cada fragmento, y una regla: no se cita ni
se usa una indicación que la guía limita a un grupo si el contexto no muestra que el paciente
pertenezca a él. Mismo catálogo que el cambio 3. Detalle en `docs/decisiones/evaluacion-del-rag.md`.
- **Frente a:** cambio 3. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-v12-seccion.json), US$ 0,24. Desde esta corrida,
  cada fragmento guarda su sección.

### Resumen

- 79 de 80 válidas (98,8 %). La falla es de C7, sin fragmentos: un `description` vacío.
  P95 10,8 s.
- **La cita de DM2 p. 254 (pacientes con insulina o sulfonilureas) en C2: de 3 de 10 a 0.**
  Las demás citas de C2 se mantienen (10 de 10 propuestas con cita).
- Tokens de entrada: +89 en todos los casos por la regla, y entre +163 y +228 en total en los
  casos con fragmentos. El costo por intento no cambia.
- Ningún indicador cambia más allá del ruido. Bajan dentro del ruido el pescado graso en C2
  (90 % → 60 %) y PA-HTA-02 en almuerzo y cena de C3 (14 % → 0 %).

## 09/12/2026 — T51: condimentos en las recetas de almuerzo y cena (cambio 4)

Una hierba o especia en cada una de las 60 recetas de almuerzo y cena que no tenían: 37
comunes y 23 propias de la nutricionista 1. Plantilla v12. Detalle en
`docs/decisiones/catalogo-alineado-con-las-pautas.md`.
- **Frente a:** v12. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-catalogo-4-condimentos.json), US$ 0,24.

### Resumen

- 80 de 80 válidas, 100 % sin bloqueantes, P95 9,2 s.
- **Almuerzo y cena con condimentos (PA-GEN-16): de 13,6 % a 80,9 %**, más allá del ruido en
  el total y en 7 de los 8 casos (en C2, C4, C5, C6 y C8, 98 % o más).
- C3 queda en 6,5 %: arma almuerzo y cena casi sin recetas (3 de 46 opciones).
- Nada más cambia más allá del ruido. La validez por aspecto se mantiene. Recetas distintas:
  73.

## 09/12/2026 — T51: fruta en el desayuno (`plan_proposal_v13`)

La v12 con una fruta fresca como ítem en cada opción del desayuno que no la tenga (PA-GEN-11,
MAN p. 20), con las excepciones de la fruta de postre. Catálogo del cambio 4. Detalle en
`docs/decisiones/catalogo-alineado-con-las-pautas.md`.
- **Frente a:** cambio 4. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-v13-fruta-desayuno.json), US$ 0,24.

### Resumen

- 80 de 80 válidas, 100 % sin bloqueantes, P95 10,2 s.
- **Fruta en el desayuno: de 65,2 % a 99 %**, más allá del ruido en el total y en 5 casos.
- **C8, desayuno y merienda completos (PA-OBE-06): de 48,3 % a 71,2 %** (no pasa la marca de
  DA-44). La merienda de C8 lleva fruta en 12 de 26 opciones.
- C5 arma con alimentos 10 de 103 opciones (100 % con receta antes), sobre todo meriendas; son
  válidas. Fruta redundante en 6 de 204 desayunos.

## 09/12/2026 — T51: comidas armadas como dice el fragmento (`plan_proposal_v14`, no se adopta)

La v13 con la regla 18 ampliada: si un fragmento dice qué grupos lleva una comida, cada opción
se arma con todos esos grupos, salvo lo optativo. Buscaba la fruta en la merienda de C8 (OBE
p. 33). Detalle en `docs/decisiones/catalogo-alineado-con-las-pautas.md`.
- **Frente a:** v13. **No pasa a ser la corrida anterior:** la v13 sigue vigente.
- [JSON](2026-12-09-openai-gpt-6-luna-t51-v14-comidas-del-fragmento.json), US$ 0,24.

### Resumen

- 80 de 80 válidas, 100 % sin bloqueantes, P95 10,3 s.
- **La merienda de C8 no cambia:** 12 de 27 opciones con fruta. PA-OBE-06 en C8 queda en
  64,8 % (71,2 % antes), dentro del ruido.
- El plato suma proteína dentro del ruido: PA-OBE-05 y PA-DM2-01, de 63,5 % a 74,1 %.
- Nada cambia más allá del ruido.

## 09/12/2026 — T79: consultas de base y de restricciones (`consulta_v2`)

La recuperación consulta también las pautas de una alimentación saludable para todo paciente,
con un cupo propio de 5 fragmentos, y una consulta por cada alergia, intolerancia o rechazo
con el nombre de catálogo. Plantilla v13 y corpus v2 sin cambios. Detalle en
`docs/decisiones/consultas-de-base-de-la-recuperacion.md` (DA-63).
- **Frente a:** v13. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t79-consulta-v2.json), US$ 0,26.
- **Hipótesis, escrita antes de correr:** C4 a C7 pasan a `ok` con citas, y C1 a C3 y C8 no
  empeoran.

### Resumen

- 80 de 80 válidas, 100 % sin bloqueantes, P95 8,9 s.
- **Recuperación `ok` en 80 de 80 (40 antes):** C4 a C7, sin patología ni bajar de peso,
  quedaban en `empty`. Ahora reciben 10 fragmentos.
- **Propuestas con citas, de 34 a 64 de 80:** C5, C6 y C7 pasan de 0 a 8, 6 y 9 de 10, más
  allá del ruido. C4 (alergia al huevo, masa muscular) llega a 3 de 10, dentro del ruido.
  C1 a C3 y C8 quedan igual o suben (C8, de 6 a 8).
- Ningún indicador de validez ni de las pautas cambia más allá del ruido.
- La recuperación pasa de 80 a 142 ms de P95, con las 4 consultas de base más. El tiempo
  total no sube.
- **Veredicto:** se cumple la hipótesis, salvo las citas de C4, que quedan bajas. Se adopta.

## 10/12/2026 — T79: objetivos múltiples, poblaciones y corpus v3 (`consulta_v3`)

El paciente lleva varias categorías de objetivo y la población (franja de edad y embarazo o
lactancia), calculada por el backend sin fechas. La recuperación suma una consulta por
población y por objetivo. El corpus v3 suma las guías de embarazo, lactancia y personas
mayores. Plantilla v13 sin cambios. Casos nuevos C9 a C12. Detalle en
`docs/decisiones/objetivos-multiples-y-poblacion-del-paciente.md` (DA-64) y
`docs/decisiones/composicion-del-corpus-v3.md` (DA-65).
- **Frente a:** `consulta_v2`, en C1 a C8. C9 a C12 quedan como línea de base. Pasa a ser la
  corrida anterior del próximo cambio.
- [JSON](2026-12-09-openai-gpt-6-luna-t79-poblaciones-corpus-v3.json), US$ 0,39.
- **Hipótesis, escrita antes de correr:** C1 a C8 no empeoran, y C9 a C11 recuperan y citan
  la guía de su población.
- C3 (67 años) y C7 (12 años) también cambian de consulta: suman la de persona mayor y la de
  adolescente.

### Resumen

- 120 de 120 válidas, 100 % sin bloqueantes (IC 97–100 %), P95 9,6 s. Recuperación `ok` en
  120 de 120, con 186 ms de P95.
- **Las guías de población llegan y se citan:**

  | Caso | Población | Fragmentos de su guía (media) | Citas a su guía (10 propuestas) | Con citas |
  |---|---|---|---|---|
  | C9 | persona mayor | 3 (doc. 19) | 4 | 7 de 10 |
  | C10 | embarazo | 5 (docs. 17 y 18) | 30 | 10 de 10 |
  | C11 | lactancia | 2 (doc. 18L) | 17 | 10 de 10 |
  | C12 | adolescente, deporte | — (sin guía propia) | — | 5 de 10 |
  | C3 | persona mayor | 3 (doc. 19) | 1 | 10 de 10 |

- C1 a C8: ningún indicador cambia más allá del ruido. Propuestas con citas de 80 % a 72,5 %
  (IC de la diferencia −20,4 a +5,7 pp). Sin ningún hallazgo, de 93,8 % a 92,5 %. Ningún caso
  cambia más allá del ruido.
- C9 a C11 salen sin ningún hallazgo. C12 tiene 1 advertencia de composición en 10
  propuestas: el 12,5 % de sus opciones armadas quedan incompletas (4,1 % en C3, 0 % en el
  resto).
- La guía de lactancia trae menos fragmentos que las otras, como en la calibración.
- **Veredicto:** se cumple la hipótesis. Se adopta. La adecuación de los planes a cada
  población no tiene pautas T57: la juzga la nutricionista en T65.

## 17/12/2026 — T83: usar la bibliografía en los textos (`plan_proposal_v15`)

La v13 con la regla 6 ampliada: si hay un fragmento pertinente, las recomendaciones contextuales
incluyen al menos una recomendación de alimentación citada, primero de la guía propia del
paciente. Corpus v3 y `consulta_v3` sin cambios. Hipótesis, escrita antes de correr, y lectura de
las citas en `docs/decisiones/uso-de-la-bibliografia-y-lenguaje-de-los-textos.md`.
- **Frente a:** `t79-poblaciones-corpus-v3`.
- [JSON](2026-12-17-openai-gpt-6-luna-t83-v15-bibliografia.json), US$ 0,39.

### Resumen

- 120 de 120 válidas, 119 sin bloqueantes (un texto libre en C9), P95 12,8 s.
- **Planes sin citas: de 30 a 3 de 120,** más allá del ruido. C8, de 4 a 0 de 10, y los 10 citan
  OBE.
- Citas que el texto no recoge: de unas 71 de 228 a unas 28 de 304.
- 2 de 304 citas tienen un respaldo que no alcanza (C5 #10 y C10 #10).
- Ningún indicador empeora más allá del ruido. Los condimentos en almuerzo y cena de C3 suben de
  12,5 % a 45 %.
- Lenguaje de sistema en 57 de 120 planes y "la guía" en 20: no cambian.
- **Veredicto:** se adopta, con esas dos citas como excepción.

## 17/12/2026 — T83: lenguaje de los textos (`plan_proposal_v16`)

La v15 con las reglas 8 y 9 cambiadas: los textos no nombran el contexto, el catálogo, el registro
ni la bibliografía. Hipótesis y lectura de las citas en la misma ficha (DA-66).
- **Frente a:** `t83-v15-bibliografia`. Pasa a ser la corrida anterior del próximo cambio.
- [JSON](2026-12-17-openai-gpt-6-luna-t83-v16-lenguaje.json), US$ 0,39.
- Repetición de C3, N=10 por plantilla: [v15](2026-12-17-openai-gpt-6-luna-t83-c3-v15.json) y
  [v16](2026-12-17-openai-gpt-6-luna-t83-c3-v16.json), US$ 0,05 en total.

### Resumen

- 120 de 120 válidas, 119 sin bloqueantes (un texto libre en C1), 93,3 % sin ningún hallazgo, P95
  11,3 s.
- **Lenguaje de sistema: de 57 a 0 de 120 planes. "La guía": de 20 a 0.**
- Planes sin citas: 2 de 120. Una de 326 citas con un respaldo que no alcanza (C10 #5).
- Condimentos en almuerzo y cena de C3: de 45 % a 8 %, más allá del ruido. En la repetición dan
  31 % con la v15 y 29 % con la v16: es variación entre planes.
- Frente a la v13 (`t79-poblaciones-corpus-v3`), lo único que supera el ruido en el total es
  propuestas con citas, de 75 % a 98,3 %. Por caso, C11 sube opciones con receta de 91,7 % a 100 %.
- **Veredicto:** se adopta.

## 23/12/2026 — T86: corpus v4, umbral 0,87 y `consulta_v5`

Seis fuentes nuevas para masa muscular, deporte, adolescencia, bajo peso y lactosa. Tres corridas con N=10
sobre C1 a C12 y `plan_proposal_v16`: la primera cambia solo el corpus y las consultas (`consulta_v4`); la
segunda, solo el umbral de similitud; la tercera, las consultas de lo que no tiene guía (`consulta_v5`). El análisis completo está en DA-71
([`composicion-del-corpus-v4.md`](../decisiones/composicion-del-corpus-v4.md)).

| Indicador | T83 v16 (corpus v3) | Corpus v4, 0,88 | Corpus v4, 0,87 |
|---|---|---|---|
| Sin bloqueantes | 119 de 120 | 120 | 120 |
| Sin ningún hallazgo | 93,3 % | 90 % | 93,3 % |
| Citan su guía nueva: C4 · C5 · C7 · C9 · C12 | 0 · 0 · 0 · 0 · 0 | 0 · 10 · 8 · 0 · 10 | 10 · 10 · 10 · 2 · 10 |
| Con recomendación específica: C4 · C5 · C7 · C9 · C12 | 0 · 0 · 0 · 0 · 0 | 0 · 1 · 1 · 0 · 4 | 10 · 5 · 0 · 2 · 3 |
| Cantidades o suplementos en los textos | 0 | 0 | 0 |
| P95 | 11,3 s | 10,3 s | 10,6 s |

- Ningún indicador empeora más allá del ruido.
- En C9 se cuenta la guía de bajo peso en mayores. La de lactosa la citan 10 con 0,88 y ninguno con 0,87.
- [JSON con 0,88](2026-12-23-openai-gpt-6-luna-t86-corpus-v4.json) y
  [JSON con 0,87](2026-12-23-openai-gpt-6-luna-t86-corpus-v4-umbral-087.json), US$ 0,39 cada una.

**Lo que se integró primero:** 0,87, sin las guías de Chile (adolescencia) ni del NHS (subir de peso). Se volvieron a
medir C7 y C12 ([JSON](2026-12-23-openai-gpt-6-luna-t86-integrado-c7-c12.json), US$ 0,07): 19 de 20 válidas, sin
bloqueantes. C12 sigue citando la guía de deporte en 10 de 10, pero pasa de 3 a 0 recomendaciones
específicas, porque las consultas de adolescente ocupan con páginas generales los lugares que tenía esa
guía. C7 vuelve a citar el Manual.

**Tercera corrida, `consulta_v5` (adoptada, vigente):** una población u objetivo sin guía propia no suma
consultas. N=10 sobre C1 a C12 ([JSON](2026-12-23-openai-gpt-6-luna-t86-consulta-v5.json), US$ 0,39). C12 pasa de 0 a
10 recomendaciones específicas. 120 de 120 válidas y sin bloqueantes, 90,8 % sin ningún hallazgo, P95 11,6 s.
Los demás casos, salvo C7, reciben las mismas páginas que antes.

## 23/12/2026 — T84: al menos 3 opciones por comida (`plan_proposal_v17`)

N=10 sobre C1 a C12, con el corpus v4 y `consulta_v5`. Cambia solo la plantilla. El análisis está en DA-72
([`avisos-de-variedad-del-plan.md`](../decisiones/avisos-de-variedad-del-plan.md)).

| Indicador | T86 (v16) | T84 (v17) | Supera el ruido |
|---|---|---|---|
| Válidas · sin bloqueantes | 120 · 120 | 120 · 120 | No |
| Comidas con menos de 3 opciones | 51,5 % | 0 % | Sí |
| Planes con recetas repetidas | 6 | 2 | No |
| Armadas incompletas | 5,7 % | 5,3 % | No |
| Opciones con receta | 86,9 % | 92,1 % | Sí |
| Propuestas con citas | 99,2 % | 100 % | No |
| P95 | 11,6 s | 12,3 s | — |

- **"Sin ningún hallazgo" cambia de significado:** desde esta corrida cuenta también receta repetida, opción
  idéntica y pocas opciones (R-07 a R-09). T84 da 110 de 120. T86 dio 109 sin esas reglas y daría 36 con ellas,
  así que la fila que imprime `--compare` contra una corrida anterior no sirve.
- **Por caso, más allá del ruido:** C7 baja de 92,3 % a 60 % de desayunos con lácteos. C3 sube de 47 % a 75 % de
  opciones con receta y de 16 % a 50 % de almuerzos y cenas con condimentos.
- [JSON](2026-12-23-openai-gpt-6-luna-t84-v17-minimo-de-opciones.json), US$ 0,40.
- **Veredicto:** se adopta.

### C7 repetido: ¿la baja de lácteos es variación?

30 planes con la v16 y 30 con la v17, a la vez, con un segundo servicio de IA en `AI_PLAN_TEMPLATE=plan_proposal_v16`.

| Desayuno de C7 | v16 | v17 |
|---|---|---|
| Opciones con lácteos | 72 de 76 (94,7 %) | 67 de 90 (74,4 %) |
| Opciones con lácteos por plan | 2,40 | 2,23 |
| Planes sin ninguna | 0 | 0 |

- **No es variación:** la proporción baja con la v17 (p < 0,001, por plan). La cantidad por plan no cambia de forma
  clara (p = 0,39). El detalle está en DA-72.
- JSON: [v16](2026-12-23-openai-gpt-6-luna-t84-c7-v16.json) y [v17](2026-12-23-openai-gpt-6-luna-t84-c7-v17.json),
  US$ 0,20. Cada uno une tres procesos de N=10. No sirven como referencia para otro cambio: son un solo caso.

**Para comparar el próximo cambio:** `t77-definitiva-franja-1`, que repite esta configuración.

## 23/12/2026 — T77: medición definitiva de RNF-14 y del 95 %

Cierra las dos metas que la Tabla 7 del IA2 dejó para el Incremento 4. Tres corridas de la misma configuración, sin
cambios entre ellas, en dos franjas horarias: el tiempo depende del proveedor y cambia con el día y la hora.

**Veredicto: se cumplen las dos metas en las tres corridas**, en local y con las condiciones de abajo.

- **RNF-14:** P95 de 10,9 a 11,4 s, contra una meta de 15 s. Ninguna de las 359 propuestas válidas pasó los 15 s.
- **95 % sin bloqueantes:** 359 de 360 intentos (99,7 %, IC 98,4 a 100 %). El que falta es un timeout del proveedor.

### Condiciones y criterios, escritos antes de medir

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → OpenAI, en el stack local (Docker Desktop, Windows), de a una generación |
| Código | `development` después de T84: `nutria-backend` `a1508e9`, `nutria-ia` `e7c7585`, `nutria-frontend` `f7b4e8f` |
| Proveedor | GPT-6 Luna, razonamiento `low` |
| Plantilla | `plan_proposal_v17` |
| RAG | Activo: corpus v4 (1773 fragmentos), `consulta_v5`, umbral 0,87 |
| Casos | C1 a C12, N=10 por corrida, en round-robin, con la nutricionista 1 y sus recetas y alimentos propios |

- **RNF-14 se cumple** si el P95 del tiempo total es de 15 s o menos en cada una de las dos corridas, en C1 a C12 y en
  C1 a C8.
- **El 95 % se cumple** si al menos el 95 % de los intentos termina en una propuesta sin bloqueantes en cada corrida, en
  C1 a C12 y en C1 a C5, que son las condiciones que nombra la Tabla 7 (celiaquía, diabetes, hipertensión, alergia e
  intolerancia). Una falla cuenta en contra.
- Ninguna corrida se descarta por su resultado. Si una se corta por una causa externa, se repite y se anota.
- La franja 1 pasa a ser la corrida anterior del próximo cambio, sea cual sea su resultado.

**Cambio después de la primera corrida:** la segunda iba a empezar a las 19:15, en otra franja. Se corrió enseguida de la
primera, a pedido de quien inició la sesión y con el resultado de la primera a la vista. Los criterios no cambian, pero
esas dos corridas son de la misma franja: no muestran cuánto varía el tiempo con la hora. Por eso se sumó una tercera, en
la franja prevista (19:15), decidida antes de conocer el resultado de la segunda. Cada meta se tiene que cumplir en las tres.

### Resultados

| | Franja 1 | Corrida 2 | Franja 2 | Las tres |
|---|---|---|---|---|
| Hora | 14:45 a 15:03 | 15:04 a 15:22 | 19:16 a 19:34 | |
| Archivo | [JSON](2026-12-23-openai-gpt-6-luna-t77-definitiva-franja-1.json) | [JSON](2026-12-23-openai-gpt-6-luna-t77-definitiva-corrida-2.json) | [JSON](2026-12-23-openai-gpt-6-luna-t77-definitiva-franja-2.json) | |
| Válidas | 119 de 120 | 120 de 120 | 120 de 120 | 359 de 360 |
| Total P50 | 9,0 s | 8,8 s | 9,1 s | 9,0 s |
| **Total P95, C1 a C12** (meta ≤ 15 s) | **11,4 s** | **10,9 s** | **11,2 s** | **11,3 s** |
| **Total P95, C1 a C8** | **11,4 s** | **10,6 s** | **10,6 s** | **10,9 s** |
| Total máximo, entre las válidas | 13,0 s | 12,6 s | 13,1 s | 13,1 s |
| Overhead P95, con la recuperación | 0,4 s | 0,3 s | 0,4 s | 0,4 s |
| **Sin bloqueantes, C1 a C12** (meta ≥ 95 %) | **99,2 %** | **100 %** | **100 %** | **99,7 %** |
| **Sin bloqueantes, C1 a C5** | **100 %** (50 de 50) | **100 %** (50 de 50) | **100 %** (50 de 50) | **100 %** (150 de 150) |
| Sin ningún hallazgo, sobre las válidas | 91,6 % | 88,3 % | 90,8 % | 90,3 % |
| Armadas incompletas | 2,9 % | 8 % | 4,7 % | |
| Opciones con receta | 88 % | 90,4 % | 88,3 % | |
| Propuestas con citas | 100 % | 100 % | 98,3 % | 99,4 % |
| Tokens de entrada / salida (media) | 27 592 / 1 172 | 27 571 / 1 181 | 27 571 / 1 187 | |
| Costo por generación · de la corrida | US$ 0,0033 · 0,40 | US$ 0,0033 · 0,40 | US$ 0,0034 · 0,40 | US$ 0,0033 · 1,20 |

- **Entre la tarde y la noche no hay una diferencia visible:** el P95 de las 19:16 queda entre los dos de la tarde. Entre
  corridas de la misma configuración, ese día, el P95 fue de 10,9 a 12,3 s, contando T84 (12:57 a 13:16).

- **La única falla** es un `provider_timeout` en C9 (franja 1, vuelta 6): OpenAI no respondió dentro de los 25 s. Ninguna
  propuesta tuvo un bloqueante. El P95 se calcula sobre las válidas; con esa espera incluida, también da 11,4 s.
- **El ruido entre corridas iguales:** la franja 1 y T84 tienen la misma configuración, y aun así "Opciones con receta"
  baja de 92,1 % a 88 %, más allá del criterio de Wilson. Las opciones de una misma propuesta no son independientes, así
  que una diferencia de unos 4 puntos en un indicador por opción no alcanza para atribuirla a un cambio.

### Por qué el IA3 dice que la meta ya se cumplía

El IA3 informa que se adoptó la plantilla v2 y que la meta se cumplía con un P95 de 11,1 s. Ese número existe, pero no
era el de la configuración en uso:

| Plantilla | Fecha | P95 | Generaciones por corrida | Situación |
|---|---|---|---|---|
| v1 | 01/11 | 16,4 a 20,1 s, en cuatro corridas | 21 | Vigente al cierre del Incremento 3: no cumplía |
| v2 | 01/11 | 13,9 y 11,1 s | 21 | Pendiente de revisión profesional (DA-12). Nunca fue la vigente |
| v3 | 07/11 y 09/11 | 16,7 a 17,4 s, en tres corridas | 21 | Vigente desde DA-39: no cumplía |
| v4 | 09/11 | 15,5 s | 21 | No cumplía |
| v4 | 13/11 | 11,6 y 11,7 s | 70 y 80 | La misma plantilla, cuatro días después |
| v9 | 14/11 a 05/12 | 9,7 a 12,3 s | 80 | Cumplía |
| v16 | 17/12 a 23/12 | 10,3 a 11,6 s | 120 | Cumplía, con RAG |
| v17 | 23/12 | 12,3 s (T84), y las de esta sección | 120 | Vigente |

La baja de noviembre no se puede atribuir a la plantilla: la v4 pasó de 15,5 a 11,7 s sin cambiar. Las corridas de 21
generaciones, además, son poco firmes, porque su P95 es el segundo valor más alto.

### Ítems modificados por el profesional (T72)

Sin datos suficientes. La consulta de DA-62 devuelve un solo plan generado por la IA y aprobado, con 2 de 23 ítems
modificados, en la cuenta de los casos de prueba. No representa el trabajo de una nutricionista. En staging tampoco hay
registros: su versión es del 16/11, anterior a T72.

### Limitaciones

- En local, de a una generación, con casos ficticios y sin contar el navegador.
- Todas las corridas son del mismo día. No muestran cómo cambia el tiempo entre días.
- **Staging** se midió aparte, el 24/12, en la [sección de T78](#24122026--t78-medición-en-staging).
- "Sin bloqueantes" mide las reglas cargadas, que esperan la revisión de la nutricionista (T65).
- Si T65 o T80 (diabetes tipo 1 y 2) cambian la generación, hay que repetir la medición.

**Para comparar el próximo cambio:** `t77-definitiva-franja-1`.

## 24/12/2026 — T78: medición en staging

La misma configuración de T77, medida en la VM de staging después del pase del Incremento 4.
**Veredicto: se cumplen las dos metas**, y ningún indicador general de validez cambia más que el ruido.

- **RNF-14:** P95 de 12,4 s, contra una meta de 15 s. Una sola generación la pasó (C1, vuelta 3: 15,8 s, de los que
  15,3 son del proveedor).
- **95 % sin bloqueantes:** 120 de 120 intentos (IC 96,9 a 100 %).

| | |
|---|---|
| Recorrido | Script → backend → `nutria-ia` → OpenAI, dentro de la VM (OCI ARM, 2 OCPU, 12 GB), de a una generación. Sin contar el navegador ni HTTPS |
| Código | `staging`: `nutria-backend` `035bac9`, `nutria-ia` `875dd43` |
| Configuración | GPT-6 Luna `low`, `plan_proposal_v17`, corpus v4, casos C1 a C12, N=10: la de T77 |
| Hora | 16:44 a 17:04 |
| Archivo | [JSON](2026-12-24-openai-gpt-6-luna-t78-staging.json) |

| | Local (T77, franja 1) | Staging |
|---|---|---|
| Válidas | 119 de 120 | 120 de 120 |
| Total P50 | 9,0 s | 10,0 s |
| **Total P95, C1 a C12** (meta ≤ 15 s) | 11,4 s | **12,4 s** |
| **Total P95, C1 a C8** | 11,4 s | **12,3 s** |
| Total máximo, entre las válidas | 13,0 s | 15,8 s |
| Overhead P95, con la recuperación | 0,4 s | 0,6 s |
| Recuperación P95 | 177 ms | 425 ms |
| **Sin bloqueantes, C1 a C12** (meta ≥ 95 %) | 99,2 % | **100 %** |
| **Sin bloqueantes, C1 a C5** | 100 % (50 de 50) | **100 %** (50 de 50) |
| Sin ningún hallazgo, sobre las válidas | 91,6 % | 90 % |
| Recuperación `ok` | 120 de 120 | 120 de 120 |
| Propuestas con citas | 100 % | 100 % |
| Costo por generación · de la corrida | US$ 0,0033 · 0,40 | US$ 0,0034 · 0,40 |

- **La VM agrega unos 0,2 s,** la mayor parte en la recuperación. El resto de la diferencia es del proveedor.
- **Único cambio que supera el ruido:** en C10, "Opciones con receta" pasa de 93,3 a 100 %.
- Es una sola corrida, de una tarde. No muestra cómo cambia el tiempo entre días ni con varios usuarios a la vez.

## 26/12/2026 — T96: notas del modelo y relleno en los textos

Sin corrida nueva: todo sale de textos ya guardados. **Veredicto: las notas conocidas dejan de llegar al
paciente. El relleno se concentra en las recomendaciones temáticas y en la introducción;** en las contextuales
es marginal.

| | |
|---|---|
| Mediciones | Los JSON de esta carpeta: 2.615 propuestas, con el diagnóstico y las recomendaciones contextuales (solo las 104 del benchmark DA-12 traen los seis textos) |
| Respuestas crudas | `ai_generation.raw_response` de la base local, con los seis textos sin limpiar: 1.207 planes (v13 a v17). No están en el repo y se pierden con `db:reset` |
| Código | `nutria-ia`, rama `T96-LimpiarTextosDelPlan`, `app/services/citation_marks.py` |

### Notas del modelo

Propuestas con alguna nota o código que la limpieza de T51 dejaba pasar, y con la de T96:

| Textos | Propuestas | Con T51 | Con T96 |
|---|---|---|---|
| Mediciones, todas | 2.615 | 29 | 2 |
| Respuestas crudas, v15 | 130 | 1 | 0 |
| Respuestas crudas, v16 | 548 | 15 | 1 |
| Respuestas crudas, v17 | 525 | 3 | 1 |

- **Se van:** "[sic]", "[Oops]", "[no]", "[REMOVE]", "[Not allowed?]", "[No incluir esta marca en el texto final]",
  "〔〕", "(No debe incluir citas textuales aquí.)", "(F4.4-5; F1.3-5; F2.3)", "F1.2 y F1.3" y "F5.3, F5.4 y F5.5
  respaldan estas elecciones.".
- **Quedan, a propósito, los códigos dentro de una oración con contenido** (los 2 de la tabla): "F4.1 respalda
  prestar atención al calcio y la vitamina D". Borrar la oración quitaría una recomendación. Los corrige el
  profesional en el editor.
- **Quedan las oraciones enteras entre corchetes**, que son del plan: "[La reducción de sodio contribuye al control
  de la hipertensión.]".
- Cuando un código hacía de etiqueta ("F1.5: incluí frutas"), la recomendación queda y empieza en minúscula. Pasó
  en 1 plan (T78, C3).
- Se leyó cada texto que cambia: ninguno pierde una recomendación.

### Relleno

Sobre las 523 respuestas crudas de la v17 de los 12 casos, entre 40 y 71 por paciente.

**Repetición entre pacientes distintos.** Porcentaje de oraciones con otra igual o parecida (60 % de las palabras
en común) en el plan de otro paciente. Lo que se repite entre planes del mismo paciente no cuenta.

| Texto | Oraciones | Igual, en 2 o más | Parecida, en 2 o más | En 4 o más | En 8 o más |
|---|---|---|---|---|---|
| Diagnóstico situacional | 1.503 | 4,1 % | 30,3 % | 9,0 % | 3,7 % |
| Introducción | 702 | 21,7 % | 67,1 % | **47,0 %** | 15,4 % |
| Objetivos | 528 | 0,4 % | 35,4 % | 12,5 % | 0,2 % |
| Recomendaciones generales | 1.038 | 11,9 % | 33,9 % | 15,5 % | 5,2 % |
| Recomendaciones contextuales | 1.383 | 2,0 % | 19,2 % | 5,4 % | 0,0 % |
| Recomendaciones temáticas | 940 | 1,4 % | 21,1 % | 2,7 % | 0,0 % |

**¿Serviría para cualquiera?** Lectura de 100 oraciones al azar de cada recomendación, con el intervalo del 95 %:

| Recomendaciones | Propia del paciente | Pauta general | Sin contenido |
|---|---|---|---|
| Generales | 22 % (15 a 31) | 67 % (57 a 75) | 11 % (6 a 19) |
| Contextuales | 55 % (45 a 64) | 43 % (34 a 53) | 2 % (1 a 7) |
| Temáticas | 42 % (33 a 52) | 26 % (18 a 35) | **32 % (24 a 42)** |

- **Propia del paciente:** nombra su condición, rutina, equipo o preferencia. "Como no te gustan las legumbres,
  estas opciones no las incluyen."
- **Pauta general:** vale para cualquiera, pero dice algo que se puede hacer. "Priorizá el agua como bebida." No es
  relleno en las generales, que son para eso.
- **Sin contenido:** describe el plan o manda a elegir. "Las opciones combinan alimentos frescos y preparaciones
  variadas." "Elegí una opción de cada comida." "Podés alternar las opciones según tu rutina."

**Qué se ve:**
- **La introducción es casi una fórmula:** "Te propongo opciones intercambiables para tus comidas habituales…"
  aparece, con variantes, en 10 de los 12 pacientes.
- **Las temáticas casi no repiten palabras, pero un tercio no dice nada:** cuentan lo que el paciente ya ve en las
  opciones. La medida de repetición sola no lo muestra.
- **El 43 % de las contextuales son pautas generales,** aunque la sección es para lo propio del paciente. "En
  desayunos y meriendas, podés sumar frutas y cereales integrales."
- **Dentro de un plan no hay consejos casi iguales entre las tres recomendaciones,** pero el agua aparece en dos o
  más secciones en 87 de 523 planes (17 %).
- **El diagnóstico se repite porque los casos comparten datos** (equipamiento, horarios). No es relleno.

**Recomendación:** ajustar la plantilla junto con T80, T89 y T97, antes de T99, con dos cambios: que las temáticas no
describan las opciones, y que las contextuales partan de un dato del paciente. La introducción molesta menos: es
corta, y cada paciente lee solo la suya.

**Límites:**
- La clasificación la hizo el asistente, con una sola lectura y sin ver el caso de cada oración. Falta la mirada de una
  nutricionista.
- Son 12 pacientes ficticios con muchos planes cada uno: las oraciones no son independientes y los intervalos son
  optimistas.

**Otro defecto encontrado, y corregido en la misma limpieza:** "Tratà" en lugar de "Tratá" en 57 de 525 planes de la
v17 (11 %): 55 en los seis textos y 2 en las indicaciones de una comida. T83 lo había visto en 5 de 120, mirando solo
dos textos. Es la única palabra con ese error. Con T96, 0.

No viene de los fragmentos: "Tratà" no está en ninguno de los 1.773 del corpus v4, ni en los que recibió cada plan, ni en
las plantillas. Ya aparecía sin RAG, en 3 de las 104 propuestas del benchmark DA-12 (GPT-6 Luna, v1 y v2). Es un error
del modelo, que en otros planes escribe bien "Tratá".

## Cómo comparar

Para que una corrida nueva sea comparable con estas:

- Mismo `N`, mismos casos, mismo modelo, mismo razonamiento y la misma plantilla, o la
  diferencia anotada en las condiciones.
- **N=10, y un cambio por corrida** (T58). Cada card que cambia la generación (T55, T56, T59,
  T60, T61, T62 y el RAG) se mide sola, contra la corrida anterior, no contra la línea de base
  original. Así cada diferencia en los indicadores de validez se atribuye a un solo cambio.
- Una sección nueva en este archivo con la misma tabla de condiciones, el resumen por
  proveedor y las tablas que imprime el script, más el JSON en esta carpeta.
- **Con RAG:** el tiempo total va a sumar la recuperación antes de la llamada, y el
  overhead es la columna que lo muestra. Comparar también con las
  [muestras sin RAG](../muestras-de-generacion/README.md).
- **Con las reglas de T35 cargadas:** el porcentaje sin bloqueantes pasa a medir las
  patologías. No mezclar ese número con el de esta corrida.
