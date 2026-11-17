# Composición esperada, categorías de los grupos e ingredientes de las recetas en el contexto de la IA (plantilla v7)

**Fecha:** 13/11/2026
**Tarea relacionada:** T60

## Contexto

La IA armaba opciones incompletas: en la línea de base, el 55 % de las opciones armadas con
alimentos sueltos tenía una advertencia de composición. No conocía la composición esperada, que
solo valida el motor. De cada receta recibía el nombre, la comida, la cocción y el tiempo, así
que elegía por el nombre. El paso 2 (DA-45) mostró un tercer hueco: para la comida comprada, la
IA usaba grupos amplios ("Verduras", "Arroz y granos") que no garantizan la categoría, porque
un ítem de grupo aporta solo lo que comparten todos sus alimentos (DA-30), y los grupos viajaban
sin categorías.

## Alternativas consideradas

- **Escribir la composición esperada en la plantilla.** Quedaría duplicada con
  `mealComposition.js`, y un cambio de la configuración no llegaría a la IA.
- **Enviar los ingredientes con su nombre.** Más claro para el modelo, pero repite texto que ya
  viaja en el catálogo. DA-39 lo había descartado por los tokens.
- **Que el backend complete las opciones incompletas.** Sería el sistema decidiendo contenido.

## Decisión

El contexto de `POST /plan-proposals` suma tres campos opcionales:

- `expected_composition`: las categorías esperadas por tipo de comida, desde `MEAL_COMPOSITION`
  (`src/domain/reglas/mealComposition.js`), la misma configuración con la que valida el motor.
- `catalog.food_groups[].categories`: lo que garantiza un ítem del grupo, calculado con
  `groupCategories` del motor (`itemCategories.js`).
- `candidate_recipes[].ingredients`: los ingredientes como códigos de `catalog.foods`. Un código
  que no está da `422`.

La plantilla `plan_proposal_v7` (la v6 con dos reglas) pide cubrir la composición esperada
sumando las categorías de los ítems, aclara que un grupo sin la categoría no la cubre, y pide
elegir las recetas por sus ingredientes. No agrega ninguna regla clínica: el motor sigue
validando igual.

## Consecuencias

- **En la corrida del paso 4** (13/11/2026, N=10, 8 casos), las armadas incompletas bajan de
  50,8 % a 7,6 % (cierre de T60: ≤ 10 %), y las propuestas sin ningún hallazgo suben de 48,8 % a
  80 %. La verdura en almuerzo y cena vuelve al 99,8 %: la IA usa subgrupos.
- **Quedan 8 advertencias,** todas por "Arroz y granos" como hidrato, un grupo que no lo
  garantiza porque incluye los salvados.
- **Los tokens de entrada suben 17 %** y el costo por generación pasa de US$ 0,0024 a
  US$ 0,0028.
- **La hipótesis de las recetas de control no se pudo evaluar:** desde DA-45, C3 casi no usa
  recetas en almuerzo y cena.
- **El contrato cambia en los dos repos:** `nutria-ia` se despliega primero. Los campos son
  opcionales, así que un backend anterior sigue funcionando.
- Completa DA-28. Actualiza DA-12 y DA-39 (los ingredientes viajan, como códigos).
