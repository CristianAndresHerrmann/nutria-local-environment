# Exportación del plan aprobado a PDF (RF-50)

**Fecha:** 22/12/2026
**Tarea relacionada:** T64 (DA-68)

## Contexto

El paciente no usa el sistema: el PDF es lo único que recibe. T63 dejó el plan aprobado e
inmutable, T70 los recursos gráficos y T71 la sección de estación. Faltaba generar el
documento, y para eso había que decidir:

- **La librería.** El backend corre en una imagen Alpine y se despliega en una VM ARM64 con
  poca memoria.
- **El umbral de RNF-12.** El requisito pide un documento liviano, sin un número.
- **El contenido que las cards anteriores dejaron abierto.** La fecha de la carátula, el
  nombre de la nutricionista, qué versión de cada receta se imprime y qué se hace con los
  códigos que a veces quedan en los textos generados.

## Alternativas consideradas

### Librería

El mismo plan de prueba (caso C5 de T41, 16 opciones) se generó con las tres, en contenedores
`node:22-alpine` (168 MB) en una PC x86-64, cinco veces cada una:

| | Imagen | PDF | Tiempo, sin contar la primera | Memoria |
|---|---|---|---|---|
| **pdfmake 0.3.16 (elegida)** | 201 MB | 53 KB, 9 páginas | 272 a 455 ms | 147 MB |
| pdfkit 0.21 | 184 MB | 42 KB, 7 páginas | 167 a 312 ms | 138 MB |
| Chromium 158 con puppeteer-core 26.3 | 1,11 GB | 136 KB, 9 páginas | 269 a 323 ms, más 614 ms de arranque | 86 MB de Node y unos 723 MB del navegador |

Las tres dan A4 con las fuentes embebidas.

- **pdfmake.** JavaScript puro, licencia MIT, sin binarios por arquitectura. El documento se
  describe como datos, y los cortes de página, el pie y los enlaces los resuelve la librería.
- **pdfkit.** Es la más liviana, y pdfmake la usa por debajo. Obliga a calcular a mano cada
  posición y cada corte de página.
- **Chromium headless.** Permite maquetar con HTML y CSS. Agrega más de 900 MB a la imagen y
  un proceso de unos 700 MB a la VM. En Alpine existe para ARM64.

### Contenido

- **Fecha de la carátula.** La de exportación cambiaría con cada descarga del mismo plan. Se
  eligió la de aprobación.
- **Recetas.** Guardar una copia al aprobar daría un PDF idéntico siempre, pero requiere una
  migración y los planes ya aprobados quedarían sin copia. Se eligió la receta vigente, con
  aviso.
- **Códigos en los textos.** Imprimir el texto tal como está le muestra al paciente
  "(F4.4-5; F2.3)". Corregir el texto guardado rompería la inmutabilidad del plan aprobado
  (DA-61). Se eligió quitarlos solo al exportar.

## Decisión

**El PDF se genera en el backend con pdfmake 0.3, y pesa como máximo 500 KB (RNF-12).**

- **Umbral.** 500 KB se descargan en unos 4 s con una conexión de 1 Mbps. Lo verifica una
  prueba sobre el plan más grande de la corrida `t83-v16-lenguaje` (casos de T41).
- **Endpoint.** `POST /patients/:id/plans/:planId/export`. Es POST porque registra la primera
  exportación.
  - Un plan ajeno responde 404, y un borrador, `409 PLAN_NOT_APPROVED` (RF-49).
  - `first_exported_at` se completa solo la primera vez, después de generar el archivo: una
    falla no cuenta como exportación (RF-53).
- **Orden del documento.** Carátula; método del plato; diagnóstico situacional, objetivos e
  introducción; comidas con sus opciones y su fraccionamiento; recomendaciones; frutas y
  verduras de estación; recetas. Una sección sin texto se omite.
- **Método del plato.** Abre la segunda hoja, y los textos arrancan debajo, en la misma. Va
  antes de las comidas porque explica cómo se arman sus opciones; después de los textos, podía
  no entrar en la hoja y dejar media en blanco.
- **Qué se elige al exportar.** Todo tiene un valor por defecto:

| Opción | Por defecto |
|---|---|
| Incluir las recetas | Sí |
| Mostrar el nombre de la nutricionista | Sí |
| Estación | La de la fecha de exportación (DA-54) |

- **Fecha de la carátula.** La de aprobación, en hora de Argentina.
- **Recetas.** Se imprime la receta vigente. El diálogo nombra las que se modificaron después
  de aprobar el plan. En las comidas, cada receta dice "receta incluida", sin número de
  página, y su nombre enlaza a la preparación.
- **Textos.** El PDF quita los códigos de fragmento y el aviso interno de las recomendaciones
  que no entraron. No quita "[sic]", que no es un código. El texto guardado no cambia.
- **Qué no va.** Hallazgos, códigos internos, traza de la IA y fuentes del RAG. La consulta del
  backend no los trae, así que no pueden llegar al documento. Tampoco va la marca de NutrIA
  (DA-67).
- **Fuentes de la sección de estación.** Tampoco van en el PDF: al paciente no le sirven. La
  obra y la página quedan en el código y en DA-54, que las pedía al pie.
- **Ilustración del método del plato.** Solo en el PDF, no en el editor.
- **Títulos para el paciente.** Las cuatro recomendaciones se titulan "Generales", "Para tu día
  a día" (contextuales), "Según tu diagnóstico" (clínicas) y "Otras recomendaciones"
  (adicionales). La redacción es V hasta T65.

## Consecuencias

- **Mediciones del documento final.** Con recetas y estación:

| Plan | Páginas | Tamaño | Tiempo |
|---|---|---|---|
| El más grande de T41 | 12 | 90 KB | unos 300 ms; 0,7 s el primero |
| Todos los campos en el tope del schema | 108 | 413 KB | entre 4 y 6 s |

- **El backend no atiende otras solicitudes mientras arma el PDF**, porque pdfmake trabaja en
  el mismo hilo. Con los planes medidos es menos de un segundo. Si llegan planes mucho más
  grandes, hay que pasarlo a un hilo aparte. El tiempo en la VM de staging no está medido.
- **Cortes de página.** Cada opción y cada receta van enteras en una hoja, y un título corto va
  en el mismo bloque que lo que sigue. Un bloque más alto que la hoja se reparte sin perder
  contenido.
- **Dos descargas del mismo plan pueden diferir** si una receta cambió entre una y otra, o si
  se eligieron otras opciones. El sistema no guarda el archivo exportado.
- **`unpdf` es una dependencia de desarrollo.** Las pruebas leen el PDF generado: texto,
  tamaño de hoja y márgenes. Se prefirió a `pdfjs-dist` por peso (2,5 MB contra unos 70 MB).
- **La revisión a mano en A4 impreso y en el celular** es parte del cierre de T64.
- **No agrega ninguna regla clínica.**
- **Trazabilidad.** RF-32, RF-33, RF-36, RF-38, RF-49, RF-50, RF-52 y RF-53; RNF-05 y RNF-12;
  DA-16, DA-54, DA-61 y DA-67.
