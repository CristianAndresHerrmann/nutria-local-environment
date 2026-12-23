---
name: reglas-clinicas-deterministicas
description: Cómo funciona y cómo se extiende el motor de reglas determinístico del backend de NutrIA (hallazgos de un plan alimentario). Usar al tocar nutria-backend/src/domain/reglas/, el servicio planValidation o cualquier cálculo de hallazgos, y antes de agregar o cambiar una regla.
---

# Motor de reglas determinístico — backend

El motor vive en `nutria-backend/src/domain/reglas/`. Valida un plan alimentario y
produce **hallazgos**, que el nutricionista revisa en el editor. El catálogo de reglas,
con el origen de cada una, está en `docs/reglas-clinicas.md` del repo raíz: lo que no
tiene ficha ahí no es una regla. Las decisiones que lo fundamentan son DA-29 y DA-30
(`docs/decisiones/composicion-esperada-por-tipo-de-comida.md` y
`docs/decisiones/motor-de-reglas-v1.md`).

## Principios (no se negocian)

- El motor vive en el **backend**, nunca en el servicio de IA. La IA propone y el motor
  valida. Ninguna sugerencia se aprueba sin pasar por el motor y por la revisión del
  nutricionista.
- **No se inventan reglas clínicas.** Cada regla, y cada criterio de alcance, severidad
  o excepción, tiene ficha en `docs/reglas-clinicas.md` con su origen (E, P, S o V) y su
  referencia. El origen lo documenta una persona. El asistente no propone restricciones
  a partir de su propio conocimiento clínico, aunque parezcan obvias o pueda citar
  bibliografía. Si falta el origen, se detiene, lo pide y no codifica nada.
- Las reglas por patología son **datos** en `clinical_rule` (patología → alimento o grupo,
  severidad, fuente bibliográfica). No son código, ni texto en un prompt. Las carga el seed
  desde `nutria-backend/scripts/seed-data/clinical-rules.js` (T35, DA-36), y cada fila
  necesita su fuente y su origen en la matriz de R-05 del catálogo. El origen vive solo en
  el catálogo, no en la base.
- La información nutricional general (bibliografía, RAG) no se mezcla con las
  restricciones clínicas obligatorias.
- Los hallazgos **se recalculan y se reemplazan** en cada guardado (RF-46). No se
  descartan a mano ni llevan marca de resuelto. Un bloqueo se levanta corrigiendo lo que lo
  produce.

## Origen de una regla

| Código | Origen | Referencia obligatoria |
|---|---|---|
| E | Entrevista de validación con nutricionistas | Fecha y registro de la entrevista |
| P | Plan de proyecto y requerimientos | RF o riesgo del Plan, y la DA que la baja a código |
| S | Supuesto con fuente bibliográfica | DA que lo registra, y la fuente (obra y páginas) |
| V | Criterio pendiente de validación, sin fuente clínica propia | DA que lo adopta, y la pregunta para la entrevista |

- Las cuatro se implementan. S y V tienen además su pregunta en
  `docs/preguntas-para-la-nutricionista.md`.
- Una S o una V pasa a E solo cuando el registro de la entrevista la confirma. Si la
  corrige, se registra la decisión y se cambia la regla.
- Una regla por patología nueva o corregida (por ejemplo, después de la entrevista) se
  carga como una fila de `clinical-rules.js`, con su fila en la matriz de R-05. No se
  escribe código por regla. El skill no tiene contenido clínico.

## Estructura

| Archivo | Qué hace |
|---|---|
| `validatePlan.js` | Entrada del motor. `validatePlan({ plan, conditions, catalog }) → Hallazgo[]` y `validationResult(findings)` (para `ai_generation.validation_result`). |
| `validateRecipe.js` | Una receta sin guardar, propuesta por la IA (T69, DA-70): condiciones, reglas por patología y R-06, sin composición. Una regla nueva que alcance ítems de receta se suma también acá. |
| `directCondition.js` | Regla de condición directa (RF-37, RF-43). |
| `pathologyRule.js` | Regla por patología (RF-43, RF-47): evalúa las filas de `clinical_rule` de las patologías del paciente. |
| `itemCategories.js` | Categorías que cada tipo de ítem aporta a la composición. |
| `mealComposition.js` | Configuración de la composición esperada por tipo de comida (T27). Se edita acá, versionada. |
| `planVariety.js` | Variedad del plan (R-07 a R-09, DA-72): receta repetida, opción idéntica y mínimo de opciones por comida. El mínimo también está en la plantilla de la IA (`nutria-ia`). |
| `catalogIndex.js` | Indexa el catálogo de entrada y corta si falta un id. |

Fuera de la carpeta:

- `src/utils/recipeConditionFilter.js`: `conditionScopes`, `ruleScopes` y `scopeCoversFood`
  definen qué está comprendido en una condición o en una regla por patología. Son el
  **único** criterio, compartido con el filtro de recetas de RF-28 (DA-23) y con el catálogo
  permitido de la generación (DA-31). No dupliques esa lógica.
- `src/services/planValidation.service.js`: `loadInputs` arma las entradas (con las reglas
  vigentes de las patologías del paciente, de `clinicalRule.repository`), y
  `revalidate(planId, nutritionistId)` llama a `plan.repository.replaceFindings`, que borra
  y crea en una transacción. La generación y el editor lo llaman después de cada guardado. No hay
  endpoint propio.

### Entradas

- `plan`: con la forma de `PLAN_INCLUDE` (comidas → opciones → ítems).
- `conditions`: las del paciente, de `patientConditionRepository.findAllForPatient`.
- `rules`: las reglas vigentes de sus patologías, de
  `clinicalRuleRepository.findActiveForPathologies`. El motor descarta las de patologías
  que el paciente no tiene.
- `catalog`: `{ foods, groups, recipes }`:
  - `foods`: alimentos comunes y privados del nutricionista, **incluidos los dados de
    baja** (`foodRepository.findAllVisible`).
  - `groups`: todos los grupos.
  - `recipes`: las recetas del nutricionista, incluidas las no disponibles.

El motor es una función pura: no usa Prisma, no hace I/O y no lee la hora. Para la misma
entrada da la misma salida, en el mismo orden.

### Hallazgo

Un hallazgo tiene las columnas de `Finding`, salvo `id`, `planId` y `detectedAt`:
`{ type, severity, optionId, optionItemId, patientConditionId, message }`, más
`clinicalRuleId` en el de patología y `mealId` en el de pocas opciones. Debe cumplir
`finding_origin_chk`:

| Tipo | Ficha | Severidad | Referencias | Dispara cuando |
|---|---|---|---|---|
| `unrecognized_item` | R-02 | `blocking` | ítem | El ítem es `unrecognized`. |
| `direct_condition` | R-01 | `blocking` | ítem + condición | El alimento, un ingrediente de la receta o el grupo del ítem está comprendido en una alergia, intolerancia o rechazo (por alimento, o por grupo con sus subgrupos). Genera un hallazgo por cada par de ítem y condición. |
| `composition` | R-03, R-04 | `warning` | opción (sin ítem) | Falta una categoría esperada para la comida. |
| `meal_type_mismatch` | R-06 | `warning` | ítem | El ítem es una receta y la comida que lo contiene no está entre los tipos de comida de la receta. |
| `repeated_recipe` | R-07 | `warning` | ítem | La receta ya está en una opción anterior del plan, de la misma comida o de otra. |
| `identical_option` | R-08 | `warning` | opción (sin ítem) | La opción, sin recetas, tiene los mismos ítems que una anterior del plan. |
| `few_options` | R-09 | `warning` | comida | La comida tiene menos de 3 opciones con ítems. |
| `pathology_rule` | R-05 | `blocking` si la regla es `prohibited`; `warning` si es `moderate` | ítem + regla | El alimento, un ingrediente de la receta o el grupo del ítem está comprendido en una regla vigente de una patología del paciente. Genera un hallazgo por cada par de ítem y regla, y el mensaje nombra la patología y la fuente. |

Lo que **no** dispara:

- Las preferencias.
- Las condiciones de tipo patología, como condición directa. Esas pasan por
  `clinical_rule`.
- Un ítem de grupo más amplio que la condición. Por ejemplo, "una fruta" con alergia a la
  banana (DA-30). Ese grupo tampoco se le ofrece a la IA (DA-40, `allowedCatalog.js`).

## Agregar o cambiar una regla

1. **Ficha y origen primero.** Ubicá el requerimiento, la decisión o el registro de la
   entrevista que pide la regla, y escribí o actualizá su ficha en
   `docs/reglas-clinicas.md`: condición, restricción, alcance, comportamiento y origen.
   La persona que pidió la tarea confirma el origen, y sin eso no se escribe código. Si
   la regla introduce un criterio nuevo (severidad, alcance, excepción), registrá una
   decisión con `docs/decisiones/_plantilla.md`, más su fila DA en el registro del
   incremento. Si es S o V, agregá su pregunta en
   `docs/preguntas-para-la-nutricionista.md` y su número en "Pendientes para la entrevista".
2. **Función pura** en `src/domain/reglas/<regla>.js`. Recibe lo que necesita, ya indexado,
   y devuelve hallazgos con la forma de arriba. Reutilizá `conditionScopes` y
   `scopeCoversFood` para todo lo que sea "comprendido en".
3. **Compatibilidad con `finding_origin_chk`.** Si el tipo de hallazgo o sus referencias
   no entran en el CHECK actual, el cambio es de modelo: seguí el skill
   `prisma-migraciones`.
4. **Cableado** en `validatePlan.js`, respetando el orden. Por ítem: no reconocido, después
   condiciones, reglas por patología, receta fuera de su comida (R-06) y receta repetida (R-07). La
   composición y la opción idéntica (R-08) van al final de cada opción, y las pocas
   opciones (R-09), al final de cada comida.
5. **Pruebas** en `<regla>.test.js` y en `validatePlan.test.js`, siempre casos que disparan
   **y** casos que no. Cubrí alimento directo, grupo y subgrupo, ingrediente de receta,
   alimento privado y lo que explícitamente no dispara. Corré `npm run test:backend` desde
   la raíz (skill `pruebas-vitest`).
6. Si cambia lo que el servicio necesita cargar, actualizá
   `planValidation.service.js` y su test con repositorios fake.
7. Completá en la ficha la implementación y los casos de prueba (dispara / no dispara).
8. Agregá la entrada en el `CHANGELOG.md` de `nutria-backend` (no en el README).

## Cambiar la composición esperada

La configuración vive en `mealComposition.js` (DA-29). Cambiarla es una decisión de
dominio y no se hace por iniciativa propia. Corresponde con una tarea propia o con el
resultado de la entrevista de validación, y se actualizan DA-29 y las fichas R-03 y R-04.

## Prohibido

- Proponer o codificar una restricción, una severidad o un alcance sin ficha y sin origen
  documentado en `docs/reglas-clinicas.md`.
- Cambiar el origen de una regla (por ejemplo, de S a E) sin el registro de la entrevista.
- Cargar filas en `clinical_rule` (seed o migración) sin fuente y sin ficha en el catálogo.
- Decidir una restricción clínica en el servicio de IA o en un prompt.
- Leer `nutritionistId` del cliente. Siempre viene del token.
- Saltear en silencio un ítem cuyo alimento o receta no está en el catálogo. Se corta con
  un error.
- Acumular hallazgos, o borrar uno suelto a pedido del usuario.
