# El tiempo de la receta como referencia, no como límite (plantilla v9)

**Fecha:** 14/11/2026
**Tarea relacionada:** T62 (corrección)

## Contexto

DA-48 (T62) envió los minutos por día para cocinar a la IA, y la plantilla `plan_proposal_v8`
le pidió preferir recetas que no los superaran. La medición contaba una receta más larga que
esos minutos como infactible, igual que una sin el equipamiento. En la corrida del paso 5, C7
pasó de pescado en 10 de 10 propuestas a 4, porque las recetas de merluza tardan 35 y 40
minutos y C7 tiene 30.

Revisión del usuario (14/11/2026): que una receta supere los minutos del paciente no es un
problema, porque puede cocinarla otra persona. El tiempo de la receta es una referencia de la
receta, no del tiempo disponible del paciente.

## Alternativas consideradas

- **Sacar `cookingMinutesPerDay` del modelo.** Revierte una migración, el contrato y el
  frontend, y se pierde un dato que el profesional puede querer registrar.
- **Corregir solo la medición.** C7 seguiría con menos pescado por una regla de la plantilla
  que no responde a ningún criterio.

## Decisión

- **Plantilla `plan_proposal_v9`** (la v8 con dos cambios): la regla 17 dice que el
  `time_minutes` de una receta es una referencia y que no se descarta ni se evita una receta
  porque supere `minutes_per_day` o lo que diga `cooking_time`, porque puede cocinarla otra
  persona; la regla de los ítems de receta deja de pedir que se tenga en cuenta "el tiempo que
  tiene" el paciente. El contrato no cambia.
- **`cookingMinutesPerDay` se conserva** en la ficha y en el contexto, como dato.
- **Medición:** una receta es infactible solo si su método de cocción necesita un equipo que el
  paciente no tiene. Las que superan los minutos del paciente se cuentan solo como dato
  ("Superan los minutos del paciente (dato)"), y no se usan para aceptar ni rechazar un cambio.
  "Sin método de cocción" reemplaza a "Sin dato".
- El filtro por equipamiento de DA-48 no cambia.

No agrega ninguna regla clínica.

## Consecuencias

- **En la corrida del paso 7** (14/11/2026, N=10, 8 casos), contra el paso 6, ningún indicador
  de validez cambia más allá del ruido: 100 % sin bloqueantes, 78,8 % sin ningún hallazgo,
  10,1 % de armadas incompletas, 2,5 % de propuestas con recetas repetidas, 0 recetas sin el
  equipamiento.
- **C7 recupera el pescado:** 10 de 10 propuestas (5 de 10 en el paso 6, 4 de 10 en el paso 5).
- **Las recetas que superan los minutos del paciente suben de 3 % a 18,6 %** (C6, C7 y C8 cerca
  del 30 al 40 %). Es el efecto buscado: la IA ya no evita recetas por el tiempo.
- **Pasa a ser la línea de base sin RAG** contra la que se compara el RAG (T51).
- Modifica DA-48. Actualiza DA-12, DA-38 y DA-44.
