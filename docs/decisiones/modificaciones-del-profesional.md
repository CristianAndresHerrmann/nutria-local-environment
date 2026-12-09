# Modificaciones del profesional antes de aprobar

**Fecha:** 09/12/2026
**Tarea relacionada:** T72

## Contexto

RF-41 pide registrar, para cada generación asistida, el contexto enviado, la respuesta, el
resultado de las validaciones y "las modificaciones relevantes realizadas por el
profesional antes de la aprobación del plan". Las tres primeras ya estaban en
`ai_generation` (T37, T50). La cuarta quedó diferida: el Anexo A la prevé como
`GENERACION_IA.modificaciones_profesional`, y DA-61 dejó el registro dentro de la
transacción de la aprobación (`planRepository.approve`). Es también un insumo de
evaluación: cuánto cambia el profesional la propuesta (T77 y el informe).

Hasta T72 no había contra qué comparar:

- `ai_generation` guarda la respuesta cruda del proveedor (`raw_response`), con los
  códigos cortos del contexto (`A12`, `R3`), y el contexto enviado (`context_sent`), sin
  ids internos (RNF-07). El mapa de códigos a alimentos, grupos y recetas se arma en cada
  generación y no se guarda.
- El borrador se pisa en cada guardado: `replaceDraft` reemplaza los textos y vuelve a
  crear comidas, opciones e ítems con ids nuevos. Después del primer guardado, la
  propuesta resuelta ya no está en la base.
- Las recomendaciones clínicas las copia el backend del catálogo (DA-43) y no están en la
  respuesta cruda.

## Alternativas consideradas

- **Un evento por guardado.** Registra la diferencia de cada `PUT`. Da el historial
  completo de la edición, pero escribe en cada guardado, crece con cada borrador y suma
  código en la edición. RF-41 pide lo relevante antes de aprobar, no el historial, y DA-61
  ya descartó una versión por guardado.
- **Reconstruir la propuesta desde `raw_response`.** No agrega columnas. Pero habría que
  resolver los códigos contra los nombres de `context_sent`, contra un catálogo que pudo
  cambiar o dar de baja alimentos y recetas desde la generación. Las clínicas tampoco
  están ahí.
- **Una columna en GENERACION_IA, como el Anexo A.** Un plan copiado de otro (RF-42) no
  tiene generación propia, así que su aprobación no tendría dónde registrarse.
- **Una copia sin diferencia.** Más simple, pero pierde lo que el profesional ajusta de
  una versión a la siguiente, que es justamente lo que RF-42 vincula.
- **Emparejar los hallazgos uno a uno.** Diría qué hallazgo puntual se levantó. Sus ids,
  la opción y el ítem a los que apuntan cambian en cada guardado, y el mensaje incluye la
  posición. El emparejamiento sería frágil y no aporta a la métrica.
- **Una tabla relacional para la propuesta** (comida, opción e ítem, como el plan). Más
  estructura y más escritura en la generación, para algo que nunca se edita ni se valida.

## Decisión

1. **Diferencia al aprobar.** La aprobación compara el plan que se aprueba con una línea
   base y guarda un resumen estructurado. No hay escritura extra en cada guardado.
2. **La línea base se guarda al generar.** `ai_generation.proposal` (jsonb) guarda la
   propuesta tal como se creó el borrador: los siete textos (incluidas las clínicas
   copiadas), las comidas, las opciones y los ítems resueltos con el nombre del alimento,
   del grupo o de la receta, y el conteo de los hallazgos iniciales por severidad y tipo.
   Se escribe en la misma transacción que el borrador. Es traza, como `context_sent` y
   `retrieval`: nunca se lee para mostrar ni para validar un plan, que sigue siendo
   relacional. CHECK `ai_generation_proposal_chk`: solo en una generación exitosa.
3. **Contra qué se compara.**
   - Un plan generado se compara contra la propuesta de su generación (`ai_generation`).
   - Un plan copiado se compara contra su plan de origen (`previous_plan`), que está
     aprobado y no cambia. Mide el ajuste de cada versión.
   - Un plan generado antes de T72 no tiene propuesta guardada. Igual se registra la
     aprobación, con línea base `unavailable`, sin conteos ni detalle.
4. **Tabla `plan_modification`**, una fila por plan aprobado (`UNIQUE plan_id`), vinculada
   al plan y, si corresponde, a la generación (`ai_generation_id`). Ajusta el Anexo A.
5. **Cómo se compara** (`src/domain/trazabilidad/planModifications.js`, funciones puras):
   - Dos ítems son el mismo si referencian lo mismo: tipo más alimento, grupo, receta o
     texto no reconocido.
   - Las comidas se emparejan por tipo. Una que está de un solo lado cuenta como agregada o
     quitada, con todos sus ítems.
   - Las opciones de una comida se emparejan de forma voraz por la mayor cantidad de ítems
     en común, con la cercanía de posición como desempate, y las que quedan, en orden.
     Quitar la primera opción no desalinea las demás. Las que sobran son opciones agregadas
     o quitadas.
   - En cada par de opciones, un ítem quitado y uno agregado cuentan como un reemplazo.
     Cada ítem de la línea base se conservó, se quitó o se reemplazó (CHECK
     `plan_modification_counts_chk`).
   - Un texto está editado si cambia sin contar los espacios de los extremos. También se
     cuentan las indicaciones de comida y las descripciones de opción editadas (en el
     detalle) y las citas quitadas (T50).
   - Los hallazgos se registran como conteo por severidad y tipo, en la línea base y en la
     aprobación. Como aprobar exige cero bloqueos, los bloqueos levantados son los de la
     línea base.
6. **Proporción de ítems modificados por plan** = (quitados + reemplazados) / ítems de la
   línea base. Los agregados se informan aparte. 0 si la línea base no tenía ítems.
7. **Consulta.** `GET /patients/:id/plans/:planId/trace` devuelve la generación completa y el
   registro, con la proporción calculada. Va en una ruta aparte y no en el plan, con el
   criterio de `medicion-de-la-generacion.md`: la traza no es parte del plan y el editor no
   la usa. El aislamiento es el de los planes: otro nutricionista u otro paciente, `404`;
   un administrador, `403`.
8. **Métrica agregada para T77 y el informe**: una consulta sobre las columnas de conteo,
   sin script propio. Se corre con `npm run db:shell`:

   ```sql
   SELECT
     m.baseline,
     count(*) AS planes,
     round(avg(CASE WHEN m.baseline_item_count = 0 THEN 0
       ELSE (m.removed_item_count + m.replaced_item_count)::numeric / m.baseline_item_count END), 3) AS proporcion_media,
     round(percentile_cont(0.5) WITHIN GROUP (ORDER BY CASE WHEN m.baseline_item_count = 0 THEN 0
       ELSE (m.removed_item_count + m.replaced_item_count)::numeric / m.baseline_item_count END)::numeric, 3) AS proporcion_mediana,
     round(avg(m.added_item_count), 2) AS agregados_medios,
     round(avg(cardinality(m.edited_text_fields)), 2) AS textos_editados_medios,
     count(*) FILTER (WHERE m.kept_item_count = m.baseline_item_count AND m.added_item_count = 0
       AND cardinality(m.edited_text_fields) = 0) AS aprobados_sin_cambios
   FROM plan_modification m
   JOIN plan p ON p.id = m.plan_id
   GROUP BY m.baseline
   ORDER BY m.baseline;
   ```

   Para una cuenta, se agrega `WHERE p.nutritionist_id = '<id>'`. La fila `unavailable`
   cuenta los planes sin línea base, y sus métricas quedan vacías.

## Consecuencias

- Cada aprobación deja su registro, en la misma transacción. Si la aprobación falla
  (`PLAN_CHANGED`, bloqueo, falta de confirmación), no queda nada. El repositorio rechaza
  aprobar sin registro.
- Las generaciones exitosas pesan más: `proposal` repite el contenido del borrador inicial
  (del orden de unos pocos KB por plan). Es el costo de poder comparar.
- La comparación es por referencia, no por contenido: cambiar el alimento de un ítem por
  otro de la misma categoría cuenta como un reemplazo, aunque la composición no cambie.
  Reordenar ítems dentro de una opción no cuenta como cambio.
- Una opción reescrita entera, sin ítems en común, se empareja por posición: sus ítems
  cuentan como reemplazos, no como una opción quitada y otra agregada.
- Los planes aprobados antes de T72 no tienen registro, y los generados antes de T72 que se
  aprueben después quedan con línea base `unavailable`. En staging solo hay datos de
  prueba de las nutricionistas.
- La traza expone `context_sent` y `raw_response` al nutricionista dueño del plan. Son
  datos anonimizados de su propio paciente (RNF-07) y la ruta filtra por nutricionista.
- No hay pantalla en el frontend: la card no la pide. Si se quisiera mostrar un resumen en
  el plan aprobado, sale de esta misma ruta.
- Modelo y restricciones en `ajustes-al-modelo-del-anexo-a-incremento-4.md`.
