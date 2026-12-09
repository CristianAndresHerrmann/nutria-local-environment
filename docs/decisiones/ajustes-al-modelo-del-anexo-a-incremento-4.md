# Ajustes al modelo de datos del Anexo A — Incremento 4

**Fecha:** 09/12/2026
**Tarea relacionada:** T63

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

### Lo que sigue diferido

| Atributo | Destino |
|---|---|
| GENERACION_IA.modificaciones_profesional | T72: el registro de las modificaciones previas a la aprobación (RF-41), en la transacción de la aprobación. |
| PLAN.validado_en, PLAN.consulta_id, PLAN.nota_interna | Sin cambios respecto del Incremento 3. |

## Consecuencias

- `schema.prisma` es el modelo lógico vigente de los Incrementos 1 a 4.
- La integridad del vínculo y de las fechas no depende de la aplicación. Los `CHECK`, la
  `UNIQUE` y la FK compuesta tienen pruebas de integración contra Postgres en
  `plan.repository.int.test.js`, incluido el borrado en cascada de un paciente con planes
  vinculados.
