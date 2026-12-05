# Categorías del catálogo contrastadas con la GAPA

**Fecha:** 05/12/2026
**Tarea relacionada:** T56

## Contexto

Las categorías de los 232 alimentos comunes (`protein`, `carbohydrate`, `vegetable`,
`fiber`, `healthy_fat`, `infusion`, `complementary`) tienen origen V desde T28. Las propuso
el desarrollador a partir de los grupos de la GAPA, sin página. De ellas dependen:

- la composición de R-03 y R-04 (DA-29);
- lo que aporta un ítem de grupo (DA-30);
- lo que la IA entiende como plato completo, porque el contexto de la generación lleva las
  categorías de cada grupo (DA-47).

T56 compara la categoría de cada alimento con los grupos de la GAPA y su Manual, con cita y
página verificadas contra el texto extraído del corpus `datos-rag/`. Lo que la fuente
respalda pasa a S. Lo que no nombra, o lo que contradice otra fuente, queda V con su
pregunta para T65.

| Clave | Obra | Páginas |
|---|---|---|
| GAPA | Ministerio de Salud de la Nación. *Guías alimentarias para la población argentina* (documento técnico). 2016. | 26, 27, 105, 106, 109, 128, 163, 166, 167, 229, 230 |
| MAN | Ministerio de Salud de la Nación. *Manual para la aplicación de las Guías Alimentarias para la Población Argentina*. 2018. Página impresa (la del PDF va entre paréntesis). | 14 (13) a 94 (88) |

Las fichas de los grupos 1 y 3 del Manual son imagen y no están en el texto extraído. Esos
grupos se citan desde la GAPA p. 229, que define los seis grupos de la gráfica.

## Alternativas consideradas

- **Mantener Galletitas dulces simples y Bizcochos de grasa con `carbohydrate`.**
  - A favor: no cambia nada en el motor ni en la generación.
  - En contra: la GAPA los pone en el grupo de consumo opcional (pp. 106 y 167: "galletitas
    dulces", "panificados dulces o salados"), y el Manual pone los "bizcochos de grasa"
    entre los ultraprocesados (p. 18). Además, las pautas ya los cuentan como consumo
    opcional (PA-OBE-07): el catálogo los trataba como el hidrato del plato y las pautas,
    como algo a evitar.
- **Pasar a `complementary` todas las galletitas.**
  - En contra: GAPA p. 105 deja las galletitas fuera del grupo 2 pero las admite como
    reemplazo del pan ("la cantidad de galletas que pueden utilizarse para su
    reemplazarlo"). Además, 5 recetas comunes usan galletitas de agua, integrales, de
    salvado o sin TACC, y con `complementary` podrían quedar sin hidrato.
- **Mover papa, batata, mandioca y choclo a Cereales y derivados**, porque la GAPA los
  pone en el grupo 2 (p. 229).
  - En contra: la taxonomía es por origen (DA-21). Una condición sobre Verduras dejaría de
    alcanzarlos. Además, renombrar o mover grupos deja el anterior en las bases ya cargadas.
    Las categorías ya coinciden con la GAPA, y las pautas ya los excluyen de la verdura.
- **Agregar `fiber` a todas las verduras, o `healthy_fat` a la merluza**, porque la GAPA
  p. 128 y el Manual p. 94 los nombran como fuente.
  - En contra: no cambia la composición de R-03 ni de R-04, y depende de qué marca la
    categoría (cualquier fuente o una destacada), que es una pregunta para la nutricionista.

## Decisión

- **Galletitas dulces simples y Bizcochos de grasa pasan de `carbohydrate` a
  `complementary`.** Origen S: GAPA pp. 106 y 167, MAN p. 18. Es el único cambio de
  categoría.
- **El resto de las categorías no cambia.** Cada lote tiene origen S o V en la
  [tabla de `catalogo-de-alimentos.md`](../catalogo-de-alimentos.md#categorías-frente-a-la-gapa).
  - **Respaldado (S):**
    - Cereales, panes, pastas, legumbres y copos de maíz sin azúcar como hidrato (grupo 2).
    - Papa, batata, mandioca y choclo como hidrato y no como verdura (GAPA p. 229: "No se
      incluyen papa, batata, choclo y mandioca en este grupo").
    - Verduras de los grupos A y B como verdura.
    - Las frutas sin `carbohydrate`, porque van con las verduras (grupo 1).
    - Lácteos, carnes, huevos y fiambres como proteína (MAN pp. 15 y 86; GAPA p. 166).
    - Aceites, frutos secos y semillas como grasa saludable (grupo 5).
    - Manteca, crema, margarina, azúcares, dulces y aderezos como `complementary` (grupo 6).
  - **Sin respaldo o en conflicto (V):**
    - Galletitas de agua, que el Manual p. 60 nombra como consumo opcional.
    - Granola, yogur bebible, tapas, salvados y derivados de legumbres.
    - `fiber` de la zanahoria, chía y lino.
    - `healthy_fat` de algunos pescados.
    - Arvejas frescas, palta y aceitunas (su grupo).
    - Lo que la gráfica no ubica: edulcorante, cacao, repostería, infusiones y soda.
- **R-03 y R-04 sobre ítems de grupo y recetas (DA-30): sin cambios.** La GAPA no dice qué
  aporta un ítem de grupo ni una receta, así que los criterios siguen V.
- **Diferencias de grupo, sin cambio:** papa, batata, mandioca y choclo (Verduras en el
  catálogo, grupo 2 en la GAPA), galletitas (Cereales y derivados en el catálogo, fuera del
  grupo 2 en la GAPA), y palta y aceitunas (sin grupo en la gráfica).

## Consecuencias

- **Sin migración.** El seed reescribe las categorías por nombre (`setCategories`). Staging
  necesita correr el seed a mano después del despliegue.
- **Los planes guardados no cambian**, porque sus ítems guardan una copia de las categorías
  (DA-16). Un ítem nuevo de galletitas dulces o bizcochos de grasa deja de completar el
  hidrato.
- **El ítem de grupo "Galletitas y cereales de desayuno" deja de garantizar el hidrato.** Un
  grupo aporta solo las categorías que comparten todos sus alimentos (DA-30). Esto vale en
  el motor (un queso y "galletitas" en el desayuno advierte "falta hidrato") y en el
  contexto de la IA, que recibe el grupo sin `carbohydrate` (DA-47). "Cereales y derivados"
  ya no garantizaba el hidrato por los salvados. "Panificados y harinas", "Pastas" y
  "Legumbres secas y en conserva" lo siguen garantizando.
- **Recetas:** ninguna receta común ni privada usa esos dos alimentos, así que la
  composición de las recetas no cambia (`recipes.test.js`). Siguen con la regla `moderate`
  de diabetes (DA-36), y `adequacy-guidelines.js` ya los contaba como consumo opcional.
- **Medición:** en la corrida del 05/12/2026 (N=10, 8 casos, plantilla v9, sin RAG), frente a
  T55, ningún indicador cambió más allá del ruido. Ninguna de las 80 propuestas usó el grupo
  "Galletitas y cereales de desayuno" ni los dos alimentos (en T55, el grupo apareció una vez).
  Las 12 advertencias de composición (6 en T55) son de almuerzo y cena, no de desayuno ni
  merienda. Detalle en [Mediciones de la generación](../mediciones-de-generacion/README.md).
- **Preguntas para T65:** las de los lotes V, en
  [Pendientes para la entrevista](../catalogo-de-alimentos.md#pendientes-para-la-entrevista-de-validación).
- Completa DA-32 y DA-42. Revisa DA-30 sin cambios.
