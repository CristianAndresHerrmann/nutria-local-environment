# Fruta fresca de postre como ítem en almuerzo y cena (plantilla v6)

**Fecha:** 13/11/2026
**Tarea relacionada:** plan de mejora de la generación, paso 3 (sin card)

## Contexto

En la línea de base de T58, la pauta que más fallaba era la fruta en almuerzo y cena. El plato de
DM2 completo quedaba en 2,5 % y el de OBE en 0 %, aunque vegetal e hidrato estaban en el 100 %.
La v4 (DA-43) le pedía a la IA sugerir la fruta de postre en las recomendaciones generales, y las
pautas cuentan ítems, no texto. Las dos fuentes S lo piden en el plato: DM2 p. 248 ("Se agrega una
porción de fruta") y OBE p. 33, imagen ("1 fruta como postre").

## Alternativas consideradas

- **Dejar la sugerencia en el texto** hasta que T65 confirme si la fruta es esperable en
  almuerzo y cena. El indicador seguiría en cero.
- **Que el backend agregue el grupo "Frutas frescas"** a cada opción. Es determinístico y no
  gasta tokens, pero es el sistema decidiendo contenido del plan, y tendría que replicar el
  criterio de las condiciones que alcanzan a las frutas.
- **Pedírselo a la IA como ítem**, con las mismas salvedades que la v4.

## Decisión

Plantilla `plan_proposal_v6`: la v5 con la regla 11 cambiada. En cada opción de almuerzo y cena,
la IA suma como ítem una fruta fresca de postre, un alimento o el grupo de frutas frescas. No lo
hace si la opción ya tiene fruta ni si una condición del paciente alcanza a las frutas. La
sugerencia en el texto desaparece. El contrato no cambia, y no se agrega ninguna regla: la fruta
no es una exigencia del motor (R-03 sigue igual).

## Consecuencias

- **En la corrida del paso 3** (13/11/2026, N=10, 8 casos), la fruta está en el 99,6 % de los
  almuerzos y el 100 % de las cenas, y en el 99,7 % de las comidas del plan. El plato de DM2
  completo sube de 6,5 % a 46,9 %, y el de OBE en C8, de 29 % a 68 %. Sin bloqueos ni
  repeticiones nuevas.
- **Las opciones son más largas:** casi todas las de almuerzo y cena suman un ítem.
- **La pregunta de T65 sigue abierta:** si la fruta es esperable en almuerzo y cena. Si la
  nutricionista dice que no, se vuelve a la sugerencia en el texto con una plantilla nueva.
- Modifica DA-43 (la fruta pasa del texto al ítem). Actualiza DA-12.
