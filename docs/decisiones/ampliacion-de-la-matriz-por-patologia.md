# Ampliación de la matriz de reglas por patología con las guías del corpus

**Fecha:** 18/11/2026
**Tarea relacionada:** T55

## Contexto

La matriz de T35 (DA-36, ampliada en DA-42) cubre lo más evidente de cada patología:

- Celiaquía: los alimentos con TACC.
- Diabetes: azúcares y dulces.
- Hipertensión: sal, caldo en cubo, fiambres y salsa de soja.

Dos cosas quedaban sin cubrir:

- Las aceitunas, los quesos, las conservas y los aderezos en hipertensión.
- La lista de ultraprocesados de la GPC DM2 (pp. 251-252), que DA-36 dejó afuera y quedó
  como pendiente.

Además, las recetas de prueba evitan a propósito los alimentos con regla, así que una receta
"apta" solo dice que ninguna regla la alcanza.

T55 aplica el mismo procedimiento que DA-36:

- El asistente extrae del corpus `datos-rag/` filas candidatas, cada una con cita textual y
  página verificada contra el texto extraído.
- Cristian aprueba cada fila. El origen es S.
- La severidad sigue la redacción de la fuente, con el criterio de DA-36.
- Lo que ninguna fuente dice no se agrega: queda como pregunta V.

Fuentes nuevas respecto de DA-36:

| Clave | Obra | Páginas |
|---|---|---|
| MAN | Ministerio de Salud de la Nación. *Manual para la aplicación de las Guías Alimentarias para la Población Argentina*. 2018. Página impresa (la del PDF va entre paréntesis). | 18 (17), 47 (44), 48 (45) |
| GAPA | Ministerio de Salud de la Nación. *Guías alimentarias para la población argentina* (documento técnico). 2016. | 27, 166 (Tabla 74) |
| DM2 | GPC DM2 2019 (la misma de DA-36). | 245, 249, 251, 252 |

El texto extraído de la p. 48 (PDF 45) del Manual no trae el número de página. Se tomó de las
páginas vecinas: la PDF 44 es la 47 y la PDF 46 es la 49. En esa parte del Manual, el
desfasaje entre el PDF y la página impresa no es el mismo que al principio (PDF 17, p. 18).

## Alternativas consideradas

- **Hipertensión: moderar todas las conservas** (aceitunas, tomate en conserva, atún y
  sardinas en lata).
  - A favor: es coherente con GAPA p. 26, que pone las conservas junto a los fiambres.
  - En contra: no todos los tomates en conserva son altos en sodio. La cita del Manual habla
    de verduras, y la GPC DM2 p. 249 recomienda el "pescado… de lata (al agua)".
- **Hipertensión: mantener la premisa de DA-43 para todos los envasados.**
  - En contra: las aceitunas tienen una cita explícita con "limitar".
- **Hipertensión: moderar los quesos duros (queso rallado) por GAPA p. 27** ("Elegir quesos
  blandos antes que duros…").
  - En contra: "elegir antes que" no figura en el criterio de severidad de DA-36.
    Agregarlo ampliaría ese criterio sin respaldo.
- **Diabetes: la lista completa de la p. 251** (con manteca, achuras y galletitas saladas)
  **o de las pp. 251 y 252** (con lácteos enteros, crema, queso de rallar, tapas y todas las
  galletitas).
  - A favor: es más fiel a la guía.
  - En contra: la manteca es un ingrediente culinario (grupo 2 en GAPA p. 166), no un
    ultraprocesado, y el hígado es un alimento fresco. Que las "galletitas saladas" sean las
    de agua, y no las integrales ni las de salvado, sería un criterio del desarrollador. La
    p. 252 trata las grasas saturadas, no la glucemia, y sumaría muchas advertencias por plan
    (el motivo por el que DA-36 la descartó).
- **Diabetes: no agregar nada fuera de azúcares y dulces.**
  - En contra: deja sin regla ultraprocesados que la guía nombra: fiambres, aderezos y
    chocolate.

## Decisión

Se agregan 11 filas, todas `moderate`. Ninguna fuente dice "no usar", "excluir" ni
"descartar", así que ninguna es `prohibited`.

- **Hipertensión:**
  - **Aceitunas.** MAN p. 48 (PDF 45), "Verduras enlatadas y en conservas": "aportan
    cantidades altas de sodio… Se recomienda limitar su consumo… Ejemplo de conservas:
    pickles, morrones, aceitunas". HTA p. 14: "Reducir el uso de sal y el consumo de
    alimentos con alto contenido de sodio". La premisa de DA-43 (7) deja de valer para las
    aceitunas.
  - **Mayonesa, Mostaza y Kétchup.** La misma cita que la salsa de soja (DA-42): HTA p. 14,
    y MAN p. 18 (PDF 17), alimentos ultraprocesados, "Se recomienda limitar o evitar su
    consumo": "Aderezos: mayonesa, salsa golf, mostaza, kétchup, salsa de soja". Que sean
    altos en sodio es V.
- **Diabetes:**
  - **Fiambres y embutidos (grupo), Mayonesa, Kétchup, Mostaza y Salsa de soja.** DM2
    p. 251: "Evitar los productos alimenticios procesados y ultraprocesados con altas
    cantidades de grasas, azúcares y/o sal: … embutidos y chacinados (salchichas, chorizo,
    morcilla, otros), fiambres, … aderezos tales como mayonesa, kétchup, mostaza, salsa
    golf, salsa de soja". De esa lista se toma solo lo que el MAN p. 18 también clasifica
    como ultraprocesado (carnes procesadas, aderezos).
  - **Chocolate.** DM2 p. 251 ("golosinas") y p. 245 ("golosinas… es recomendable evitar
    su consumo"). GAPA p. 166 (Tabla 74) nombra los "chocolates" entre los ultraprocesados.
    Que el chocolate del catálogo sea una golosina es V.
  - **Margarina, como grasa no saludable.** DM2 p. 252, "Para reducir la ingesta de grasas
    saturadas evitar: … Margarinas y productos elaborados con grasas trans".
- **Celiaquía: sin filas nuevas.** La lista de 28 alimentos se revisó contra CEL p. 43
  ("exclusión de cuatro cereales… sus derivados y productos que los contengan"), y el
  catálogo no tiene otro alimento con trigo, avena, cebada o centeno. Lo que solo es seguro
  con certificación (dulces, golosinas, galletitas, quesos, fiambres y condimentos, CEL
  pp. 44-45: "solo aquellos… en el listado") sigue fuera de la matriz, porque el catálogo
  no tiene marcas.
- **Quedan sin regla y pasan a "Pendientes para la entrevista":**
  - En hipertensión: tomate en conserva (decisión de Cristian: no se generaliza), atún y
    sardinas en lata, y quesos duros.
  - En diabetes: manteca, hígado, galletitas de agua, fruta desecada (MAN p. 47 la presenta
    como "una opción saludable… reemplazando el consumo de golosinas"), miel, dulce de
    membrillo, dulce de batata y mermelada reducida en azúcar.
  - Las preparaciones con azúcar agregado ya están cubiertas, porque R-05 alcanza el
    ingrediente Azúcar de una receta.
  - El catálogo no tiene productos de copetín.

Como en DA-36, las reglas se versionan en el seed (`scripts/seed-data/clinical-rules.js`),
sin migración.

## Consecuencias

- **Más advertencias en C2 y C3**, ninguna bloqueante. Las recetas candidatas no cambian,
  porque solo una regla `prohibited` saca una receta de la generación y del selector.
- **Por DA-43, se dejan de ofrecer a la IA los grupos que contienen un alimento a moderar.**
  Los subgrupos aptos y los alimentos sueltos se siguen ofreciendo, y los moderados
  advierten:
  - A C2 (diabetes): "Carnes, pescados y huevos", "Fiambres y embutidos", "Condimentos y
    aderezos", "Salsas y aderezos", "Grasas y aceites" y "Grasas sólidas y cremas".
  - A C3 (hipertensión): además, "Frutas" y "Frutas oleosas". "Frutas frescas" sigue, así
    que la fruta de postre (DA-46) no se pierde.
- **Recetas alcanzadas:**
  - La receta privada "Pastel de papa con carne magra" (aceitunas) advierte en
    hipertensión.
  - La receta de control "Sándwich de jamón cocido y tomate" advierte también en diabetes.
  - Las recetas comunes siguen sin llegar a ninguna regla.
- **Bases ya cargadas:** el seed pone al día las reglas por patología y alimento o grupo.
  Staging necesita correr el seed a mano.
- **La medición N=10 se compara con la corrida anterior** (paso 7, 14/11/2026), con un
  cambio por corrida (DA-44). La card nombraba la línea de base del 07/11, pero esa ya fue
  reemplazada. Resultados en [Mediciones de la generación](../mediciones-de-generacion/README.md).
  En la corrida del 18/11/2026, ningún indicador cambió más allá del ruido. Ni en el paso 7
  ni ahora la IA propuso un alimento alcanzado por las reglas nuevas. La ampliación no cambia
  lo que la IA elige: hace que el motor advierta cuando el profesional agrega uno de esos
  alimentos.
- Completa DA-36 y DA-42. Modifica DA-43 (7), solo para las aceitunas.
