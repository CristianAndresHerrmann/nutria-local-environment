# Objetivos múltiples y población del paciente en la recuperación del RAG (`consulta_v3`)

**Fecha:** 09/12/2026
**Tarea relacionada:** T79
**Modificada por:** DA-71 (T86, `consulta_v5`). Una población o un objetivo sin guía propia ya no suma
consultas: lo cubren las de base.

## Contexto

DA-49 dejó una sola categoría de objetivo, con dos valores (`lose_weight` y `other`), porque solo
"bajar de peso" tenía pautas (T57). En la práctica los objetivos son otros (subir de peso,
masa muscular, ordenar las comidas) y a menudo varios a la vez, y "otro" no le da a la
recuperación nada para buscar. Tampoco viajaban la edad ni el embarazo o la lactancia, que
cambian la alimentación indicada. `docs/corpus-rag.md` dejaba estas poblaciones pendientes
hasta tener el dato del paciente y un disparador en la consulta.

## Alternativas consideradas

- **Seguir con dos categorías** (DA-49). La recuperación no distingue a quien quiere subir de
  peso de quien quiere ordenar las comidas.
- **Una categoría única de una lista amplia.** Obliga a elegir entre objetivos que conviven
  (subir de peso y mejorar hábitos).
- **Enviar la fecha de nacimiento o las fechas del embarazo.** Son datos personales (RNF-07).
- **Embarazo y lactancia como condición del paciente.** Las condiciones son alimentos, grupos o
  patologías del catálogo, y el estado fisiológico tiene un período que cambia con el tiempo.

## Decisión

- **Categorías de objetivo, con selección múltiple:** `goalCategories` reemplaza a
  `goalCategory`, con Bajar de peso, Mantener el peso, Subir de peso, Aumentar masa muscular,
  Rendimiento deportivo, Mejorar hábitos u ordenar las comidas y Otro. Bajar, mantener y subir
  de peso son excluyentes entre sí, con error por campo en Zod y un CHECK en la base. La
  migración copia la categoría que tenía cada paciente.
- **Las categorías sin guía oficial no suman pautas ni reglas:** consultan solo los documentos
  generales. CM-08 sigue aplicando las pautas OBE solo con `lose_weight`.
- **Estado fisiológico del paciente** (requerimiento nuevo, sin número asignado todavía):
  embarazo o lactancia, con fecha de inicio y de fin. En embarazo la fecha de fin es la probable
  de parto y es obligatoria; en lactancia es opcional. Hay CHECKs que exigen que el estado y su
  inicio vayan juntos y que el fin no sea anterior al inicio.
- **Población:** el backend calcula a la fecha de la generación la franja de edad (niñez hasta
  los 9 años, adolescencia de 10 a 17, persona mayor desde los 60; constantes en
  `src/utils/age.js`) y el estado vigente. Viaja como `population` (`child`, `adolescent`,
  `older_adult`, `pregnancy`, `lactation`), sin la fecha de nacimiento ni las fechas del estado.
- **`consulta_v3`:** cada población y cada objetivo con persona suman tres consultas, en sus
  alcances más los generales. El orden es patologías, poblaciones, objetivos, restricciones y
  base. Las tablas `ALCANCES_POR_POBLACION` y `ALCANCES_POR_OBJETIVO` son:
  - `older_adult` → `personas_mayores`;
  - `pregnancy` → `embarazo`;
  - `lactation` → `lactancia`;
  - `lose_weight` → `lose_weight`;
  - todas las demás → solo los generales.
  Mejorar hábitos y "otro" no suman consultas: las de base ya cubren una alimentación saludable.
- El contrato cambia en los dos repos (`goal_categories` y `population`), y la plantilla no: el
  contexto llega entero al prompt.
- El seed suma casos ficticios:
  - C9: persona mayor que quiere subir de peso, con un rechazo y una intolerancia;
  - C10: embarazo;
  - C11: lactancia;
  - C12: adolescente con rendimiento deportivo.
  C1 a C8 reciben categorías según su objetivo.
- Las fechas de nacimiento y del estado fisiológico de los casos del seed son relativas al día
  en que se carga. Con fechas fijas, la población de un caso cambia con el tiempo: el embarazo
  de C10 vencía en mayo de 2027 y C12 cumplía 18 años en 2028, y las mediciones dejaban de ser
  comparables. Cada caso conserva la edad que tenía el 10/12/2026. C3 (67 años) ya cuenta como
  persona mayor desde la medición `t79-poblaciones-corpus-v3`.

No agrega ninguna regla clínica.

## Consecuencias

- El corte de 60 años sigue a la definición del Manual de personas mayores del MSAL y queda a
  confirmar con la nutricionista en T65.
- Embarazo y lactancia tienen restricciones de inocuidad (listeriosis, toxoplasmosis). Si se
  quieren controlar, van al motor determinístico como reglas con ficha, no al RAG.
- **Menores de 2 años:** la GAPA no aplica y no hay guía en el corpus. Un menor de 2 años queda
  como `child` y recibe solo los generales.
- Al cambiar de rama con la base local compartida, una rama sin esta migración no
  conoce `goal_categories`.
- Modifica DA-49 y CM-08.
