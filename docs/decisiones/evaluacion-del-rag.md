# Evaluación del RAG: hipótesis, resultados y decisión

**Fecha:** 08/12/2026
**Tarea relacionada:** T51
**Cierre de la tarea:** [`../cierre-t51.md`](../cierre-t51.md)
**Actualizada por:** T96 (26/12/2026), la limpieza de los textos (ver "Pendientes")

## Contexto

T49 y T50 dejaron el RAG funcionando en local: plantilla `plan_proposal_v10`, recuperación
sobre el corpus-v2 (1.583 fragmentos), citas validadas y traza en `ai_generation.retrieval` y
`plan_citation` (DA-55). Falta saber si mejora las propuestas, cuánto cuesta en tiempo y en
tokens, y decidir si queda activo o recortado al uso que demostró valor.

La medición usa `npm run measure:generation`, que en T51 suma por generación:
- el estado y la duración de la recuperación, y los fragmentos que llegaron;
- las citas del plan, leídas de `plan_citation`, y los dos textos que pueden citar;
- la causa de cada salida inválida: citas, otra o ilegible;
- los textos con marcas de cita entre corchetes;
- el diagnóstico por etapa de cada pauta.

Una generación con `retrieval.status: unavailable` cuenta como falla de la corrida (DA-55,
punto 5). Las comparaciones informan la diferencia sumada sobre los casos en común con su
intervalo de Newcombe, además de la marca de DA-44.

Las corridas son en local, con GPT-6 Luna `low`, C1 a C8 y N=10.

**Referencia sin RAG.** La card fija como referencia la corrida sin RAG que deje T80, porque
T80 separa la diabetes en tipo 1 y tipo 2 y cambia C2. T80 todavía no está hecha. Por eso se
mide contra la corrida sin RAG vigente, la de **T56** (05/12/2026, plantilla v9, DA-52). Cuando
entre T80, se repiten la corrida sin RAG y la comparación de producto. La comparación de
atribución (v10 con y sin RAG) no depende de T80.

Hay dos comparaciones:
- **Producto:** v9 sin RAG (T56) contra v10 con RAG.
- **Atribución:** v10 con RAG contra v10 con `RAG_ENABLED=false`, solo para el menú. Sin
  fragmentos, la v10 no permite afirmaciones clínicas en los textos (regla 6).

El control con fragmentos al azar queda fuera. Se agrega si la atribución queda ambigua.

## Hipótesis (antes de medir)

**Qué se espera que mueva el RAG.** Las pautas que DA-41 deja al RAG (descremados e
integrales), las que empeoraron sin RAG (condimentos en reemplazo de la sal en C3, desayuno de
OBE, integrales del plato de OBE) y el plato de DM2.

**Cómo se cuentan:**
- Las de nivel plan, sobre las propuestas.
- Las de nivel opción, sobre las opciones agrupadas.
- Los indicadores de alimentos (descremados, integrales), sobre los ítems de ese grupo.

Las definiciones están en `nutria-backend/scripts/adequacy-guidelines.js` y en
`docs/pautas-de-adecuacion.md`.

**Dónde está cada pauta en el corpus.** Página del PDF, que es como llegan los fragmentos:

| Documento | Pautas |
|---|---|
| GAPA (01) | p. 26: GEN-01 a GEN-04. p. 27: GEN-05 a GEN-08. |
| MAN (02) | pp. 19 a 22: GEN-09 a GEN-11. p. 81: CEL-02. |
| DM2 (08) | pp. 248 a 253. |
| HTA (09) | p. 14. |
| OBE (12) | pp. 25 y 30 a 33. |
| CEL (13) | pp. 43 y 44. |
| ALG (14) | p. 7. |

| Caso | Pauta e indicador | Nivel | T56 (sin RAG) | Qué debería pasar con RAG |
|---|---|---|---|---|
| C1 Celiaquía | PA-CEL-02, hidrato sin gluten | Opción | 93,2 % (151/162) | Se mantiene: ya es alta |
| C1 | PA-GEN-05 · descremados | Ítems | 49,1 % (27/55) | Sube si llega GAPA p. 27 |
| C1 | PA-GEN-07 · integrales | Ítems | 34,8 % (47/135) | Sube si llega GAPA p. 27 |
| C2 Diabetes | PA-DM2-01, plato completo | Opción | 63 % (29/46) | Sube: DM2 p. 248 debería llegar casi siempre |
| C2 | PA-DM2-04 · integrales | Ítems | 77,8 % (56/72) | Se mantiene o sube |
| C2 | PA-DM2-05 · pescado graso | Plan | 20 % (2/10) | Sube con DM2 p. 252 |
| C2 | PA-GEN-05 · descremados | Ítems | 31,3 % (15/48) | Sube si llega GAPA p. 27 |
| C3 Hipertensión | PA-HTA-02 | Plan | 30 % (3/10) | Sube con HTA p. 14 |
| C3 | PA-HTA-02 · almuerzo y cena | Opción | 0 % (0/46) | Sube: es la hipótesis más directa |
| C3 | PA-GEN-05 · descremados | Ítems | 28,6 % (12/42) | Sube: HTA p. 14 los repite |
| C3 | PA-GEN-07 · integrales | Ítems | 45,5 % (25/55) | Sube: HTA p. 14 los repite |
| C4 a C7 | PA-GEN-05 · descremados | Ítems | 36 %, 3,3 %, 34,1 % y 37 % | Sube si llega GAPA p. 27. C5 casi no se mueve: la Leche deslactosada no está en la lista de descremados (CM-05) |
| C4 a C7 | PA-GEN-07 · integrales | Ítems | 55,6 %, 74,8 %, 49,6 % y 60 % | Sube si llega GAPA p. 27 |
| C8 Bajar de peso | PA-OBE-01 · integrales | Ítems | 59 % (49/83) | Sube con OBE p. 25 |
| C8 | PA-OBE-05, plato | Opción | 72,7 % (32/44) | Sube con OBE p. 33 |
| C8 | PA-OBE-05 · integrales | Ítems | 48,7 % (19/39) | Sube con OBE p. 33 |
| C8 | PA-OBE-06, desayuno y merienda | Opción | 43,2 % (19/44) | Sube con OBE p. 33 |
| C8 | PA-OBE-02 · con carnes rojas | Opción | 4,5 % (2/44) | Se mantiene baja |
| C8 | PA-OBE-07 · con consumo opcional | Opción | 0 % (0/88) | Se mantiene en 0 |

En los textos, la hipótesis es que el diagnóstico situacional y las recomendaciones contextuales
traigan afirmaciones clínicas citadas. En T56 no las hay, porque la v9 las prohíbe.

Riesgos de la hipótesis, vistos en la calibración (DA-58) y en la prueba de humo:
- La recuperación trae un solo fragmento general por propuesta (`k_general = 1`), y en la
  calibración las pautas GEN llegaron 10 de 22 veces. Si GAPA p. 27 casi no llega, descremados
  e integrales no tienen con qué moverse, y la falla es de recuperación, no de uso.
- En la prueba de humo, C3 dejó la marca `[citation]` dentro de los textos, algo que la v10
  prohíbe y que terminaría en el plan del paciente. La medición la cuenta aparte.

**Cómo se lee el diagnóstico por etapa:**
- **Recuperación:** en qué % de las propuestas llegó un fragmento de la página de la pauta.
- **Uso:** el cumplimiento de la pauta cuando llegó su fragmento frente a cuando no llegó.
  Dentro de un caso no es un experimento: la consulta es la misma, y lo que cambia es qué
  fragmentos pasan el umbral.
- **Cita:** si alguna cita es de esa página. Es una aproximación por página, no por oración.
- **Fidelidad:** si la cita respalda lo que dice el texto. Se revisa a mano (riesgo 18).

No se concluye nada a partir de una o dos propuestas de diferencia: vale la diferencia sumada
con su intervalo. Tampoco se concluye que una propuesta sea clínicamente segura por tener
citas.

## Proceso

Cada corrida son 80 generaciones: 10 por caso, de C1 a C8, en round-robin. Cada una cambia
una sola cosa frente a la que compara (DA-44).

| Corrida | Plantilla | RAG | Se compara con | Qué responde |
|---|---|---|---|---|
| **A** | v10 | Activo | T56 (v9 sin RAG) | **Producto:** ¿la propuesta de hoy es mejor que la de antes del RAG? Mezcla dos cambios, la plantilla v10 y los fragmentos, porque así se usa el producto. |
| **B** | v10 | `RAG_ENABLED=false` | A | **Atribución:** con la misma plantilla, ¿qué aporta el RAG al menú? Sin fragmentos, la v10 prohíbe las afirmaciones clínicas, así que solo se compara el menú. Muestra además cómo se comporta el fallback `unavailable`. |
| **A'** | v11 | Activo | A | **Mejora:** la v11 corrige los dos defectos de la v10 que se vieron en A y B. |
| **B'** | v11 | `RAG_ENABLED=false` | B | **Mejora del fallback:** ¿la v11 deja de vaciar los textos cuando no hay fragmentos? |

**Revisión cualitativa (riesgo 18).** Sobre las propuestas válidas de A con citas, se lee cada
afirmación de los dos textos junto a las oraciones que cita. Se marca:
- si la cita respalda lo que dice el texto;
- si cita algo que el texto no dice;
- si hay una afirmación clínica sin cita;
- si algo contradice el corpus.

El listado se arma con un script fuera del repositorio. Acá quedan los conteos y los
ejemplos. La revisión la hizo el asistente; una muestra la valida el usuario.

## Resultados

### A frente a T56: el producto

- **Mejora donde llega la guía de la patología o del objetivo:**
  - **Integrales:** en C2, de 77,8 % a 95,9 %, por DM2 p. 250. En C8, del plato de OBE, de
    48,7 % a 85,3 %, por OBE pp. 25 y 33. Superan el ruido.
  - **Condimentos en lugar de sal en C3:** de 30 % a 88,9 % de las propuestas. En almuerzo y
    cena, de 0 % a 13,2 %. Los intervalos de Newcombe no contienen el cero, pero no pasan la
    marca de DA-44.
- **No mejora:**
  - descremados (+4,5 pp, intervalo de −1,9 a +10,9);
  - plato de DM2 (63 % → 59,2 %);
  - pescado graso (20 % → 20 %);
  - desayuno de OBE (43,2 % → 53,8 %, no concluyente).
  - Las carnes rojas de OBE suben de 4,5 % a 17,3 %, en contra de la pauta, sin llegar a ser
    concluyente.
- **Validez: 92,5 %, por debajo de la meta del 95 %.** Las 6 fallas se reparten así:
  - 3 del proveedor;
  - 3 de la plantilla: textos vacíos en C4, C5 y C7, que no recibieron fragmentos.
  - Ninguna se rechazó por citas inválidas (0 de 80, IC 0–5 %), y ninguna recuperación dio
    `unavailable`.
- **Tiempo y costo:** P95 11,7 s, dentro de RNF-14 (≤ 15 s). La recuperación tiene un P95 de
  101 ms. Tokens de entrada +7,6 % y US$ 0,0029 por intento (0,0027 en T56).

### B frente a A: la atribución al RAG

- **La atribución del menú no es concluyente:**
  - Con la marca de DA-44, ningún indicador del total cambia más allá del ruido.
  - Con Newcombe, en C2 cuatro indicadores tienen un intervalo que no contiene el cero, pero
    no van para el mismo lado. Con RAG dan mejor legumbres, integrales y grasa saludable; sin
    RAG, la proteína en el plato.
  - Los condimentos de C3 y los integrales de C8 dan mejor con RAG, pero sus intervalos
    contienen el cero.
  - Parte de la mejora frente a T56 parece ser de la v10 misma, porque B también está por
    encima de T56 en esos indicadores.
- **En C1, integrales: 22,1 % con RAG frente a 48,5 % sin RAG,** en contra del RAG y más allá
  del ruido. Una explicación posible:
  - Los fragmentos de celiaquía que llegan son CEL p. 43 y la tabla de p. 44, que nombran
    "granos de arroz y de maíz" y "cereales sin gluten".
  - Los textos de C1 repiten esos ejemplos, y el menú se inclina hacia cereales sin gluten
    refinados.
  - Ninguno de esos fragmentos menciona los integrales. Es una hipótesis, no está probada.
- **Validez sin fragmentos: 75 %** (20 de 80 inválidas, sobre todo C1 7 de 10 y C2 5 de 10).
  - Sin fragmentos, la regla 6 de la v10 dice "no hagas afirmaciones clínicas en ningún
    texto", y en los casos con patología el modelo deja vacíos el diagnóstico situacional y
    las recomendaciones contextuales.
  - Es el mismo defecto que en A para C4 a C7, y es lo que pasaría con el fallback
    `unavailable`.
- **Advertencia:** la B perdió 7 propuestas de C1 y 5 de C2. El menú que queda en esos casos es
  una muestra chica y no al azar, así que la comparación por caso está sesgada.

### Diagnóstico por etapa (corrida A)

| Etapa | Qué se vio |
|---|---|
| **Recuperación** | DM2, HTA, CEL y OBE llegan en el 100 % de las propuestas de su caso. **C4 a C7 nunca reciben fragmentos:** `consulta_v1` consulta solo con las patologías del catálogo y con `lose_weight`, y una alergia, una intolerancia o un rechazo no arman consulta. **GAPA p. 27 no llegó nunca** (0 de 74): el único fragmento general fue la p. 26 o el Manual. Por eso descremados, integrales, legumbres, pescado y aceite de las GEN no tenían con qué moverse: la falla está en la recuperación, no en el uso. |
| **Uso** | Cuando la pauta llega, el menú a veces la refleja: integrales en C2 y C8, condimentos en C3 (pero solo 13 % en almuerzo y cena). Otras veces no: pescado graso (DM2 p. 252 llegó siempre y quedó en 20 %), plato de DM2 (llegó siempre y no subió), carnes rojas en OBE. |
| **Cita** | Casi todas las propuestas con fragmentos citan: 2,4 a 3,3 citas en promedio. Las páginas más citadas son HTA p. 14 (18 citas), CEL p. 45 (13), OBE p. 25 (12), DM2 p. 250 (11), CEL p. 43 (10) y GAPA p. 26 (9). |
| **Fidelidad** | Ver la revisión cualitativa. |

### Revisión cualitativa de los textos (A, 39 propuestas con fragmentos)

- **Las citas respaldan lo que dice el texto en la gran mayoría de las afirmaciones.** Los
  textos parafrasean las oraciones citadas sin exagerarlas. No se encontraron contradicciones
  con el corpus.
- **Marcas dentro del texto del paciente: 8 de 39 propuestas** (C1 1, C2 3 y C3 4). El script
  contó 6 porque no reconocía los corchetes de ancho completo ni el token del proveedor; ya se corrigió.
  - Algunas son marcas de cita: "[citation]", "【citation】" o "[1]" a "[4]".
  - Otras son comentarios del modelo sobre la propia regla: "[citation removed]", "[No va
    texto de citas dentro del texto]" o "[No corresponde incluir citas entre corchetes…]".
  - Hay un token interno del proveedor pegado al texto: "citeturn0search0".
  - Todo eso llega al plan del paciente si el nutricionista no lo borra.
- **Citas de más: alrededor de 8 propuestas.** Citan oraciones que el texto no recoge, como la
  del agua como bebida (MAN p. 22) o "comer despacio" (OBE p. 32). No es grave, porque la cita
  queda solo en la traza, pero cuenta como "cita que no respalda lo que dice el texto".
- **Afirmación clínica sin cita: 1 propuesta** (C3 #7). Recomienda bajar el sodio, sin
  ninguna cita y con la marca "[citation omitted]".
- **Una cita fuera de contexto, en 6 propuestas de C2** (8 de 10 en A'):
  - Citan DM2 p. 254: "En estas personas, la regularidad en el consumo de comidas puede ayudar
    a controlar los niveles de glucemia".
  - El fragmento está bajo el título "Consideraciones especiales para personas con DM2 que
    reciben insulina o sulfonilureas" (confirmado en la extracción del corpus). "Estas
    personas" son las que usan esos fármacos, no toda persona con diabetes.
  - La sección se guarda con el fragmento (columna `seccion`) y entra en el texto que se
    vectoriza, pero no llega al prompt: la IA ve la oración sin su sujeto y la aplica a
    cualquier paciente con DM2. La medicación no viaja a la IA (RNF-07), así que tampoco
    podría saber si el paciente está en ese grupo.
  - En el corpus, solo la GPC DM2 tiene secciones así: 9 fragmentos sobre insulina,
    sulfonilureas y técnica de inyección. La GPC HTA tiene 6 fragmentos de tablas de
    fármacos.
- **Un desajuste con el contexto:** una propuesta de C3 le dice "preferí cocinar sin sal" a una
  paciente que no cocina.

**Lectura.** Las citas cumplen su función de traza: lo que el texto afirma suele estar en la
oración citada. Pero no garantizan que la propuesta sea clínicamente segura, como anticipa DA-55,
punto 2. Lo que más afecta al paciente no son las citas, sino las marcas que quedan en el texto.

### A' y B': la plantilla v11

La v11 cambia dos reglas de la v10. Son dos cambios en una sola versión, porque los dos tocan la
regla 6 y ninguno apunta al menú:
- **Sin fragmentos, ningún texto queda vacío.** El diagnóstico describe la situación del
  paciente según el contexto, y las recomendaciones son prácticas, sin indicaciones por
  patología u objetivo.
- **Las citas van solo en `citations`.** Los textos no llevan marcas ni notas entre corchetes.

Resultados:
- **Validez:**
  - A' tiene 80 de 80 válidas, contra 92,5 % en A (+1,4 a +15,4 pp). Cumple la meta del 95 %.
  - B' tiene 80 de 80, contra 75 % en B (+15,6 a +35,5 pp; supera el ruido). En C1, de 3 de 10
    a 10 de 10.
  - El fallback sin fragmentos (`disabled`, `empty` o `unavailable`) ya no rompe la generación.
- **Marcas en el texto:** de 8 de 74 propuestas a 5 de 80. Bajan, pero no desaparecen:
  - "[1]" y "[1, 2]";
  - "[Not allowed citation mark]";
  - una oración entera entre corchetes.

  Una regla del prompt no alcanza para eliminarlas.
- **Tiempo y costo:** el P95 es de 9,9 s con RAG y 8,9 s sin RAG. Los tokens de salida suben
  unos 100, y el costo sigue en US$ 0,0029 por intento.
- **Menú:** frente a A, ningún indicador cambia más allá del ruido en el total, salvo los
  frutos secos de la merienda (16 % → 6,5 %), que la v11 no menciona. Bajan sin ser
  concluyentes:
  - condimentos en C3: 88,9 % → 50 %;
  - integrales del plato de OBE: 85,3 % → 66,7 %.

  Entre B y B', con el mismo cambio de plantilla y sin RAG, también se mueven: los
  condimentos, 55,6 % → 30 %, y los integrales de OBE, 69,4 % → 40 %. Con N=10 esos
  indicadores varían mucho de una corrida a otra. No hay un efecto de la v11 sobre el menú que
  se distinga del ruido.

### Atribución sin sesgo: A' frente a B'

Con 80 de 80 válidas en las dos corridas, la comparación por caso ya no está sesgada como la de
B. La comparación se hace con `--from`, sobre los JSON ya guardados.

| Indicador | B', sin RAG | A', con RAG | IC 95 % (A' − B') | B → A (v10) |
|---|---|---|---|---|
| PA-OBE-05 · integrales (C8) | 40 % | 66,7 % | +2,4 a +46,9 pp | 69,4 % → 85,3 % |
| PA-OBE-01 · integrales (C8) | 65,3 % | 79,2 % | −0,7 a +27,5 pp | 69,2 % → 81,4 % |
| PA-DM2-04 · integrales (C2) | 85,5 % | 92,8 % | −3,5 a +18,2 pp | 83,3 % → 95,9 % |
| PA-HTA-02, condimentos (C3) | 30 % | 50 % | −20,2 a +52,6 pp | 55,6 % → 88,9 % |
| PA-OBE-02 · con carnes rojas (C8) | 2,5 % | 14,3 % | −1,1 a +25,5 pp | 4,8 % → 17,3 % |
| PA-GEN-07 · integrales (C1) | 33,9 % | 27,6 % | — | 48,5 % → 22,1 % |
| PA-GEN-05 · descremados | 38,5 % | 40,2 % | −5,2 a +8,5 pp | 41,6 % → 39,1 % |

**Lectura:**
- Con la marca de DA-44, lo único que cambia es lo que el RAG agrega por diseño: las
  propuestas con citas (0 % → 45 %).
- Con Newcombe, solo los integrales del plato de OBE tienen un intervalo que no contiene el
  cero.
- Lo que sostiene la atribución es que **las direcciones se repiten en los dos pares** (v10 y
  v11), no cada intervalo por separado:
  - El RAG ayuda en integrales de OBE y DM2 y en condimentos de HTA. Son las pautas cuyo
    fragmento llega siempre en su caso.
  - El RAG sube las carnes rojas en OBE, en contra de PA-OBE-02. La causa no se analizó.
  - El RAG baja los integrales en C1, como se vio en B.
  - Descremados no se mueve: GAPA p. 27 no llega nunca.
- **Costo del RAG:** unos 100 ms de recuperación, +5 % de tokens de entrada (+1.162) y
  US$ 0,0001 por intento. El P95 sigue lejos del límite de RNF-14.

## Decisión

**El RAG queda activo, con la plantilla `plan_proposal_v11` como vigente** (DA-59).

**Por qué no se recorta:**
- Cuesta poco: unos 100 ms, +5 % de tokens y US$ 0,0001 por intento.
- Ninguna salida se rechazó por citas inválidas en 320 generaciones, y ninguna recuperación
  dio `unavailable`.
- Con la v11, la validez es de 100 % con y sin fragmentos.
- Donde la guía de la patología llega, el menú se mueve hacia la pauta, de forma consistente
  en dos pares de corridas, aunque con N=10 solo un indicador sale del ruido.
- Los textos con cita cumplen la función de traza que pide DA-55.
- Recortarlo a los casos con patología no ahorra nada: los casos sin patología ya no reciben
  fragmentos (`empty`).

**Riesgos que quedan a la vista:**
- carnes rojas en OBE;
- integrales en C1;
- marcas que todavía llegaban al texto del paciente, en 5 de 80. Se redujo después con la
  primera mejora. Siguen llegando notas breves del modelo entre corchetes ("[sic]", "[Oops]"),
  en 0 a 2 de 80 propuestas por corrida: ver `../cierre-t51.md`;
- la cita de DM2 p. 254 aplicada fuera de su grupo (resuelto después con la v12: ver la
  tercera mejora);
- C4 a C7 sin bibliografía.

Ninguno es un riesgo de seguridad: el motor de reglas no cambia, y el profesional revisa y
edita cada texto. Pero los cinco son defectos de calidad que el paciente puede ver.

**La corrida A' es la nueva corrida anterior** para el próximo cambio de la generación
(DA-38, DA-52).

### Mejoras evaluadas

Se evaluó el impacto de cada una antes de probarla. Se aplican de a una, cada una medida contra
la corrida vigente (DA-44), según lo que se decida. **Las tres están aplicadas**: la tercera,
como la sección en el prompt (ver más abajo), y la segunda en T79 (DA-63).

| Mejora | Qué corrige | Impacto esperado | Costo y riesgo |
|---|---|---|---|
| **Limpiar las marcas del texto** en `nutria-ia`, después de validar la salida, con `raw_response` intacto en la traza. **Aplicada** (`app/services/citation_marks.py`) | Las marcas que llegan al texto del paciente | Con el código de `nutria-ia` sobre los textos guardados de las corridas: A pasa de 8 a 0 propuestas con marcas, A' de 5 a 1. La que queda es una oración entera entre corchetes, que no es una marca y se deja. No cambia el menú ni las citas | Sin costo de generación. Se prueba con tests y con los JSON ya guardados, sin corrida nueva. Riesgo: borrar un corchete legítimo; las expresiones se acotan a números, el token del proveedor, los corchetes de ancho completo y las notas sobre citas |
| **Consultas generales** (`consulta_v2`) para los casos sin patología ni objetivo con guía. **Aplicada** en T79 (DA-63), para todo paciente y con una consulta por cada restricción. Corrida `t79-consulta-v2` (09/12/2026): recuperación `ok` en 80 de 80 y propuestas con citas de 34 a 64 de 80, sin cambios en la validez más allá del ruido | C4 a C7 sin bibliografía, y GAPA p. 27 que nunca llega | Textos con cita en la mitad de los casos, y probablemente en la mayoría de los pacientes reales. El efecto sobre el menú es incierto: GAPA p. 26 llega y no mueve las GEN, y de p. 27 no hay datos | +3.000 tokens de entrada en esos casos y unos 100 ms. Necesita `rag:calibrar` y una corrida (US$ 0,23, 15 min). Puede tener efectos en contra, como el de C1 |
| **Mostrar la sección del fragmento en el prompt** (o excluir las secciones de medicación). **Aplicada** como la sección en el prompt (`plan_proposal_v12`) | La cita de DM2 p. 254 aplicada a todo paciente con DM2 | Con la sección, la IA ve el sujeto de la oración. Afecta a 6 a 8 de cada 10 propuestas de diabetes. Excluir las secciones de medicación saca 9 fragmentos de DM2 y 6 tablas de HTA que no sirven sin el dato del fármaco | Con la sección: plantilla v12, cambio en `RetrievedFragment` y una corrida. Con la exclusión: un cambio del manifiesto y reingesta, `rag:calibrar` y una corrida |

### La sección del fragmento en el prompt (v12)

De las dos variantes de la tercera mejora se prueba **mostrar la sección**, y no excluir las
secciones de medicación:
- No cambia el corpus: la sección ya está en `fragmento.seccion`. No hace falta reingesta ni
  `rag:calibrar`, y la recuperación trae los mismos fragmentos.
- Vale para cualquier fragmento cuyo sujeto está en el título, no solo para la medicación.
  Por ejemplo, "Para reducir la ingesta de grasas saturadas evitar:" (DM2 p. 252) es lo que
  le da sentido a la lista que sigue.
- La exclusión es determinística, pero hay que mantener a mano una lista de secciones.

Qué cambia:
- `RetrievedFragment` suma `section`. La traza la guarda y `measure-generation` la registra.
- La plantilla **`plan_proposal_v12`** es la v11 con dos agregados:
  - la sección en el encabezado de cada fragmento;
  - una regla: si la sección o el fragmento limitan lo que dicen a un grupo de personas (por
    ejemplo, quienes usan un medicamento) y el contexto no muestra que el paciente
    pertenezca a ese grupo, el fragmento no se cita ni se usa para elegir las opciones.

  Como la medicación no viaja a la IA (RNF-07), la sección de DM2 p. 254 queda siempre fuera.
- La v10 y la v11 se arman igual que antes.

**Hipótesis (antes de medir),** frente a la corrida vigente del catálogo, cambio 3
(`2026-12-09-…-t51-catalogo-3-pescado-graso.json`, v11):
- **La cita de DM2 p. 254 en C2** baja de 3 de 10 propuestas (de 6 a 8 de 10 en A y A') a 0 o
  1 de 10.
- **Las demás citas de C2 se mantienen.** Cada propuesta sigue con al menos una cita: hoy
  son 10 de 10. Las páginas 250 a 253 siguen citadas.
- **La tabla de fármacos de HTA** (p. 18) llega a C3 en todas las generaciones. Sigue sin
  citarse, como hoy (0 de 10).
- **Validez:** se mantiene en 100 %, con 80 de 80 sin bloqueantes.
- **Costo:** los tokens de entrada suben menos de 200 por generación en los casos con
  fragmentos, por los títulos de las secciones, y el P95 no cambia.
- **Menú:** ningún indicador de pautas se mueve más allá del ruido. La regla nueva no apunta
  al menú.

**Resultado (09/12/2026).** Corrida `t51-v12-seccion`: N=10, C1 a C8, con el catálogo del
cambio 3 y el orden según el paciente.

| Hipótesis | Resultado |
|---|---|
| La cita de DM2 p. 254 en C2 baja a 0 o 1 de 10 | **0 de 10** (3 de 10 antes). Se cumple |
| Las demás citas de C2 se mantienen | 10 de 10 propuestas con cita. Se citan p. 250 (10), p. 251 (9) y p. 253 (7), y GAPA p. 22, que es la alimentación saludable general, sube de 2 a 4 |
| La tabla de fármacos de HTA sigue sin citarse | 0 de 10. Se cumple |
| Validez de 100 % | 79 de 80 (98,8 %; −6,7 a +3,4 pp). La falla es de C7, sin fragmentos: dos `description` como texto vacío en vez de `null`. Es de formato y no tiene que ver con la v12 |
| Tokens de entrada: menos de 200 más en los casos con fragmentos | La regla suma 89 en todos los casos. En los que tienen fragmentos, el total sube entre 163 (C3) y 228 (C1), apenas por encima de lo previsto. El costo por intento es el mismo (US$ 0,0030), y el P95 es de 10,8 s, frente a 10,1 s |
| Ningún indicador del menú se mueve más allá del ruido | Se cumple: ninguno pasa la marca de DA-44 |

- Bajan sin salir del ruido:
  - **C2, pescado graso:** de 90 % a 60 % (−59,9 a +8,2 pp). El fragmento que nombra los
    pescados grasos (DM2 p. 252, "Consejos prácticos") no está entre los que llegan a C2,
    ni en esta corrida ni en la del cambio 3. La regla nueva no lo pudo filtrar. La
    diferencia sale del orden de las candidatas, que desempata al azar.
  - **C3, PA-HTA-02 en almuerzo y cena:** de 14 % a 0 % (−26,2 a −3,3 pp). C3 arma con
    alimentos la mitad de sus opciones, y los reemplazos de la sal llegan sobre todo en las
    recetas. Lo ataca el cambio 4 del catálogo.
- **Las secciones que llegan son útiles casi siempre,** pero algunas son títulos de la tabla
  o del bloque de la guía ("Comentario R6", "Asistencia al Celíaco de la Argentina ACELA") y
  no dicen a quién se dirige el fragmento. No hubo citas que eso empeorara.

**Veredicto:** la v12 queda como plantilla vigente (`PLAN_PROPOSAL_TEMPLATE_VERSION`). Corrige
la cita fuera de su grupo sin tocar el corpus ni el menú, a un costo casi nulo. La corrida
`t51-v12-seccion` es la nueva corrida anterior.

### Pendientes

- **Repetir B' y la comparación de producto después de T80**, que separa la diabetes en tipo 1
  y tipo 2 y cambia C2. La atribución A' frente a B' no depende de T80.
- **Staging (T78):** el despliegue del corpus, la ingesta y el smoke test del RAG, con la v11.
  Staging está congelado hasta entonces.
- **Vigilar** las carnes rojas en OBE y los integrales en C1 en las próximas corridas.
- Las otras dos mejoras de la tabla anterior, de a una, según se decida.
- Con la limpieza, la columna de marcas de `measure-generation` mide lo que llega al paciente,
  no lo que escribe el modelo. Lo que escribió queda en `raw_response`.
- **Notas breves del modelo. Resuelto en T96:** la limpieza también quita las notas conocidas ("[sic]",
  "[Not allowed?]", "[No incluir esta marca en el texto final]") y los códigos de fragmento en rango o sueltos.
  - Las notas breves son una lista cerrada: una desconocida queda, porque es peor borrar una recomendación.
  - Un código dentro de una oración con contenido no se toca.
  - También corrige "Tratà" por "Tratá", el único error de tilde que repite el modelo.
  - Resultados en `../mediciones-de-generacion/README.md`, sección "T96".
