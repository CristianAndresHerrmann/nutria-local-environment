# Índice de decisiones técnicas

Una decisión por archivo, a partir de [`_plantilla.md`](_plantilla.md).

El resumen con numeración DA para los informes de avance está en
[`registro-de-decisiones-incremento-2.md`](../registro-de-decisiones-incremento-2.md)
(Incremento 2, DA-15 a DA-24),
[`registro-de-decisiones-incremento-3.md`](../registro-de-decisiones-incremento-3.md)
(Incremento 3, DA-25 a DA-38),
[`registro-de-decisiones-incremento-4.md`](../registro-de-decisiones-incremento-4.md)
(Incremento 4, DA-39 a DA-72) y
[`registro-de-decisiones-incremento-5.md`](../registro-de-decisiones-incremento-5.md)
(Incremento 5, desde DA-73).

## Infraestructura y entorno

| Decisión | Tarea |
|---|---|
| [Docker Compose en el backend, referenciando los repos hermanos](compose-en-backend-con-repos-hermanos.md) | T3 |
| [Imagen `pgvector/pgvector:pg16` desde el inicio](imagen-pgvector-desde-el-inicio.md) — *modificada* | T3 |
| [Versiones fijadas de Node y Python](versiones-de-node-y-python.md) | T12 |
| [Rol propio del backend en Postgres, sin superusuario](rol-propio-del-backend-en-postgres.md) | T47 |

## Datos

| Decisión | Tarea |
|---|---|
| [Prisma para acceso a datos y migraciones](prisma-acceso-a-datos-y-migraciones.md) | T4 |
| [Ajustes al modelo de datos del Anexo A](ajustes-al-modelo-del-anexo-a.md) | T4 |
| [Ajustes al modelo de datos del Anexo A — Incremento 2](ajustes-al-modelo-del-anexo-a-incremento-2.md) | T14 |
| [Ajustes al modelo de datos del Anexo A — Incremento 3](ajustes-al-modelo-del-anexo-a-incremento-3.md) | T32 |
| [Ajustes al modelo de datos del Anexo A — Incremento 4](ajustes-al-modelo-del-anexo-a-incremento-4.md) | T63 |
| [Catálogos comunes a todos los nutricionistas; recetas propias](catalogos-comunes-entre-nutricionistas.md) | T14 |
| [Catálogos curados por un administrador; alimentos privados por nutricionista](abm-de-catalogos-comunes.md) | T15 |
| [Curado del catálogo desde el panel del administrador](curado-del-catalogo-por-el-administrador.md) | T25 |
| [Nombres de catálogo únicos sin distinguir mayúsculas, con `citext`](nombres-de-catalogo-sin-distinguir-mayusculas.md) — *modificada* | T15 |
| [Búsqueda y nombres de alimentos sin distinguir tildes, resueltos en el servicio](busqueda-sin-distinguir-tildes.md) | T105 |
| [Recomendaciones clínicas comunes de solo lectura, y privadas por nutricionista](recomendaciones-privadas-por-nutricionista.md) | T22 |
| [Recetas básicas comunes de solo lectura, y privadas por nutricionista](recetas-comunes.md) — *modificada* | T30 |
| [Las recetas del seed son comunes a todas las cuentas](recetas-del-seed-para-todas-las-cuentas.md) | T90 |
| [Condiciones repetidas del paciente controladas en el servicio](condiciones-repetidas-controladas-en-el-servicio.md) | T18 |
| [La última actualización del paciente incluye sus consultas](ultima-actualizacion-del-paciente-incluye-consultas.md) | T19 |
| [IMC calculado al leer, con la talla más reciente a la fecha del peso](imc-calculado-con-la-talla-mas-reciente.md) | T20 |
| [Composición esperada por tipo de comida](composicion-esperada-por-tipo-de-comida.md) | T27 |
| [Motor de reglas v1: condiciones directas, ítem no reconocido y composición](motor-de-reglas-v1.md) | T34 |
| [Reglas por patología v1: matriz con fuente bibliográfica, sin entrevista](reglas-por-patologia-v1.md) | T35 |
| [Categoría complementaria para alimentos sin aporte a la composición](categoria-complementaria.md) | T28 |
| [Pautas de adecuación nutricional v1: pautas positivas con fuente, medibles y sin efecto en el editor](pautas-de-adecuacion-v1.md) | T57 |
| [Correcciones del catálogo por las pautas de adecuación](correcciones-del-catalogo-por-las-pautas.md) | T57 |
| [Orientación del plan generado: grupos con alimentos a moderar, recomendaciones clínicas, texto de uso y plantilla v4](orientacion-del-plan-generado.md) | T57 |
| [Ampliación de la matriz de reglas por patología con las guías del corpus](ampliacion-de-la-matriz-por-patologia.md) | T55 |
| [Comida comprada armada con el catálogo y recetas sin repetir (plantilla v5)](comida-comprada-y-recetas-sin-repetir.md) | T59 |
| [Fruta fresca de postre como ítem en almuerzo y cena (plantilla v6)](fruta-de-postre-como-item.md) | Plan de mejora, paso 3 |
| [Composición esperada, categorías de los grupos e ingredientes de las recetas en el contexto de la IA (plantilla v7)](composicion-esperada-e-ingredientes-a-la-ia.md) | T60 |
| [Equipamiento y minutos por día para cocinar, estructurados (plantilla v8)](equipamiento-y-tiempo-de-cocina-estructurados.md) | T62 |
| [Categoría del objetivo del paciente](categoria-de-objetivo-del-paciente.md) — *modificada* | T61 |
| [El tiempo de la receta como referencia, no como límite (plantilla v9)](tiempo-de-la-receta-como-referencia.md) | T62 |
| [Categorías del catálogo contrastadas con la GAPA](categorias-del-catalogo-frente-a-la-gapa.md) | T56 |

## Seguridad y acceso

| Decisión | Tarea |
|---|---|
| [Autenticación con JWT + bcrypt y aislamiento por nutricionista](autenticacion-jwt-y-aislamiento-por-nutricionista.md) | T5 |
| [Alta de nutricionistas solo por seed](alta-de-nutricionistas-por-seed.md) — *modificada* | T5 |
| [Rol administrador y gestión de cuentas desde la aplicación](administrador-y-gestion-de-cuentas.md) | T31 |
| [Revocación de tokens al restablecer la contraseña](revocacion-de-tokens-al-restablecer-contrasena.md) | AUD-016 |
| [Límite de generaciones con IA por nutricionista](limite-de-generaciones-por-nutricionista.md) | T73 |

## API

| Decisión | Tarea |
|---|---|
| [Rutas de la API en inglés](rutas-de-api-en-ingles.md) | T6 |
| [Formato de error con detalle por campo](formato-de-error-por-campo.md) — *reemplazada* | T6 |
| [Formato de error uniforme `{ error: { code, message, details? } }`](formato-de-error-uniforme.md) | T7 |
| [Documentación de API con Swagger](documentacion-de-api-con-swagger.md) | Soporte |
| [Aviso de datos clínicos faltantes calculado en el backend](aviso-de-datos-clinicos-faltantes.md) | T16 |
| [Contrato del servicio de IA para generar el plan, con proveedor simulado](contrato-del-servicio-de-ia.md) | T33 |
| [Adaptadores de Gemini y OpenAI detrás de la interfaz de proveedor](adaptadores-de-proveedores-de-ia.md) | T36 |
| [Proveedor de IA: GPT-6 Luna por defecto, Gemini 3.8 Flash como alternativa](proveedor-de-ia.md) | DA-12 |
| [Generación del plan: traza sin plan ante una falla, catálogo permitido, errores y datos en texto libre](traza-de-generaciones-sin-plan.md) | T37 |
| [El selector de recetas aplica las reglas prohibitivas, y el objetivo del paciente viaja a la IA](selector-de-recetas-y-objetivo-en-la-generacion.md) | T53 |
| [Lo que se ofrece a la IA: sin grupos amplios ni recetas con bajas, y aviso de receta fuera de su comida](restricciones-de-lo-ofrecido-a-la-ia.md) | T54 |
| [Diseño del RAG: pautas con cita, consulta estructurada y corpus en una base separada](diseno-del-rag.md) | T45 |
| [Composición del corpus v2: guías oficiales por alcance, con páginas y condiciones de uso](composicion-del-corpus-v2.md) | T46 |
| [Calibración de la recuperación del RAG: parámetros, y qué mejoras no entran](calibracion-de-la-recuperacion.md) | T49 |
| [Evaluación del RAG: queda activo, con la plantilla v11](evaluacion-del-rag.md) | T51 |
| [Catálogo alineado con las pautas y candidatas ordenadas según el paciente](catalogo-alineado-con-las-pautas.md) | T51 |
| [Aprobación, inmutabilidad y versionado del plan](aprobacion-y-versionado-del-plan.md) | T63 |
| [Modificaciones del profesional antes de aprobar: diferencia contra la propuesta guardada](modificaciones-del-profesional.md) | T72 |
| [Consultas de base y de restricciones en la recuperación del RAG (`consulta_v2`)](consultas-de-base-de-la-recuperacion.md) | T79 |
| [Objetivos múltiples y población del paciente en la recuperación (`consulta_v3`)](objetivos-multiples-y-poblacion-del-paciente.md) | T79 |
| [Composición del corpus v3: guías de embarazo, lactancia y personas mayores](composicion-del-corpus-v3.md) | T79 |
| [Uso de la bibliografía y lenguaje de los textos (plantillas v15 y v16)](uso-de-la-bibliografia-y-lenguaje-de-los-textos.md) | T83 |
| [Composición del corpus v4: deporte, bajo peso en personas mayores y lactosa](composicion-del-corpus-v4.md) | T86 |
| [Generación de recetas con IA para el borrador (RF-39)](generacion-de-recetas.md) | T69 |
| [Avisos de variedad del plan: repeticiones y mínimo de opciones](avisos-de-variedad-del-plan.md) | T84 |

## Frontend

| Decisión | Tarea |
|---|---|
| [Tailwind CSS v4 como framework de estilos](framework-de-estilos-tailwind.md) | T13 |
| [Paginación de las tablas en el cliente, con un componente común](paginacion-de-tablas-en-el-cliente.md) | T28 |

## Pruebas

| Decisión | Tarea |
|---|---|
| [Estrategia de pruebas: un tipo de prueba por objetivo](estrategia-de-pruebas.md) — *modificada* | T23 |
| [Pruebas E2E en el repo raíz, con su propio stack](pruebas-e2e-en-el-repo-raiz.md) | T75 |
| [Medición de la generación con un script contra el stack local](medicion-de-la-generacion.md) | T41 |
| [Evaluadores de validez nutricional en la medición de la generación](evaluadores-de-validez-de-la-generacion.md) | T58 |

## Proceso de trabajo

| Decisión | Tarea |
|---|---|
| [Controles automáticos de calidad del código](controles-automaticos-de-calidad.md) | T103 |
| [Flujo de ramas y convención de commits](flujo-de-ramas.md) | T10 |
| [Asistentes de IA con contexto versionado](asistentes-de-ia-con-contexto-versionado.md) — *modificada* | T11 |
| [Alcance del Incremento 3: RAG y generación de recetas pasan al Incremento 4](alcance-del-incremento-3.md) | T42 |
| [Frutas y verduras de estación en el PDF del plan (RF-32), con fuente del Manual de la GAPA](contenido-de-estacion-en-el-pdf.md) — *modificada* | T71 |
| [Recursos gráficos fijos del plan: método del plato y carátula (RF-33)](recursos-graficos-del-plan.md) | T70 |
| [Exportación del plan aprobado a PDF: pdfmake, umbral de RNF-12 y contenido (RF-50)](exportacion-del-plan-a-pdf.md) | T64 |
