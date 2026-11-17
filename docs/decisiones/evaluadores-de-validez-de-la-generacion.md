# Evaluadores de validez nutricional en la medición de la generación

**Fecha:** 13/11/2026
**Tarea relacionada:** T58

## Contexto

La medición de la generación ([DA de T41](medicion-de-la-generacion.md)) registra tiempo,
tokens, costo, si la salida cumplió el contrato y los hallazgos del motor. No dice si la
propuesta es nutricionalmente adecuada ni si el paciente la puede preparar. El Plan pide para
el Incremento 4 unos "evaluadores" que lo midan, y las cards siguientes (T55, T56, T59 a T62 y
el RAG) necesitan una vara para saber si cada cambio mejora la propuesta.

T57 dejó la vara escrita en [`pautas-de-adecuacion.md`](../pautas-de-adecuacion.md) (DA-41,
DA-42): cada pauta tiene un indicador sobre grupos, categorías o alimentos del catálogo. Además
la card pide medir:

- La composición por tipo de opción: receta o armada.
- Las recetas repetidas entre comidas de la misma propuesta.
- La factibilidad: recetas que el paciente no puede hacer por su equipamiento o su tiempo. El
  paciente no tiene esos datos estructurados hasta T62.
- Un experimento de objetivo: el mismo paciente con tres objetivos.
- N=10 en toda corrida que defina algo, y cada cambio medido solo contra la corrida anterior.

## Alternativas consideradas

- **Evaluar en el backend, al guardar el plan, como el motor de reglas.** El profesional vería
  el cumplimiento en el editor. En contra: DA-41 decidió que las pautas no tienen efecto en el
  editor, porque convertirlas en avisos inventaría restricciones (riesgo 15). Y la evaluación
  solo hace falta para comparar corridas.
- **Evaluar después, leyendo los JSON de las corridas.** Separa medir de evaluar, y permitiría
  reevaluar corridas viejas. En contra: el JSON guarda la propuesta compacta, por nombre, sin
  ids, categorías ni ingredientes. Habría que volver a leer el catálogo, y el de la corrida ya
  pudo haber cambiado.
- **Una lectura manual de cada propuesta.** Es lo que hacía el README hasta el 09/11 para los
  hallazgos y las recetas de control. No escala a 70 propuestas por corrida, y no es
  repetible.
- **Factibilidad desde el texto libre de la ficha** (`homeEquipment`, `cookingTime`). Sería
  automática, pero leería mal frases como "Cocina la madre, 30 minutos por día". Es T62 la que
  estructura esos datos.
- **Experimento de objetivo con pacientes extra en el seed.** No cambia datos durante la
  corrida, pero suma tres pacientes casi iguales a la cuenta y toca el seed y sus pruebas para
  un experimento.

## Decisión

La evaluación se hace en `measure-generation`, sobre cada propuesta válida y en el momento,
con el catálogo del motor que lee la validación del plan (`planValidation.service.loadInputs`).
No cambia la API, el editor ni el esquema.

- **Pautas** (`scripts/adequacy-guidelines.js`): todas las medibles de T57, PA-GEN-01 a 11,
  PA-DM2-01 a 06, PA-HTA-01 y 02, PA-CEL-01 y 02 y PA-OBE-01 a 07, con los criterios CM-01 a
  CM-10. Reutiliza `itemCategories` y `descendantIds`, el mismo criterio de "comprendido" que el
  motor.
  - Un indicador por plan da el porcentaje de propuestas que cumplen. Uno por opción, el
    porcentaje agrupado de las opciones de esas comidas. Lo que el documento pide "además" o
    "por componente" se informa aparte.
  - PA-HTA-01 y PA-OBE-03 remiten a las pautas que adoptan y no se recalculan. PA-GEN-11 queda
    descriptivo, por componente.
  - Si una pauta nombra un grupo o un alimento que no está en el catálogo, la medición se corta
    antes de llamar al proveedor.
  - La lectura "garantizada" de las pautas diarias no se mide: sigue tentativa hasta T65.
- **CM-08:** un objetivo que contiene "bajar de peso", sin distinguir mayúsculas, recibe las
  pautas OBE. Es V, y no hay otro objetivo con pautas.
- **Tipo de opción:** "receta" si la opción tiene al menos un ítem de receta (aparte se cuenta
  la que suma otros ítems, como una fruta de postre). "Armada" si solo tiene alimentos, grupos
  o texto libre.
- **Repeticiones:** una receta en más de una opción de la misma propuesta, separando entre
  comidas distintas y dentro de la misma comida.
- **Factibilidad:** un perfil de prueba por caso en `clinical-cases.js` (`feasibility`), con
  los métodos de cocción que permite su equipamiento y su tiempo de cocina por día. Una receta
  es infactible si su método no está entre esos, o si su `time_minutes` supera ese tiempo. C1
  no tiene horno y cocina 20 minutos. El seed no lo carga. (Desde DA-48 el perfil sale de la
  ficha del paciente, y desde DA-50 solo el equipamiento hace infactible una receta: las que
  superan los minutos del paciente se cuentan como dato, porque puede cocinarlas otra persona.)
- **Categorías por comida:** el porcentaje de opciones que aportan cada categoría, con el
  criterio del motor. Es la comparación del experimento de objetivo.
- **Hallazgos por tipo y severidad,** que antes se contaban a mano.
- **Experimento de objetivo:** `--goal`, repetible y con un solo caso. Antes de cada generación
  se cambia `patient.goal` con Prisma, en round-robin, y al final se restaura el original,
  también si la corrida falla. Se mide en C6, que no tiene condiciones, con "Bajar de peso",
  "Aumentar masa muscular" y "Comer más ordenado" (su objetivo, de control).
- **N=10 por defecto,** y cada card siguiente se mide sola, contra la corrida anterior.

## Consecuencias

- **La línea de base de validez es la corrida del 13/11/2026**
  ([README](../mediciones-de-generacion/README.md)). Las cards siguientes y el RAG se comparan
  con ella, con el mismo N, los mismos casos, el mismo modelo y la misma plantilla.
- **El evaluador es una copia en código de `pautas-de-adecuacion.md`.** Si cambia una pauta o
  un criterio, por ejemplo después de T65, hay que cambiar los dos.
- **El cumplimiento no es una validación clínica.** Las pautas son S, pero los criterios que las
  bajan al catálogo son V. Un 100 % dice que la propuesta cumple la traducción, no que sea
  adecuada para el paciente.
- **La factibilidad usa datos de prueba.** T62 los reemplaza por datos del paciente, y el
  evaluador pasa a leerlos de ahí. El tiempo se compara receta por receta con el tiempo diario:
  una receta de 15 minutos no es infactible aunque el día sume más.
- **El experimento cambia un paciente del seed durante la corrida.** El objetivo vuelve al
  original y la última actualización del paciente cambia. Si el proceso muere sin llegar al
  `finally`, `npm run db:seed` lo restaura.
- **Los JSON crecen:** cada generación guarda su evaluación completa, para poder releer un
  indicador sin repetir la corrida.
- Completa DA-41 (el contrato de T58 queda implementado) y la medición de T41. Actualiza DA-38.

## Ampliación: caso C8, intervalos y comparación (13/11/2026)

Primer paso del plan de mejora de la generación, antes de cambiar nada de la generación:

- **Caso C8, "Bajar de peso"**, ficticio y sin condiciones. Ningún caso de T41 tenía ese
  objetivo, el único con pautas propias (OBE), y OBE es una de las dos fuentes del corpus
  inicial del RAG. Sin C8, la línea de base no vería el efecto del RAG sobre esas pautas.
- **Intervalo de Wilson al 95 %** para sin bloqueantes y para cada indicador de pautas.
- **`--compare <JSON>`:** la diferencia con la corrida anterior, sobre los casos en común, con
  la marca "supera el ruido" cuando los intervalos no se solapan. Es conservador. El tiempo
  queda como informativo, porque depende de la franja horaria del proveedor.
- **Armadas incompletas:** opciones armadas con un hallazgo de composición, sobre las armadas.
  Es el criterio de cierre de T60.

La corrida de este paso es la nueva línea de base (8 casos). Contra la anterior, sobre los 7
casos en común, ningún indicador cambió más allá del ruido: el mismo sistema da el mismo
resultado, y la comparación no marca diferencias espurias.
