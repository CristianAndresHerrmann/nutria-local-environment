# Equipamiento y minutos por día para cocinar, estructurados (plantilla v8)

**Fecha:** 14/11/2026
**Tarea relacionada:** T62

## Contexto

El equipamiento y el tiempo de cocina eran texto libre que solo leía la IA (RF-08). En la línea
de base de T58, C1, sin horno y con 20 minutos por día, recibía recetas de horno, y en el paso 4
el 14,6 % de las recetas propuestas superaba el tiempo del caso. El único filtro determinístico
era `cooks` (RF-38). T58 medía la factibilidad con un perfil de prueba por caso, a la espera de
estos datos.

## Alternativas consideradas

- **Leer el texto libre** ("Anafe y microondas"). Automático, pero frágil: "Cocina la madre, 30
  minutos por día" o "más los domingos" no se interpretan bien.
- **Filtrar también por tiempo.** Dejaría afuera recetas que el paciente puede hacer el fin de
  semana, y el tiempo diario no es un tope por receta.
- **Una lista de equipos.** Más general, pero los métodos de cocción del catálogo son tres
  (horno, anafe, microondas) más "sin cocción".

## Decisión

- **Modelo:** `hasOven`, `hasStovetop` y `hasMicrowave` (booleanos opcionales) y
  `cookingMinutesPerDay` (entero de 1 a 1440, con CHECK) en `Patient`, además del texto. Migración
  `agrega_equipamiento_y_tiempo_de_cocina_al_paciente`.
- **Filtro determinístico por equipamiento** (`fitsEquipment`, en `recipeConditionFilter.js`):
  en la generación (`allowedCatalog`) y en el selector del editor (`GET /recipes?patientId=`),
  una receta cuyo método necesita un equipo que el paciente marcó como ausente no se ofrece. Solo
  un `false` excluye: `null` es "sin dato", como `cooks`.
- **El tiempo no filtra:** viaja a la IA como `cooking.minutes_per_day`, y la plantilla
  `plan_proposal_v8` le pide preferir recetas que no lo superen, y usar una más larga solo si el
  paciente tiene más tiempo algún día, aclarándolo en la opción.
- **Frontend:** tres selectores Sin dato, Sí o No y un campo numérico en Contexto de cocina.
- **Medición:** el perfil de factibilidad sale de estos datos (`feasibilityProfile`), y se quita
  el perfil de prueba de `clinical-cases.js`.

No agrega ninguna regla clínica.

## Consecuencias

- **En la corrida del paso 5** (14/11/2026, N=10, 8 casos), ninguna receta propuesta necesita un
  equipo que el paciente no tiene, y las que superan su tiempo bajan de 14,6 % a 4,3 %. C1, sin
  horno, no recibe recetas de horno en la generación ni en el selector.
- **C1 sigue con 22 de 139 recetas por encima de sus 20 minutos:** muchas recetas sin gluten
  tardan 25.
- **Efecto no buscado: menos pescado en C7** (de 10 de 10 propuestas a 4). Las recetas de merluza
  tardan 35 y 40 minutos, y no hay una de pescado fresco más corta. Es una falta del catálogo de
  recetas (V), para T65 o para la generación de recetas (T69).
- **Revierte en parte la decisión de dejar el contexto de cocina como texto libre.** El texto se
  conserva para lo que no se estructura (lugar de compra, matices).
- **El contrato cambia en los dos repos** (campos opcionales): `nutria-ia` se despliega primero.
  En staging hace falta la migración, que corre sola al arrancar el backend, y cargar los datos
  de los pacientes existentes, que quedan en "sin dato".
- Modifica RF-08 y RF-28. Actualiza DA-12 y DA-23.
- **Modificada por DA-50** ([tiempo de la receta como referencia](tiempo-de-la-receta-como-referencia.md)):
  el tiempo de la receta no es un límite del paciente, porque puede cocinarla otra persona. La
  plantilla v9 deja de pedir que se prefieran recetas dentro de los minutos por día, y la medición
  deja de contar como infactible una receta que los supera. El filtro por equipamiento no cambia.
