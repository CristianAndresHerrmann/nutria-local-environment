# Categoría del objetivo del paciente

**Fecha:** 14/11/2026
**Tarea relacionada:** T61

## Contexto

El objetivo del paciente es texto libre. La consulta de recuperación del RAG no puede usar texto
libre del paciente (RNF-07, T45), y sin una categoría no se puede medir la generación por
objetivo: T58 identificaba "bajar de peso" en el texto (CM-08, V). Las pautas de T57 solo
documentan un objetivo, "bajar de peso" (OBE). Los demás no tienen guía oficial en el corpus.

## Alternativas consideradas

- **Una lista cerrada amplia** (bajar, mantener o subir de peso, aumentar masa muscular, mejorar
  el tránsito, ordenar las comidas, otro), como propone la respuesta tentativa de CM-08. Daría
  categorías sin pautas ni fuente, y la card pide no inventarlas.
- **Reemplazar el texto por la categoría.** Se perderían los matices que escribe el profesional.
- **Seguir infiriendo la categoría del texto.** No sirve para la recuperación, que no puede leer
  el texto libre.

## Decisión

- `Patient.goalCategory`, opcional, con el enum `GoalCategory`: `lose_weight` (Bajar de peso) y
  `other`. Solo los objetivos con pautas documentadas, más "otro". Sumar una categoría requiere
  sus pautas con fuente (T57). El texto libre se conserva. Migración
  `agrega_categoria_de_objetivo_al_paciente`.
- Viaja a `nutria-ia` como `goal_category`. La plantilla no cambia.
- La ficha del frontend suma un selector "Categoría del objetivo" (Sin dato, Bajar de peso,
  Otro), y el detalle la muestra.
- CM-08: las pautas OBE se aplican según la categoría. Un paciente sin categoría cae al criterio
  de T58 (el texto). El experimento de objetivo cambia también la categoría.
- El seed le da `lose_weight` a C8 y `other` a los demás casos.

No agrega ninguna regla clínica.

## Consecuencias

- **En la corrida del paso 6** (14/11/2026, N=10, 8 casos), ningún indicador cambia más allá del
  ruido. La categoría repite lo que ya decía el texto. Fue la última corrida sin RAG del plan de
  mejora y la referencia del RAG (T51) hasta el paso 7 (DA-50).
- **El experimento de objetivo con categoría** confirma que el objetivo cambia poco la propuesta.
  Las pautas por objetivo son el terreno del RAG, que tiene OBE en el corpus inicial.
- **La recuperación del RAG (T45, T49) puede usar la categoría,** sin texto libre del paciente.
- **Los pacientes existentes quedan sin categoría:** en staging hay que cargarla.
- **El contrato cambia en los dos repos** (campo opcional): `nutria-ia` se despliega primero.
- Modifica CM-08 (`pautas-de-adecuacion.md`). Completa DA-28 y DA-44.
