# Medición de la reducción del 80 % del tiempo

Protocolo para comparar cuánto lleva armar un plan alimentario a mano y con NutrIA (T95). La parte a mano se mide
**antes** de entregar las cuentas (T90); la parte con NutrIA, en la validación final (T109).

Trazabilidad: Plan de Proyecto 2.2 y 5.6; Tabla 7 del IA2; riesgo 17.

## Qué se compara

**Plan terminado:** el que el profesional le entregaría a un paciente real. Vale igual para los dos lados:

- tiene desayuno, almuerzo, merienda y cena, con opciones para elegir;
- incluye las recomendaciones para ese paciente;
- respeta sus condiciones;
- está en el formato en que se entrega.

No se pide una cantidad de opciones, porque exigirla podría alargar el trabajo a mano y favorecer a NutrIA. Se
anota cuántas tiene cada plan.

**Casos:** tres pares equivalentes, en [`casos.md`](casos.md). A mano se usan A1, A2 y A3; con NutrIA, B1, B2 y B3.

## Cuándo corre el reloj

| Medida | Empieza | Termina |
|---|---|---|
| **A mano** | Ya leyó el caso y empieza a armar el plan | El documento está listo para entregar |
| **Con NutrIA** (principal) | Con la ficha ya cargada, pide la propuesta | El PDF está exportado |
| **Carga de la ficha** (aparte) | Abre el alta del paciente | Guardó la condición y la primera consulta |

- El tiempo con NutrIA incluye esperar a la IA, revisar, corregir y aprobar. Si genera más de una propuesta,
  cuentan todas.
- Las interrupciones se descuentan y se anotan.
- La carga va aparte porque a mano también se parte de datos ya tomados. El resultado se informa **con y sin**
  ella.

## Cómo se toma

**A mano, antes de T90**

1. Enviar [`pedido-de-tiempos.docx`](pedido-de-tiempos.docx) a cada nutricionista.
2. Estima los tres casos, sin armarlos.
3. Después arma de verdad el A2, con reloj y como trabaja siempre. Si usa una plantilla, un programa o una IA, lo
   anota: también es su forma habitual de trabajar.
4. Pasar los datos a la [tabla](#tiempos-a-mano). Si falta alguno, se anota el motivo.

**Con NutrIA, en T109**

1. Anotar cuántos planes hizo antes cada persona con el sistema.
2. Cada una hace B1, B2 y B3, con la versión etiquetada en T99. Se cronometran la carga y el plan, por separado.
3. Contrastar el cronómetro con las fechas que guarda el sistema: el pedido de la propuesta
   (`ai_generation.generated_at` menos `duration_ms`) y la primera exportación (`plan.first_exported_at`). Si difieren
   en más de un minuto y no es por una interrupción, se revisa la anotación.

## Cálculo

> Reducción = 1 − (tiempo con NutrIA ÷ tiempo a mano)

Se calcula por persona y por par. Para llegar al 80 %, un plan de 60 minutos a mano tiene que llevar 12 o menos.

- **Resultado principal:** la mediana de las tres reducciones del par 2, el único cronometrado de los dos lados. El
  objetivo se cumple si es del 80 % o más.
- **También se informan** los tres valores individuales y el resultado con la carga incluida.
- **Los pares 1 y 3 van aparte,** como referencia, porque el tiempo a mano es estimado. No se promedian con el 2.
- **Estimado contra real:** en A2 hay los dos tiempos de cada persona. La diferencia muestra cuánto confiar en sus
  otras dos estimaciones.
- **Si falta un tiempo cronometrado,** el resultado se informa con los que haya, sin completarlo con la estimación.

## Tiempos a mano

N1, N2 y N3 son los tres nutricionistas. Sus nombres no se escriben en el repo.

| Quién | Caso | Tipo | Minutos | Fecha | Opciones por comida | Plantilla, programa o IA | Interrupciones u observaciones | Si falta, motivo |
|---|---|---|---|---|---|---|---|---|
| N1 | A1 | Estimado | _pendiente_ | | — | | | |
| N1 | A2 | Estimado | _pendiente_ | | — | | | |
| N1 | A2 | **Cronometrado** | _pendiente_ | | | | | |
| N1 | A3 | Estimado | _pendiente_ | | — | | | |
| N2 | A1 | Estimado | _pendiente_ | | — | | | |
| N2 | A2 | Estimado | _pendiente_ | | — | | | |
| N2 | A2 | **Cronometrado** | _pendiente_ | | | | | |
| N2 | A3 | Estimado | _pendiente_ | | — | | | |
| N3 | A1 | Estimado | _pendiente_ | | — | | | |
| N3 | A2 | Estimado | _pendiente_ | | — | | | |
| N3 | A2 | **Cronometrado** | _pendiente_ | | | | | |
| N3 | A3 | Estimado | _pendiente_ | | — | | | |

## Tiempos con NutrIA (T109)

Todos cronometrados. Se completa en la validación final.

| Quién | Caso | Carga (min) | Plan (min) | Fecha | Versión | Planes hechos antes | Opciones por comida | Reducción sin carga | Reducción con carga | Observaciones |
|---|---|---|---|---|---|---|---|---|---|---|
| N1 | B1 | | | | | | | | | |
| N1 | B2 | | | | | | | | | |
| N1 | B3 | | | | | | | | | |
| N2 | B1 | | | | | | | | | |
| N2 | B2 | | | | | | | | | |
| N2 | B3 | | | | | | | | | |
| N3 | B1 | | | | | | | | | |
| N3 | B2 | | | | | | | | | |
| N3 | B3 | | | | | | | | | |

## Limitaciones que acompañan al resultado

- **Son tres personas y un par cronometrado.** Es una evaluación exploratoria: describe a estos tres profesionales,
  no a todos.
- **El orden es siempre el mismo,** primero a mano y meses después con NutrIA. En T109 ya van a tener práctica con
  el sistema, y se anota cuánta.
- **Los casos son parecidos, no idénticos.** Parte de la diferencia puede venir del caso.
- **El tiempo a mano lo toma cada persona,** sin que nadie la observe.
- **Más rápido no quiere decir mejor.** La calidad de los planes se revisa aparte, en T65.
