# Cierre de T51 — Evaluar el RAG y mejorar la generación

La card pedía medir si el RAG mejora las propuestas de plan y cuánto cuesta, y decidir si queda
activo o se recorta. Una vez decidido, la tarea siguió en la misma card con una segunda parte:
mejorar la validez nutricional de lo que propone la IA, pauta por pauta. Este documento resume
cómo quedó, cómo se ajustó y por qué, qué mejoró y qué queda por corregir.

- **Fundamento y detalle:**
  - [`decisiones/evaluacion-del-rag.md`](decisiones/evaluacion-del-rag.md): el RAG, las
    plantillas v11 y v12 y las mejoras de los textos;
  - [`decisiones/catalogo-alineado-con-las-pautas.md`](decisiones/catalogo-alineado-con-las-pautas.md):
    el catálogo, el orden de las candidatas y las plantillas v13 y v14.
- **Corridas:** cada una tiene su JSON y su resumen en
  [`mediciones-de-generacion/README.md`](mediciones-de-generacion/README.md).
- **Decisiones:** DA-59 y DA-60, y las actualizaciones de DA-12, DA-38, DA-41, DA-46 y DA-55,
  en [`registro-de-decisiones-incremento-4.md`](registro-de-decisiones-incremento-4.md).
- **Cambios de código:** en el `CHANGELOG.md` de `nutria-backend` y de `nutria-ia`, sección
  "Unreleased".

**Fecha de cierre:** 09/12/2026, en local. Staging no recibió nada de T51; queda para T78.

## Cómo quedó

| Pieza | Estado vigente |
|---|---|
| RAG | Activo para todos los casos (DA-59): corpus-v2 (1.583 fragmentos), consultas `consulta_v1` y la recuperación calibrada de DA-58. Si no hay qué consultar (C4 a C7), la generación sigue sin bibliografía |
| Plantilla | `plan_proposal_v13`, construida en tres pasos sobre la v10: <br>• v11: ningún texto queda vacío y no se escriben marcas de cita;<br>• v12: cada fragmento lleva la sección de la guía, y no se usa una indicación limitada a un grupo que el contexto no confirma;<br>• v13: una fruta fresca como ítem en cada desayuno que no la tenga.<br>La v14 se midió y no se adopta |
| Textos de la propuesta | `nutria-ia` quita las marcas de cita después de validar la salida. La respuesta cruda queda en la traza |
| Recetas candidatas | El backend las ordena según el paciente (DA-60, `recipePriority.js`). Dentro de cada comida, primero lo que piden sus patologías y su objetivo; después sus preferencias; al final las pautas generales. A igual puntaje decide el azar |
| Pautas | Lo que cuenta para cada pauta vive en `src/domain/pautas/componentes.js`, compartido por la generación y la evaluación. La evaluación suma las preferencias de la GAPA por aspecto (PA-GEN-12 a 16) |
| Catálogo del seed | Cuatro cambios: lácteos descremados; integrales sin TACC con un alimento propio; pescado graso; condimentos en las recetas de almuerzo y cena |
| Medición | `measure-generation` registra la recuperación, la sección de cada fragmento, las citas y su texto, los rechazos por citas y las recuperaciones `unavailable`, el diagnóstico por etapa, los alimentos propios y la comparación con el intervalo de Newcombe |
| Corrida de referencia | `t51-v13-fruta-desayuno` (DA-38): 80 de 80 válidas, 100 % sin bloqueantes, 91,3 % sin ningún hallazgo, P95 10,2 s, US$ 0,0030 por intento. La referencia sin RAG sigue siendo B' |

## Cómo ajustamos

1. **Medir antes de cambiar.** Primero se instrumentó `measure-generation`: antes no leía nada
   de la recuperación ni de las citas. Después se midió el producto con RAG (A) y la atribución
   sin RAG (B).
2. **Hipótesis escritas antes de cada corrida,** con los valores esperados, en el documento de
   la decisión. El resultado se anota contra cada hipótesis, también cuando no se cumple.
3. **Un cambio por corrida,** comparado solo contra la corrida anterior (DA-44), con N=10 y los
   casos C1 a C8, con la nutricionista 1 y su catálogo propio.
4. **Dos lecturas del ruido:**
   - la marca de DA-44, por caso: los intervalos de Wilson de las dos corridas no se solapan;
   - el intervalo de Newcombe de la diferencia, sobre el total.

   Con N=10, una mejora en un solo caso rara vez pasa la marca. Por eso también cuenta que la
   dirección se repita entre corridas.
5. **Diagnosticar antes de elegir la palanca.** Antes de cada cambio se miró qué faltaba:
   - el fragmento no llega;
   - llega y la IA no lo usa;
   - el catálogo no tiene lo que la pauta pide;
   - la IA elige por la posición en la lista.
6. **Veredicto explícito:** el cambio queda o no se adopta. Un cambio que no cumple su objetivo
   no queda, aunque mueva otra cosa dentro del ruido (v14).

## Recorrido: qué se cambió y por qué

| Paso | Qué cambió | Por qué | Resultado | Veredicto |
|---|---|---|---|---|
| A y B (v10) | RAG con y sin fragmentos | Medir el producto y atribuir el efecto al RAG | Con RAG, 92,5 % válidas; sin RAG, 75 %, por textos vacíos | El RAG queda activo (DA-59) |
| v11 | Ningún texto vacío; sin marcas de cita en los textos | Sin fragmentos la propuesta se rechazaba, y las marcas llegaban al paciente | 100 % válidas con y sin RAG (A' y B') | Queda |
| Limpieza de marcas | `nutria-ia` quita las marcas después de validar | Una regla del prompt no alcanzaba (5 de 80 con marcas) | De 8 a 0 propuestas con marcas en A, y de 5 a 1 en A' | Queda |
| Cambio 1 | Lácteos descremados en 14 recetas | El catálogo casi no los ofrecía | Descremados de 40,2 % a 66,6 %, más allá del ruido | Queda |
| Cambio 2 | Integrales sin TACC, con un alimento propio | C1 (celiaquía) casi sin integrales | Integrales de 56,6 % a 68,1 %, más allá del ruido. Una receta se concentró en 68 de 80 propuestas | Queda |
| Prueba del orden | Candidatas en orden alfabético inverso | Sospecha de que la IA elige por posición | Se confirma: el uso por cuartos de la lista pasa de 142/20/20/0 a 20/19/52/108 | Solo diagnóstico |
| Orden según el paciente | El backend ordena las candidatas por las pautas del paciente (DA-60) | Si la IA elige por posición, la posición tiene que decir cuánto le sirve la receta al paciente | C1 sin hallazgos de 0 % a 90 %; C3 PA-HTA-02 de 40 % a 100 %; descremados de 71,1 % a 81,5 %; huevo en C2 de 30 % a 100 %. Todo más allá del ruido | Queda |
| Cambio 3 | Pescado graso en 4 recetas | El único pescado graso era el atún | C2 de 40 % a 90 % (el intervalo de la diferencia no contiene el cero) | Queda |
| v12 | La sección de la guía en cada fragmento | Se citaba una indicación para usuarios de insulina a todo paciente con DM2 | Esa cita pasa de 3 de 10 a 0 de 10 en C2. El menú no cambia | Queda |
| Cambio 4 | Una hierba o especia en 60 recetas de almuerzo y cena | Los condimentos en lugar de sal solo llegan dentro de recetas | De 13,6 % a 80,9 %, más allá del ruido en 7 de 8 casos | Queda |
| v13 | Una fruta como ítem en cada desayuno que no la tenga | Desayunos sin fruta en todos los casos, no solo en C8 | Fruta en el desayuno de 65,2 % a 99 %, más allá del ruido. C8 completo, de 48,3 % a 71,2 % | Queda |
| v14 | Armar cada comida con los grupos que dice el fragmento | La merienda de C8 sin fruta | No cambia: 12 de 27 meriendas con fruta | No se adopta |

Además, la evaluación suma las pautas de preferencia de la GAPA por aspecto (PA-GEN-12 a 16).
Grasas saludables, cortes magros y quesos blandos dieron 100 % desde el principio, y el consumo
opcional y las fuentes de sodio, 0 %. No hubo que corregirlas, y sirven de control en cada
corrida.

## Qué mejoró

De A' (v11 con RAG, 08/12, el punto de partida de las mejoras) a la v13 (vigente). Los mismos 8
casos, N=10.

| Indicador | A' | v13 |
|---|---|---|
| Válidas y sin bloqueantes | 100 % | 100 % |
| Sin ningún hallazgo | 85 % | 91,3 % |
| Lácteos descremados (PA-GEN-05) | 40,2 % | **79,7 %** |
| Cereales integrales (PA-GEN-07) | 57,2 % | **76,6 %** |
| Fruta en el desayuno (PA-GEN-11) | 61,8 % | **99 %** |
| Condimentos en almuerzo y cena (PA-GEN-16) | 12,4 % antes del cambio 4 (en A' no se medía) | **79,3 %** |
| Pescado (PA-GEN-06) | 88,8 % | 96,3 % |
| Huevo (PA-GEN-06) | 70 % | 77,5 % |
| C2: pescado graso (PA-DM2-05) | 10 % | **80 %** |
| C3: reemplazos de la sal en el plan (PA-HTA-02) | 50 % | **100 %** |
| C1: integrales | 27,6 % | 39,3 % |
| C8: integrales (PA-OBE-01) | 79,2 % | 88 % |
| C8: con carnes rojas (PA-OBE-02, menos es mejor) | 14,3 % | 7,7 % |
| C8: desayuno y merienda completos (PA-OBE-06) | 50 % | 71,2 % |
| Recetas distintas usadas | 62 | 70 |
| Cita fuera de su grupo (DM2 p. 254, C2) | 8 de 10 | 0 de 10 |
| Propuestas con marcas o notas entre corchetes en el texto | 5 de 80 | 0 de 80 (entre 0 y 2 por corrida desde la limpieza) |
| Tokens de entrada y costo por intento | 24.381; US$ 0,0029 | 25.462; US$ 0,0030 |

**Lo que no mejoró o bajó, dentro del ruido:**
- **C2, integrales (PA-DM2-04):** de 92,8 % a 85,6 %.
- **C8, plato completo (PA-OBE-05):** de 76,2 % a 63,5 %. Le falta la proteína en una de las dos
  comidas principales. La guía de OBE lo admite: combinar en una comida vegetales con
  proteína y en la otra vegetales con hidratos.
- **C2, plato completo (PA-DM2-01):** sin cambios, 63,5 %.
- **Todos los grupos en el plan (PA-GEN-02):** de 51,3 % a 60 %. En C7 no puede cumplirse:
  rechaza las legumbres.

Estos indicadores oscilan entre corridas (PA-OBE-01 estuvo entre 60 % y 88 % a lo largo de
T51), y ninguno pasó la marca de ruido en sentido contrario.

**Lo que es general y lo que es del catálogo de prueba:**
- **Valen para cualquier nutricionista y su catálogo:** el orden según el paciente, las
  plantillas v11 a v13, la limpieza de marcas y la sección en el prompt.
- **Solo mejoran la demo y las mediciones:** los cuatro cambios del seed. Con otra
  nutricionista, sus recetas mandan.

## Lo que aprendimos

- **La IA elige en buena parte por la posición en la lista.** Ordenar las candidatas según el
  paciente fue la palanca más fuerte y la más general.
- **Una regla de la plantilla funciona cuando es concreta y verificable,** como sumar una fruta
  como ítem en el desayuno. No funciona cuando es general, como "armá la comida como dice el
  fragmento" (v14): la costumbre del modelo pesa más.
- **Donde el catálogo no tiene lo que la pauta pide, no alcanzan ni el orden ni la plantilla.**
  Hay que cambiar el catálogo, y eso depende de cada nutricionista.
- **El RAG cuesta poco y aporta trazabilidad.** Mueve el menú cuando el fragmento de la pauta
  llega, aunque con N=10 casi nunca pasa la marca de ruido por sí solo. Sin la sección en el
  prompt, puede aplicar una indicación fuera de su grupo.
- **Con N=10 y 8 casos ficticios,** seguir ajustando un indicador de un caso rinde poco y
  aumenta el riesgo de adoptar algo que salió bien por azar. Por eso T51 cierra acá.

## Lo que queda por corregir

| Tema | Qué pasa | Destino |
|---|---|---|
| Validación de las pautas | Varias pautas y listas son de origen V: si PA-OBE-06 exige lácteo, fruta y cereal en cada opción, los quesos blandos, los integrales y los condimentos. Definen qué vale la pena optimizar | T65 |
| Merienda de OBE | C8 lleva fruta en 12 de 26 meriendas; PA-OBE-06 queda en 71,2 %. El orden ya pone primero las meriendas completas, y la v14 no la movió | Después de T65: si la pauta se confirma, decidir entre mandar menos candidatas y una regla de merienda |
| Cuántas candidatas se mandan | Hoy van todas las aptas, ordenadas. Mandar las mejores de cada comida probablemente mejore todas las pautas, pero resta variedad y cambia DA-60 | Card nueva (propuesta) |
| Variedad entre planes | En un mismo paciente se repiten las primeras recetas de la lista | Card nueva (propuesta) |
| C4 a C7 sin bibliografía | Sin patología ni objetivo con guía no se consulta nada, y GAPA p. 27 nunca llega. Es la mitad de los casos, y probablemente la mayoría de los pacientes reales | Card nueva (propuesta): consultas generales, con `rag:calibrar` |
| DM1 y DM2 separadas | C2 cambia con T80 | Después de T80, repetir B' y la comparación de producto |
| Staging | No tiene el corpus, la ingesta, el RAG ni nada de T51 | T78 |
| C3 en almuerzo y cena | Come en un comedor: arma con alimentos y casi no usa recetas, así que los condimentos del catálogo no le llegan (6,5 %) | No se corrige: es el caso en que interviene la nutricionista. Los textos ya citan la reducción de sodio en 10 de 10 |
| C7, todos los grupos | Rechaza las legumbres, así que PA-GEN-02 no puede cumplirse | No se corrige: es una condición del paciente |
| C5, intolerancia a la leche | La intolerancia está cargada sobre *Leche* y no alcanza a la leche descremada | Revisar los datos del caso (T65) |
| Notas del modelo en el texto | Después de la limpieza, siguen llegando al texto del paciente notas entre corchetes al final de una oración, como "[sic]", "[Oops]", "[Not allowed?]" o "[no]". Pasa en 0 a 2 de 80 propuestas por corrida (0 en la v13). La limpieza solo saca las notas que hablan de citas | Ampliar la limpieza de `nutria-ia` a las notas breves entre corchetes, con tests sobre los JSON guardados. Card nueva (propuesta), sin corrida de generación |
| Detalles menores | En 6 de 204 desayunos (3 %) se suma una fruta a una receta que ya tenía. Hubo una salida inválida por un `description` vacío (1 de 80, v12). Algunas secciones del corpus son títulos de tabla poco informativos | Vigilar en las próximas corridas |
| Límite de generaciones local | `PLAN_GENERATION_RATE_LIMIT_MAX=1000` en el `.env` local del backend, para las corridas | Volver al valor normal cuando no haya más mediciones |

Las cards propuestas no se cargaron en Trello: antes se muestran el título y la descripción para
el visto bueno.

## Estado de las pruebas

Todas corrieron en Docker el 09/12/2026, con el código final de T51:

| Suite | Resultado |
|---|---|
| `nutria-backend`, unitarias (`npm run test:backend`, con `PLAN_GENERATION_RATE_LIMIT_MAX=20`) | 78 archivos, 1.468 tests ✅ |
| `nutria-backend`, integración (`npm run test:backend:integration`) | 9 archivos, 87 tests ✅ |
| `nutria-ia`, unitarias (`npm run test:ia`) | 264 tests ✅ |
| `nutria-ia`, integración con `nutria_rag` (`npm run test:ia:integracion`) | 24 tests ✅ |

El contrato OpenAPI de `nutria-ia` y su copia en el backend se regeneraron con
`npm run contract:ia:update`. Los tests de contrato pasan.

## Cambios sin commitear

T51 queda sin commitear, para revisión:
- **`nutria-backend`, rama `T51-EvaluarElRag`:**
  - orden de las candidatas y componentes de las pautas;
  - pautas GEN-12 a 16;
  - `measure-generation`;
  - sección del fragmento en la traza;
  - catálogo del seed;
  - contrato de IA actualizado;
  - CHANGELOG.
- **`nutria-ia`, rama `T51-EvaluarElRag`:**
  - limpieza de marcas de cita;
  - plantillas v11 a v14 (v13 vigente);
  - `RetrievedFragment.section`;
  - contrato OpenAPI;
  - CHANGELOG.
- **Repo raíz:**
  - los documentos de decisiones;
  - el registro DA-59 y DA-60;
  - las pautas;
  - las mediciones con sus JSON;
  - este cierre.
