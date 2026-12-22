# Ajustes al modelo de datos del Anexo A — Incremento 4

**Fecha:** 09/12/2026
**Tarea relacionada:** T63, T72, T69

## Contexto

T32 dejó para el Incremento 4 los atributos de aprobación, versionado y exportación del
PLAN del diagrama A.3 (`ajustes-al-modelo-del-anexo-a-incremento-3.md`, "Atributos del
Anexo que no se incorporan ahora"). La Tabla 3 del IA2 los asigna a este incremento:
"Estados de aprobación, versionado y vínculo entre planes; fechas de aprobación y
exportación". T63 los incorpora en la migración `agrega_aprobacion_y_versionado_del_plan`,
con las reglas de DA-61 (`aprobacion-y-versionado-del-plan.md`).

## Alternativas consideradas

- **Todas las columnas opcionales, como anticipaba T32.** No reescribe datos, pero deja
  `version` nula en los planes existentes, y la numeración tendría que tratar ese caso en
  la base y en la API.
- **`version` obligatoria, con los planes existentes numerados en la migración.** La
  migración reescribe una columna nueva y no toca los datos que ya había.
- **Vínculo con una FK simple a `plan(id)`.** No impide vincular un plan de otro paciente
  o de otro nutricionista: eso quedaría solo en el servicio.

## Decisión

Se incorporan los atributos diferidos con los ajustes siguientes.

### Ajustes respecto del Anexo A

- **Estado (RF-48).** `plan_status` suma `approved` con `ALTER TYPE ... ADD VALUE`. No hay
  estado de revisión ni de entregado.
- **Versión.** `version` es obligatoria. La migración numera los planes existentes de
  cada paciente por `created_at` (desempate por `id`) antes de agregar `NOT NULL`. Es el
  único dato que se completa sobre filas existentes, y se aparta de la consecuencia de T32
  ("todas opcionales o con valor por defecto"). `UNIQUE (patient_id, version)`: la
  numeración es por paciente (DA-61). Ese índice reemplaza al de `patient_id`, que ya
  cubría.
- **Vínculo entre planes (RF-42).** `previous_plan_id` usa una FK compuesta
  `(previous_plan_id, patient_id, nutritionist_id) → plan(id, patient_id, nutritionist_id)`,
  con un `UNIQUE (id, patient_id, nutritionist_id)` como destino. La base rechaza así un
  vínculo con un plan de otro paciente o de otro nutricionista, igual que la FK compuesta
  del plan con su paciente.
  - Es `NO ACTION` y no `SET NULL`: un `SET NULL` sobre la FK compuesta pondría también
    `patient_id` en `NULL`.
  - `NO ACTION` se verifica al final de la sentencia, así que borrar un paciente sigue
    borrando en cascada todos sus planes, aunque estén vinculados entre sí.
- **Fechas (RF-45, RF-53).** `approved_at`, `missing_data_confirmed_at` y
  `first_exported_at` son opcionales. La API las completa sin acción del profesional;
  `first_exported_at` lo hace la exportación (T64).

### Restricciones que no expresa Prisma

Son `CHECK` en el SQL de la migración. Comparan `status` como texto, porque Postgres no
deja usar un valor de enum recién agregado en la misma transacción.

| Constraint | Regla |
|---|---|
| `plan_approval_chk` | `approved_at` presente si y solo si `status = approved`. |
| `plan_missing_data_confirmation_chk` | La confirmación de datos clínicos faltantes solo en un plan aprobado. |
| `plan_first_export_chk` | La primera exportación solo en un plan aprobado (RF-49). |
| `plan_version_chk` | `version > 0`. |
| `plan_previous_plan_chk` | Un plan no se vincula consigo mismo. |

La regla que cruza filas queda a cargo del servicio y del repositorio: un plan aprobado
no se modifica. `replaceDraft`, `replaceFindings` y `approve` filtran por
`status = draft`.

### Correspondencia con el Anexo A

| Anexo A | Columna | Modelo en Prisma |
|---|---|---|
| PLAN.estado | `status`: borrador → `draft`, aprobado → `approved` | `Plan.status` (`PlanStatus`) |
| PLAN.version | `version` | `Plan.version` |
| PLAN.plan_anterior_id | `previous_plan_id` | `Plan.previousPlanId` (relación `previousPlan` / `nextPlans`) |
| PLAN.fecha_aprobacion | `approved_at` | `Plan.approvedAt` |
| PLAN.confirmacion_datos_faltantes_en | `missing_data_confirmed_at` | `Plan.missingDataConfirmedAt` |
| PLAN.fecha_primera_exportacion | `first_exported_at` | `Plan.firstExportedAt` |

La tabla del Incremento 3 citaba RF-42, RF-48 y RF-49 para estas fechas. El requerimiento
que pide registrarlas es RF-53.

### Modificaciones del profesional (T72)

La migración `agrega_modificaciones_del_profesional` incorpora
`GENERACION_IA.modificaciones_profesional` con las reglas de DA-62
(`modificaciones-del-profesional.md`), con dos ajustes:

- **Tabla propia del plan, no un atributo de GENERACION_IA.** Un plan copiado de otro
  (RF-42) no tiene generación, y su aprobación también se registra, contra el plan de
  origen. `plan_modification` tiene una fila por plan aprobado (`UNIQUE plan_id`) y la
  generación es opcional (`ai_generation_id`). Las dos FK son `CASCADE`, como las citas:
  borrar un paciente borra sus planes y sus registros.
- **La propuesta resuelta, en GENERACION_IA.** `ai_generation.proposal` (jsonb) guarda la
  propuesta tal como se creó el borrador, que es la línea base de la comparación. El
  Anexo A no la prevé, porque suponía que la respuesta guardada alcanzaba para comparar.
  La respuesta cruda trae los códigos cortos del contexto, que no se pueden volver a
  resolver. Es traza: el plan sigue en sus tablas relacionales.

| Constraint | Regla |
|---|---|
| `ai_generation_proposal_chk` | La propuesta solo en una generación exitosa. |
| `plan_modification_baseline_chk` | `ai_generation_id` presente si y solo si la línea base es la propuesta de la generación. |
| `plan_modification_counts_chk` | Conteos y detalle presentes si y solo si hay línea base; no negativos; conservados + quitados + reemplazados = ítems de la línea base. |

Que el plan esté aprobado, y que la generación sea la del mismo plan, lo controlan el
servicio y el repositorio: el registro se escribe solo dentro de `approve`.

| Anexo A | Columna | Modelo en Prisma |
|---|---|---|
| GENERACION_IA.modificaciones_profesional | tabla `plan_modification`: `baseline`, conteos de ítems, `edited_text_fields`, `removed_citation_count`, `findings` y `summary` | `PlanModification` (relación `Plan.modification`, `AiGeneration.modifications`) |
| — | `ai_generation.proposal` | `AiGeneration.proposal` |

### Generación de recetas (T69)

La migración `agrega_generacion_de_recetas` incorpora `GENERACION_IA.tipo` y `receta_id`, que
T32 dejó pendientes hasta definir de qué cuelga una generación de receta (DA-70,
`generacion-de-recetas.md`): cuelga del plan desde el que se pidió, también si falla. `type`
tiene `plan` por defecto, así que las filas existentes no cambian de significado.

| Constraint | Regla |
|---|---|
| `ai_generation_plan_chk` (reemplazada) | En una generación de plan, `plan_id` presente si y solo si salió bien, como antes. En una de receta, siempre presente. |
| `ai_generation_recipe_chk` | `recipe_id` solo en una generación de receta exitosa. |

| Anexo A | Columna | Modelo en Prisma |
|---|---|---|
| GENERACION_IA.tipo | `type`: plan → `plan`, receta → `recipe` | `AiGeneration.type` (`AiGenerationType`) |
| GENERACION_IA.receta_id | `recipe_id`: opcional y única, con FK `SET NULL`. Es `NULL` si el profesional descartó la propuesta. | `AiGeneration.recipeId` (relación `Recipe.aiGeneration`) |

`ai_generation.proposal` guarda en estas filas la receta propuesta, antes de los cambios del
profesional.

### Lo que sigue diferido

| Atributo | Destino |
|---|---|
| PLAN.validado_en, PLAN.consulta_id, PLAN.nota_interna | Sin cambios respecto del Incremento 3. |

## Consecuencias

- `schema.prisma` es el modelo lógico vigente de los Incrementos 1 a 4.
- La integridad del vínculo y de las fechas no depende de la aplicación. Los `CHECK`, la
  `UNIQUE` y la FK compuesta tienen pruebas de integración contra Postgres en
  `plan.repository.int.test.js`, incluido el borrado en cascada de un paciente con planes
  vinculados.
- Los `CHECK` de T72 y el `UNIQUE` del registro también tienen pruebas de integración en
  `plan.repository.int.test.js`. Una aprobación que no puede escribir su registro no deja
  el plan aprobado.
- Los `CHECK` de T69 tienen las suyas en `recipeGeneration.service.int.test.js`.
