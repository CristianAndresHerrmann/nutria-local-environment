# Comida comprada armada con el catálogo y recetas sin repetir (plantilla v5)

**Fecha:** 13/11/2026
**Tarea relacionada:** T59

## Contexto

En la línea de base de T58, los únicos bloqueos eran texto libre de comida comprada: platos de
rotisería en C3, que no cocina, y el menú del comedor escolar en C7. El texto libre bloquea
porque no se puede validar (DA-26), y esa barrera no se toca (DA-30). El IA3 dejó como pendiente
"la incorporación al catálogo de las comidas que se realizan fuera del hogar". Además, 35 % de
las propuestas repetían una receta entre comidas.

## Alternativas consideradas

- **Ítems de catálogo para la comida comprada** ("Pollo de rotisería", "Menú escolar"). Serían
  datos V que nadie validó, y un "menú escolar" no tiene composición conocida.
- **Un ítem de nota que no bloquee.** Cambiaría la barrera de seguridad del texto libre.
- **Controlar las repeticiones en el contrato** (salida inválida si se repite una receta).
  Descartaría propuestas enteras con costo, por algo que no es un riesgo clínico.
- **Una regla en la plantilla**, para las dos cosas.

## Decisión

Plantilla `plan_proposal_v5`, la v4 con dos reglas:

- Si el paciente compra comida hecha o come donde no elige el menú, esa opción se arma con
  alimentos o grupos del catálogo que describan qué conviene elegir, y la descripción lo aclara
  ("Se puede comprar hecho", "Elegir en el comedor"). El texto libre sigue bloqueando.
- Una receta no se repite en dos opciones de la misma propuesta.

El contrato no cambia.

## Consecuencias

- **El pendiente del IA3 queda atendido sin ítems nuevos de catálogo.** En la corrida del paso 2
  (13/11/2026, N=10, 8 casos), ninguna propuesta tiene texto libre y ninguna bloquea (100 %,
  antes 98,8 %).
- **Las repeticiones bajan de 35 % a 5 % de las propuestas.** Quedan 4, 3 de ellas entre
  desayuno y merienda. El "sin repeticiones" de la card no se cumple del todo. Si repetir entre
  desayuno y merienda es aceptable, es una pregunta para T65.
- **Sube la cantidad de opciones incompletas,** de 21 a 86 advertencias de composición, casi
  todas en C3 y C7. La IA arma la comida comprada con grupos amplios ("Verduras", "Arroz y
  granos"), que no garantizan la categoría (DA-30), y no lo puede saber, porque los grupos viajan
  sin categorías. No es un riesgo clínico (advertencia, no bloqueo), pero en C3 la verdura de
  almuerzo y cena según las pautas cae de 97 % a 35 %. T60 suma las categorías de cada grupo al
  contexto y se mide contra esta corrida.
- La plantilla vigente pasa a ser la v5. Actualiza DA-12 y DA-43.
