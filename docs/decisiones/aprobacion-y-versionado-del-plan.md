# Aprobación, inmutabilidad y versionado del plan

**Fecha:** 09/12/2026
**Tarea relacionada:** T63

## Contexto

Hasta el Incremento 3 el plan solo tenía el estado `draft`. La aprobación no existía, así
que un hallazgo bloqueante marcaba el problema pero no impedía nada
(`restricciones-de-lo-ofrecido-a-la-ia.md`, `selector-de-recetas-y-objetivo-en-la-generacion.md`).
Los requerimientos que T63 tiene que cumplir son estos:

- RF-42: un plan aprobado no se modifica, y los ajustes posteriores van en un plan nuevo
  vinculado al anterior.
- RF-44: la composición advierte pero no bloquea.
- RF-45: si faltan datos clínicos, aprobar exige una confirmación explícita.
- RF-46: un bloqueo se levanta solo corrigiendo lo que lo produce.
- RF-48: hay dos estados, borrador y aprobado, sin revisión ni entregado.
- RF-53: las fechas de aprobación y de primera exportación se registran solas.

La card dejaba dos preguntas para esta decisión: cuántos borradores puede haber por
paciente y cómo se muestra el plan vigente, y cómo se numera la versión.

## Alternativas consideradas

- **Un solo borrador por paciente.** Generar o copiar con un borrador abierto daría 409.
  Obliga a descartar borradores, y descartar exige borrarlos. Borrar un plan arrastra la
  traza de su generación (`ai_generation` cae en cascada, y su CHECK de DA-31 no deja
  desvincularla).
- **Borrar o descartar borradores.** El borrado físico pierde la traza (RF-41, RNF-11).
  El descarte lógico (`discarded_at`) funciona como un estado más, y RF-48 no lo prevé.
- **Versión por cadena de planes vinculados.** Cada generación empieza en 1, así que dos
  cadenas del mismo paciente repiten números y el listado se vuelve ambiguo.
- **Versión asignada al aprobar.** Solo numera los aprobados y deja a los borradores sin
  número. Pierde sentido si los borradores no se borran.
- **Copiar también desde un borrador.** Permite probar variantes sin pisar el original,
  pero un borrador ya se edita: la copia es un segundo borrador casi igual, el historial
  se llena de versiones que no se aprueban, y la copia de un borrador de IA sin revisar
  ya no se distingue de uno revisado. Para otra variante se genera otra propuesta.
- **Una versión por cada guardado del borrador.** Da el historial completo de ajustes, pero
  genera muchas versiones y cambia el flujo del editor.
- **Copiar las citas del RAG en el plan nuevo.** Las citas cuelgan de la generación que las
  produjo. Duplicarlas en un plan sin generación propia mezcla la traza de dos planes.

## Decisión

1. **Estados.** `plan_status` suma `approved`. Un plan aprobado es inmutable. El plan
   vigente es el último aprobado del paciente: el listado lo calcula (`current`) y no es
   un estado.
2. **Borradores.** Puede haber varios por paciente y no se borran: quedan como historial
   versionado.
3. **Versión.** Numera los planes de cada paciente desde 1, en el orden en que se crean
   (generados o copiados), con `UNIQUE (patient_id, version)`. La fila del paciente se
   bloquea al calcular el número, así dos generaciones simultáneas no lo repiten. Como no
   se borran planes, la numeración no tiene huecos.
4. **Aprobar** (`POST /patients/:id/plans/:planId/approve`):
   - El servidor revalida el plan con las condiciones vigentes del paciente. Con un
     hallazgo bloqueante responde `409 PLAN_HAS_BLOCKING_FINDINGS` (`details.blockingCount`)
     y guarda los hallazgos recién calculados, para que el editor muestre el motivo. Las
     advertencias (regla `moderate`, composición, receta fuera de su comida) no frenan.
   - RF-45: si el paciente no tiene patologías, alergias, intolerancias ni medicación
     (la regla de DA-22, `isMissingClinicalData`), exige `confirmMissingClinicalData: true`
     y guarda la fecha en `missing_data_confirmed_at`. Sin la confirmación responde `400`
     en ese campo.
   - Registra `approved_at` (RF-53). Los hallazgos de la revalidación quedan con el plan
     aprobado: abrirlo no lo revalida.
   - La escritura filtra por dueño, estado `draft` y la fecha de modificación que leyó el
     servicio. Si el borrador se editó en el medio, responde `409 PLAN_CHANGED`. Si ya
     estaba aprobado, `409 PLAN_APPROVED`.
   - El registro de las modificaciones del profesional (RF-41, T72) se escribe en esta
     misma transacción.
5. **Inmutabilidad.** `PUT` sobre un aprobado responde `409 PLAN_APPROVED`. Lo controla el
   servicio y, además, el repositorio: `replaceDraft`, `replaceFindings` y `approve` llevan
   `status = draft` en el where. Es el mismo doble resguardo que el aislamiento.
6. **Plan nuevo a partir de un aprobado** (`POST /patients/:id/plans/:planId/copy`).
   - Solo desde un plan aprobado: un borrador se edita directamente, y copiarlo responde
     `409 PLAN_NOT_APPROVED`. Crea un borrador con la versión siguiente y
     `previous_plan_id` apuntando al aprobado de origen, que no cambia.
   - Copia los textos, las comidas, las opciones y los ítems, con las copias del catálogo
     que ya tenían (DA-16), y revalida el plan nuevo con las condiciones actuales.
   - No copia las citas ni la traza de la generación: quedan en el plan de origen, al que
     se llega por el vínculo.
   - La generación sigue creando planes sin vínculo. El aviso de borrador generado con IA
     se muestra solo en esos: una copia sale de un plan que el profesional ya aprobó.

## Consecuencias

- "Bloqueante" pasa a impedir algo: aprobar. Un plan aprobado conserva los hallazgos que
  tenía al aprobarse, aunque después cambien las condiciones del paciente o el catálogo.
  Para ajustarlo hay que crear un plan nuevo, que se revalida al crearse.
- El historial del paciente puede acumular borradores que no se usaron. El listado los
  ordena por versión y marca el vigente. Si hiciera falta ocultarlos o descartarlos, sería
  una tarea aparte con su propia decisión sobre la traza.
- La copia de DA-16 se congela con la aprobación. En un borrador, guardar rearma la copia
  desde el catálogo vigente (`curado-del-catalogo-por-el-administrador.md`); en un
  aprobado, ya no se rearma.
- `first_exported_at` existe desde esta migración, pero la completa T64. El CHECK
  `plan_first_export_chk` impide exportar un borrador también en la base (RF-49).
- T72 se engancha en `planRepository.approve`, dentro de la transacción de la aprobación.
- Crear un plan sin generación con IA (un borrador vacío) no forma parte de esta decisión.
  Queda propuesto como card aparte.
- Modelo y restricciones en `ajustes-al-modelo-del-anexo-a-incremento-4.md`.
