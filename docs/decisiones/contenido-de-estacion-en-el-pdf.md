# Frutas y verduras de estación en el PDF del plan (RF-32)

**Fecha:** 05/12/2026
**Tarea relacionada:** T71 (DA-54)

> **Modificada por DA-68 ([exportacion-del-plan-a-pdf.md](exportacion-del-plan-a-pdf.md)):** el PDF
> no imprime la obra y la página al pie; quedan en el código y en este documento.

## Contexto

RF-32 (frutas y verduras de estación y orientación de compra) está en el catálogo de
requerimientos del IA1. No se implementó en el Incremento 2 y ningún documento le asigna un
incremento. Es contenido general, igual para cualquier paciente, y su lugar natural es el
PDF del plan (RF-50, T64). Hay que decidir su destino antes de cerrar el alcance de T64.

El proyecto no redacta contenido nutricional sin fuente. Las guías nacionales del corpus
`datos-rag/` tienen fuente para RF-32:

| Clave | Obra | Páginas |
|---|---|---|
| GAPA | Ministerio de Salud de la Nación. *Guías alimentarias para la población argentina* (documento técnico). 2016. | 26, 227 |
| MAN | Ministerio de Salud de la Nación. *Manual para la aplicación de las Guías Alimentarias para la Población Argentina*. 2018. Página impresa (la del PDF va entre paréntesis). | 46 (43) |

- **GAPA p. 26**, mensaje 2: "Las frutas y verduras de estación son más accesibles y de
  mejor calidad". **GAPA p. 227**, submensaje: "Preferí las verduras y frutas de estación".
- **MAN p. 46 (PDF 43)**, orientación de compra: "Según la estación del año hay distinta
  variedad y cantidad de frutas y verduras. El aumento de la disponibilidad genera
  disminución en el precio" y "Para facilitar el acceso es bueno conocer cuáles son las
  frutas y verduras de estación y averiguar sobre ferias barriales y sitios de
  comercialización de productores locales, o mercados regionales".
- **MAN p. 46 (PDF 43)**, tabla "Cada estación del año posee frutas y verduras de distintos
  sabores y colores":

| Estación | Frutas | Verduras |
|---|---|---|
| Otoño | limón, mandarina, manzana, naranja, pomelo, pera, kiwi | berenjena, brócoli, calabaza, cebolla, repollo, zapallo |
| Invierno | limón, mandarina, naranja, pomelo | brócoli, papa, repollo, ajo, arvejas, radicheta, puerro |
| Primavera | ananá, banana, frutilla, manzana | alcaucil, coliflor, radicheta, repollo, zapallito verde |
| Verano | ananá, cereza, ciruela, damasco, durazno, melón, sandía, uvas, pelón, higos | berenjena, calabaza, pimiento o morrón, pepino, tomate, zapallito verde, zapallo |
| De todo el año | — | acelga, espinaca, lechuga, rabanitos, remolacha, rúcula y zanahoria |

La página del Manual es imagen. La tabla se transcribió de la página impresa, renderizada
desde el PDF del corpus el 05/12/2026, y no del texto OCR, que pierde la disposición de la
página y los rótulos "OTOÑO" y "DE TODO EL AÑO". En otoño, el original dice "pomelo pera",
sin coma: son dos frutas.

## Alternativas consideradas

- **Incluirlo en el Incremento 4 como contenido fijo del PDF (elegida).**
  - A favor: la fuente existe, con página, y es corta (cuatro listas y dos frases). El PDF
    de T64 es donde se usa.
  - En contra: suma alcance a T64.
- **Pasarlo al Incremento 5 (mejoras de usabilidad).**
  - En contra: deja el PDF sin la orientación de compra, aunque la fuente ya está
    identificada y el trabajo es chico.
- **Recortarlo con una DA y anotarlo como mejora futura (riesgo 14).**
  - En contra: deja un requerimiento del IA1 sin cubrir, aunque tiene fuente y un lugar
    donde usarlo.

Estación que se imprime:

- **Solo la fecha de exportación.** Un plan que se entrega para el mes siguiente puede
  salir con la estación anterior.
- **Solo la elección del profesional.** Agrega un paso obligatorio a cada exportación.
- **La de la fecha de exportación, modificable por el profesional (elegida).**

Dónde vive el contenido:

- **Catálogo en la base, editable por el administrador.** Requiere migración y ABM, y
  permite cargar texto sin fuente.
- **Fijo y versionado en el repo (elegida).**

## Decisión

RF-32 entra al Incremento 4 como una sección fija del PDF del plan, "Frutas y verduras de
estación", y su alcance se agrega a T64.

- **Contenido.** La sección lleva la lista de frutas y verduras de la estación y la fila
  "De todo el año", que se muestra con cualquier estación (MAN p. 46). También lleva la
  orientación de compra (MAN p. 46 y GAPA p. 26), citadas o resumidas sin agregar
  contenido. El origen es S, con obra y página al pie. No se suma ningún alimento, consejo
  ni cantidad que las fuentes no digan.
- **Estación.** Por defecto, la de la fecha de exportación en hora de Argentina, con
  estos cortes: otoño desde el 21/3, invierno desde el 21/6, primavera desde el 21/9 y
  verano desde el 21/12. Los cortes son V, porque el Manual no da fechas. Al exportar, el
  profesional puede elegir otra estación u omitir la sección.
- **Dónde vive.** Los textos y las listas quedan versionados en el repo que genere el PDF
  (lo define T64), con su cita. El administrador no los edita.
- **Alcance.** No agrega ninguna regla clínica, y la sección no se cruza con las
  condiciones ni con las patologías del paciente.

## Consecuencias

- **Alcance de T64.** Se suman:
  - la sección;
  - el control de estación u omisión al exportar;
  - una prueba unitaria del cálculo de la estación en los cuatro cortes y en el día
    anterior a cada uno.
- **Orientación general, no parte del plan.** La lista puede nombrar un alimento que el
  plan excluye por una alergia, una intolerancia o una regla de patología (por ejemplo, el
  ajo). Por eso la sección se presenta como orientación de compra general y no como parte
  del plan. Si hace falta filtrarla por las condiciones del paciente es una pregunta para
  T65.
- **Preguntas para T65** (también en
  [`pautas-de-adecuacion.md`](../pautas-de-adecuacion.md#pendientes-para-la-entrevista-t65)):
  - Si la tabla nacional sirve para la región de las pacientes, porque el Manual pide usar
    las herramientas de la guía "adaptadas al medio en el cual se vive" (MAN p. 46).
  - Si los cortes de estación por fecha son adecuados.
- **Cambiar el texto requiere un cambio revisado en el repo.** Es el costo de que no
  entre contenido sin fuente.
- **Derechos.** El corpus marca los derechos del Manual como pendientes. Se cita igual que
  en DA-42, DA-51 y DA-52: obra, página y texto breve.
- **Trazabilidad.** RF-32 y RF-50; riesgo 14 del Plan (la alternativa descartada lo
  habría dejado como mejora futura).
