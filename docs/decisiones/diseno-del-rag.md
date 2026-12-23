# Diseño del RAG: pautas con cita, consulta estructurada y corpus en una base separada

**Fecha:** 05/12/2026
**Tarea relacionada:** T45

## Contexto

El IA2 adoptó el RAG (DA-13). Fijó tres condiciones: el corpus no tiene datos de
pacientes, no interviene en las reglas clínicas y vive en una base separada de la
operativa, a la que accede solo el servicio de IA. Dejó pendientes la biblioteca, la
composición del corpus y la forma de uso. DA-38 (T42) pasó el RAG al Incremento 4.

El ajuste del 08/11/2026 lo orienta a la adecuación nutricional: el RAG recupera pautas de
las guías del corpus, con cita, según la patología y el objetivo del paciente, para que la
IA elija con ellas. La matriz de pautas de T57 (`docs/pautas-de-adecuacion.md`, DA-41) es
la referencia con la que se evalúa. El RAG es el mecanismo que lleva las pautas a la IA, y
la seguridad sigue en el motor determinístico.

Este documento cierra esas definiciones antes de escribir código. El punto de partida es
este:

- `nutria-ia` no tiene dependencias de RAG ni acceso a ninguna base.
- Postgres corre `pgvector/pgvector:pg16` (pgvector 0.8.6) sin la extensión activada, con
  una sola base y un solo rol (DA-03).
- El corpus inicial (`datos-rag/corpus-v1/01_corpus_rag_inicial/`, fuera de git) tiene 8
  documentos y 1.266 fragmentos de hasta 2.400 caracteres, sin cruzar páginas: 603 en
  español y 663 en inglés. Solo DM2 (08) y OBE (12) son guías de patología u objetivo de la
  matriz de T57.
- No hay modelo de embeddings descargado (`datos-rag/modelos/` está vacía).
- DA-28 dejó dicho que la IA solo redacta contenido clínico con RAG y citas verificables.
  Hasta entonces, el diagnóstico situacional y las recomendaciones contextuales quedaron con
  un riesgo residual, mitigado por la plantilla y la revisión profesional.

## Mediciones (05/12/2026)

Se tomaron en contenedores `python:3.12-slim` descartables (x86_64, versiones de PyPI de
la fecha). Los tamaños son de `site-packages`; el aumento de la imagen es del mismo orden.

**Lo que agrega cada opción a `nutria-ia`.** El `requirements.txt` actual ocupa 110 MB y
40 paquetes.

| Opción | Agrega | Paquetes nuevos |
|---|---|---|
| Runtime de embeddings y base: `onnxruntime`, `tokenizers`, `numpy`, `psycopg[binary]`, `pgvector` | +196 MB | +14 |
| Sobre ese runtime: `langchain-text-splitters` | +45 MB | +11 (`langchain-core`, `langsmith`, `orjson`, `zstandard`, `jsonpatch`, …) |
| Sobre ese runtime: `langchain-text-splitters` + `langchain-postgres` | +91 MB | +16 (suma `SQLAlchemy`, `asyncpg`, `psycopg-pool`, `greenlet`) |
| Sobre ese runtime: `llama-index-core` + `llama-index-vector-stores-postgres` | +174 MB | +44 (`nltk`, `aiohttp`, `networkx`, `pillow`, `tiktoken`, `SQLAlchemy`, `banks`, …) |
| Sobre ese runtime: `sentence-transformers`, con PyTorch para CPU | +1.281 MB | +25 (`torch`, `transformers`, `scipy`, `scikit-learn`, …) |

- **ARM:** `onnxruntime`, `tokenizers`, `numpy` y `psycopg-binary` publican wheels
  `manylinux_2_28_aarch64` para Python 3.12, y `langchain-text-splitters` es Python puro.
  El build en la VM de staging no compila nada.
- **Modelo `intfloat/multilingual-e5-small`** (revisión `614241f`): 384 dimensiones, 12
  capas, 118 M de parámetros, licencia MIT. Trunca a 512 tokens y exige los prefijos
  `query: ` y `passage: `, "even for non-English texts". Publica en `onnx/`:
  - `model.onnx`, de 470 MB (fp32);
  - `model_O4.onnx`, de 235 MB;
  - `model_qint8_avx512_vnni.onnx`, de 118 MB, cuantizado solo para x86;
  - `tokenizer.json`.
  No hay una versión cuantizada para ARM.
- **`paraphrase-multilingual-MiniLM-L12-v2`:** 384 dimensiones, `max_seq_length` 128 y
  licencia Apache 2.0. Publica ONNX, incluida una versión `qint8_arm64` de 118 MB.
- **`all-MiniLM-L6-v2`:** entrenado con datos en inglés.
- **Fragmentos actuales frente a los 512 tokens.** Con el tokenizer de e5 y el prefijo
  `passage: `, 653 de los 1.266 fragmentos (52 %) superan 512 tokens: 266 en español y 387
  en inglés. Esos fragmentos se truncarían, y lo que queda afuera no se puede recuperar.
  Cada token rinde unos 3,9 caracteres, así que un fragmento de 1.200 caracteres ronda los
  310 tokens.
- **Calidad del texto extraído hoy.** Los 1.266 fragmentos salen de `pdftotext` (orden de
  lectura automático).
  - 223 fragmentos (18 %) son pedazos de tablas o diagramas desarmados: tienen más de la
    mitad de sus líneas con menos de 25 caracteres. Son 67 en DM2, 56 en la guía de grasas
    de la OMS y 43 en la de hidratos.
  - El encabezado de página de DM2 abre 251 páginas, y el de *Diabetologia*, 49.
  - Hay anexos de metodología ("GRADE evidence profiles"), portadas y avisos.
  - Las páginas que son imagen quedan casi vacías. OBE p. 30 conserva tres renglones de
    337 caracteres, y le falta toda la tabla de grupos de alimentos. OBE p. 33 conserva
    305 caracteres, y le falta la tabla del plato. Son las fuentes de PA-OBE-02, PA-OBE-05 y
    PA-OBE-06, y por eso `pautas-de-adecuacion.md` dice que el RAG no las recupera.
- **Comparación de extractores** sobre las páginas que citan las pautas de T57 (DM2
  pp. 250 a 253, OBE pp. 25 y 30 a 33) y una página con recuadros (DM2 pp. 36 y 37):

  | Extractor | Páginas de texto | Páginas imagen (OBE 30 y 33) | Estructura | Peso y licencia |
  |---|---|---|---|---|
  | `pdftotext` (actual) | Texto completo, con cortes de línea duros y el encabezado repetido | Se pierden (337 y 305 caracteres) | Ninguna | Liviano, GPL (herramienta externa, no se distribuye) |
  | `pymupdf4llm` 2.2 | Texto completo, líneas unidas, con el encabezado; 0,8 s por página | Se pierden: sin OCR, avisa que falta RapidOCR | Títulos `##` y negritas | Liviano, AGPL 3.0 |
  | **Docling 2.156** (con EasyOCR) | Texto completo, sin encabezado ni número de página; 1,2 s por página | **Recuperadas**: p. 30 con los cinco grupos de alimentos y sus textos, p. 33 con la tabla del plato y la de desayunos y meriendas, como tablas Markdown | Títulos de sección, listas y tablas | +1,8 GB con PyTorch para CPU; MIT |

  - El OCR de Docling tiene errores que hay que corregir antes de usar el texto: "0" en lugar
    de "o", ";" en lugar de ",", "4/4 PLATO" en lugar de "1/4 PLATO", "induyen".
  - Las páginas con OCR tardan de 14 a 20 s.
- **trafilatura** extrae texto de páginas web (HTML), y las 55 fuentes de `datos-rag/` son
  PDF. Solo serviría para una fuente que exista únicamente como página web.
- **pgvector:** la extensión `vector` 0.8.6 de la imagen no es `trusted`, así que
  `CREATE EXTENSION vector` necesita un superusuario.
- **Recuperación medida contra la matriz de T57.** Una pauta cuenta como cubierta si alguna
  de las páginas que cita aparece entre los 10 fragmentos recuperados. Hay 6 pautas DM2 y 7
  OBE.
  - Las consultas son frases genéricas por aspecto (qué priorizar, qué limitar, cómo
    repartir las comidas), no armadas con el texto de las pautas.
  - Se midió en un contenedor descartable con `sentence-transformers`, solo para medir.
  - Tres corpus:
    - **A:** los 1.266 fragmentos actuales;
    - **B:** las páginas de `pdftotext` refragmentadas en 1.200 caracteres con 150 de
      solapamiento, sin cruzar páginas y con el título del documento al principio
      (2.437 fragmentos);
    - **C:** B, con OBE pp. 30 a 33 extraídas por Docling (2.442 fragmentos).
  - En la tabla, cada celda muestra las pautas cubiertas y, entre paréntesis, cuántos de
    los 10 fragmentos son de páginas citadas:

  | Corpus y variante | e5-small, DM2 · OBE | granite-107m, DM2 · OBE |
  |---|---|---|
  | A, 1 consulta | 2/6 (2) · 2/7 (2) | 1/6 (1) · 3/7 (2) |
  | A, 3 consultas | 5/6 (5) · 6/7 (3) | 2/6 (2) · 6/7 (3) |
  | A, 3 consultas + filtro por documento | 5/6 (5) · 6/7 (5) | 2/6 (2) · 6/7 (3) |
  | B, 3 consultas + filtro | 5/6 (7) · 6/7 (4) | 5/6 (4) · 4/7 (2) |
  | C, 1 consulta | 3/6 (1) · 3/7 (2) | 1/6 (1) · 3/7 (3) |
  | **C, 3 consultas + filtro** | **5/6 (7) · 7/7 (4)** | 5/6 (4) · 5/7 (4) |
  | C, + búsqueda híbrida (BM25, RRF) | 5/6 (4) · 7/7 (6) | 5/6 (5) · 6/7 (5) |
  | C, + reordenador `mmarco-mMiniLMv2-L12` | 5/6 (5) · 7/7 (7) | 5/6 (4) · 5/7 (5) |
  | C, + reordenador `bge-reranker-v2-m3` | 4/6 (3) · 6/7 (6) | 5/6 (4) · 5/7 (5) |

  - **Varias consultas en vez de una** es lo que más cambia el resultado: con el corpus
    actual, la cobertura pasa de 2/6 a 5/6 en DM2 y de 2/7 a 6/7 en OBE.
  - **El fragmentado nuevo** mantiene la cobertura y trae más fragmentos de páginas citadas
    en DM2 (7 en vez de 5). **Docling** suma la pauta de OBE que faltaba (7/7).
  - **El filtro por documento** no cambia la cobertura. Con el corpus actual, sube de 3 a 5
    los fragmentos útiles de OBE.
  - **La búsqueda híbrida y el reordenador no suben la cobertura.** Solo cambian qué
    fragmentos llegan: mejoran OBE y empeoran DM2. `bge-reranker-v2-m3` pierde pautas.
  - **e5-small supera a `granite-embedding-107m-multilingual`** en todas las variantes con
    varias consultas.
  - **Tiempos** en un equipo x86 de escritorio:
    - una consulta con e5-small tarda de 13 a 16 ms;
    - vectorizar los 2.442 fragmentos lleva 135 s;
    - reordenar 15 pares lleva 3,2 s con `mmarco` y 8,1 s con `bge` (39 s en la primera
      carga). Con 3 consultas son 45 pares por generación, y en la VM ARM tardaría más.
  - **`Qwen3-Embedding-0.6B`** (truncado a 384 dimensiones) no terminó de vectorizar el
    corpus C en 2 h 48 min con 6 núcleos de CPU, y la medición se cortó.
  - **La muestra es chica (13 pautas):** una diferencia de una pauta puede ser ruido.

## Alternativas consideradas

### Uso del RAG en la generación

- **A. Fragmentos solo como contexto, sin citas.** No cambia el contrato. En contra, la
  influencia de un fragmento en el texto no se puede rastrear ni verificar, y DA-28 no
  admite contenido clínico sin cita. Con A, los textos seguirían sin afirmaciones clínicas
  (regla de la v9), y el RAG solo orientaría la elección de alimentos sin que se vea por qué.
- **B. Fragmentos que fundamentan, con citas verificables.** Es la única forma que DA-28
  acepta para que la IA redacte contenido clínico, y la coherente con el ajuste del 08/11:
  la pauta llega con su obra y su página. Cambia el contrato de salida.
- **Dentro de B: marcas dentro del texto (`[F3]`) o una lista de citas aparte.** Las marcas
  en el texto se rompen cuando el profesional edita el diagnóstico, y obligan a parsear
  texto libre. Una lista aparte, por campo, se valida sin parsear y sobrevive a la edición.
- **Dentro de B: cómo se señala la parte del fragmento que respalda la afirmación.**
  - **Cita copiada (`quote`), comparada con el fragmento.** Si la IA cambia un carácter, se
    rechaza la propuesta entera.
  - **Solo el código del fragmento.** No falla nunca, pero el profesional tiene que leer el
    fragmento entero para encontrar el respaldo.
  - **Oraciones numeradas.** Es tan precisa como la cita copiada y se valida como un código,
    sin errores de copia.
- **Dentro de B: qué textos citan.** Pueden citar solo el diagnóstico situacional y las
  recomendaciones contextuales, que son los textos de DA-28 donde queda el riesgo residual.
  Sumar los objetivos y las recomendaciones generales agranda el contenido clínico que el
  motor no valida. Una cita por opción de comida reflejaría mejor la adecuación, pero
  agranda la salida, los tokens y la validación.

### Límite con el motor de reglas (riesgo 15)

- **Derivar reglas o advertencias de los fragmentos.** Contradice el plan de respuesta al
  riesgo 15 ("las restricciones clínicas no deben depender exclusivamente de información
  generada o recuperada automáticamente"). Se descarta.
- **Los fragmentos solo informan a la IA, y el motor no cambia.** Es lo que se adopta.

### Consulta de recuperación (RNF-07)

- **El backend arma la consulta y la envía.** Suma un campo de entrada que solo repite datos
  que ya viajan.
- **El servicio la arma con los campos estructurados que ya recibe.** La entrada del
  contrato no cambia, y la consulta queda junto al corpus que consulta.
- **Usar el objetivo en texto libre u otros textos del paciente.** Tienen el filtro
  determinístico de DA-31, que no es un reconocedor de entidades, y RNF-07 no se puede
  asegurar sobre texto libre. Se descarta, como ya anticipaba DA-49.

### Calidad de la recuperación, sobre pgvector

Con el modelo fijo, la calidad depende de qué candidatos se buscan y cómo se ordenan. Estas
técnicas entran en lo ya definido (pgvector, 384 dimensiones, sin PyTorch en el servicio):

- **Una sola consulta por patología sobre todo el corpus.** Es lo más simple, pero compite
  con anexos y con guías de otras patologías.
- **Filtrar por documento.** La consulta de una patología busca en las guías de esa
  patología y en las generales, con un `WHERE` sobre el alcance del documento. Es barato y
  quita del medio lo que no corresponde.
- **Varias consultas fijas por patología,** una por aspecto (qué priorizar, qué limitar,
  cómo repartir las comidas), en vez de una sola. Cubre pautas distintas de la misma guía,
  sin texto libre del paciente.
- **Búsqueda híbrida:** vector más texto completo de Postgres, fusionando los dos rankings
  por posición (RRF). Las siglas y los términos técnicos (DM2, HbA1c, IG) los encuentra mejor
  la búsqueda por palabra. Como el corpus está en dos idiomas, hace falta un `tsvector` por
  idioma.
- **Reordenador multilingüe** (cross-encoder en ONNX) sobre los 20 a 30 primeros
  candidatos. Suele ser lo que más mejora la precisión, pero suma un modelo de cientos de MB,
  latencia por generación y memoria en la VM.
- **Contexto generado por fragmento:** en la ingesta, la IA escribe una línea que ubica cada
  fragmento en su documento, y esa línea se suma solo al texto que se vectoriza, nunca al que
  se cita. Viaja solo bibliografía pública, pero tiene costo de API por cada ingesta.

### Falla de la base del corpus

- **Error controlado con código propio** (`503 RAG_UNAVAILABLE`). Nunca sale un plan sin
  bibliografía, pero una caída del corpus deja sin generación a todos los nutricionistas
  (RNF-02), y el RAG no es la barrera de seguridad.
- **Generar sin RAG, registrarlo y avisarlo.** La generación sigue andando, con la misma
  calidad que la línea de base sin RAG. El riesgo es que el fallback se vuelva costumbre sin
  que nadie lo note.

### Extracción y preparación del corpus

La calidad de lo recuperado no puede superar la del texto indexado. Si una pauta no quedó
como texto, o quedó desarmada o mezclada con encabezados y anexos, ningún modelo ni
reordenador la encuentra.

- **Seguir con `pdftotext`.** No agrega nada, pero deja afuera las páginas imagen y las
  tablas, y mete ruido en la búsqueda.
- **`pymupdf4llm`.** Rápido y con títulos. No hace OCR sin un motor aparte, y es AGPL.
- **Docling.** Entiende cómo está armada la página, hace OCR, conserva las tablas y quita
  encabezados y pies de página, con licencia MIT. Es pesado por PyTorch.
- **Marker y Unstructured.** No se midieron. Marker es GPL y depende de PyTorch.
  Unstructured, en su modo de alta calidad, también es pesado. Docling cubre lo mismo con
  licencia MIT.
- **OCRmyPDF o Tesseract solos.** Solo agregan una capa de texto a la imagen. No conservan
  tablas ni estructura.
- **Dónde corre la extracción.** Si corriera en el servicio, el peso de Docling iría a la
  imagen de la VM. Pero la extracción se hace una vez por versión del corpus, así que puede
  correr fuera del servicio y entregarle el texto ya procesado.
- **Cómo se fragmenta:**
  - con `RecursiveCharacterTextSplitter` sobre el texto plano;
  - por sección, con `MarkdownHeaderTextSplitter` sobre el Markdown de Docling y el título
    de la sección al principio de cada fragmento;
  - con el `HybridChunker` de Docling, que corta por estructura y por tokens del modelo de
    embeddings.

### Biblioteca (Plan: LangChain o LlamaIndex)

La calidad de las respuestas depende del modelo de embeddings, del tamaño de los fragmentos,
de la consulta y del filtrado, no de la biblioteca que envuelve la consulta. Las opciones se
comparan por lo que aportan a esas cuatro cosas y por lo que suman a la imagen.

- **LlamaIndex** (`llama-index-core` y el vector store de Postgres): +174 MB y 44 paquetes,
  la mayoría para lectores de documentos, workflows y agentes que el RAG no usa. Trae su
  propio esquema de tablas.
- **LangChain para fragmentar y recuperar** (`langchain-text-splitters` + `langchain-postgres`
  0.0.19, MIT): +91 MB sobre el runtime (suma SQLAlchemy, asyncpg y psycopg-pool). Trae dos
  clases:
  - `PGVector`, la vieja, que crea y maneja su propio esquema (colecciones y metadatos JSONB);
  - **`PGVectorStore`**, la nueva, que trabaja sobre una tabla propia. Se le indican la
    columna de texto, la de vectores, el id y columnas reales de metadatos, que se pueden
    filtrar (`$in`, `$and`, `$or`). Trae MMR y búsqueda híbrida con una columna de texto
    completo propia (`tsv_column`), fusionada por RRF o por suma ponderada. No crea tablas
    por su cuenta, así que funciona con un rol de solo lectura.
  La búsqueda vectorial es la misma consulta por distancia que una consulta SQL propia, así
  que la calidad empata. Lo que cambia es quién mantiene la búsqueda híbrida y el MMR: una
  biblioteca probada en vez de código propio. Riesgo: la biblioteca está antes de su
  versión 1.0, y su API puede cambiar.
- **LangChain solo para fragmentar** (`langchain-text-splitters`): +45 MB. La recuperación
  sería SQL propio (consulta, híbrida, fusión y MMR escritos por el proyecto), con LangChain
  usado solo para cortar texto, un uso flojo frente a lo que pide el Plan.
- **SQL propio expuesto como retriever de LangChain** (`BaseRetriever` de `langchain-core`,
  que ya entra con el fragmentador): 0 MB extra. Tiene la interfaz de LangChain, pero el
  mismo código propio que la opción anterior.
- **Sin biblioteca.** Es posible, pero se aparta del Plan y obliga a escribir un fragmentador
  propio.

### Modelo de embeddings

- **`all-MiniLM-L6-v2`:** entrenado en inglés. El corpus es mitad español, y las consultas
  son en español. Se descarta.
- **`paraphrase-multilingual-MiniLM-L12-v2`:** multilingüe y de 384 dimensiones, con ONNX
  cuantizado para ARM. Corta en 128 tokens, unos 500 caracteres: obligaría a fragmentos muy
  chicos, que pierden el contexto de la pauta. Está entrenado para paráfrasis, no para
  recuperar pasajes a partir de una consulta.
- **`multilingual-e5-small`:** multilingüe (100 idiomas), de 384 dimensiones y 512 tokens.
  Está entrenado para recuperar (consulta frente a pasaje), con la consulta en un idioma y el
  pasaje en otro. Su ONNX fp32 pesa 470 MB, y no hay una versión cuantizada para ARM.
- **`granite-embedding-107m-multilingual`** (IBM): multilingüe, de 384 dimensiones y 512
  tokens, más chico que e5. En la medición cubre menos pautas en todas las variantes
  (5/6 y 5/7 en el corpus C, contra 5/6 y 7/7 de e5).
- **`Qwen3-Embedding-0.6B`**, truncado a 384 dimensiones: multilingüe y de recuperación,
  con unas 5 veces los parámetros de e5. No terminó de vectorizar el corpus en casi 3 horas
  de CPU. Cada consulta en la VM ARM sería varias veces más lenta, y el modelo ocuparía más
  imagen y memoria. Como e5 ya cubre 12 de las 13 pautas, Qwen3 podía ganar como mucho una.
- **Cómo ejecutarlo:** con `sentence-transformers`, que depende de PyTorch (+1.281 MB aun
  en la versión para CPU; AGENTS.md lo descarta por peso, build en ARM y memoria), o con `onnxruntime` + `tokenizers` + `numpy`,
  haciendo a mano el mean pooling y la normalización L2 que describe la ficha del modelo.
- **Dónde vive el modelo:**
  - en un volumen montado desde `datos-rag/modelos/`, que deja la imagen chica pero suma un
    paso manual en la VM;
  - dentro de la imagen, que pesa más pero viaja con el código y no tiene pasos aparte.

### Base separada (DA-13)

- **Sin base: índice en memoria del servicio.** Unos miles de vectores de 384 dimensiones
  ocupan pocos MB. El servicio podría cargarlos desde un archivo armado en la ingesta y
  buscar con `numpy`, sin base, sin rol y sin script de creación. Se descarta:
  - **No baja el riesgo de falla.** La base del corpus vive en el mismo Postgres que la
    operativa: si ese Postgres se cae, la aplicación entera ya está caída.
  - **Pierde la búsqueda por texto completo de Postgres** para la búsqueda híbrida.
  - **Contradice DA-13 y la Tabla 4 del IA2**, que fijan la extensión vectorial de
    PostgreSQL.
- **Otro esquema en la base operativa.** No cumple DA-13: el rol del servicio de IA
  estaría en la misma base que los datos de pacientes.
- **Otro contenedor de Postgres.** Aísla más, pero agrega un servicio, un volumen y memoria
  en la VM sin una ganancia real sobre una base aparte con su propio rol.
- **Segunda base en el mismo Postgres, con un rol propio.** Es lo que pide la card.
- **Cómo se crea:**
  - un script en `/docker-entrypoint-initdb.d`, que solo corre con un volumen vacío y no
    sirve para los volúmenes que ya existen en local y en staging;
  - una migración de Prisma, que no sirve porque `CREATE DATABASE` no corre dentro de una
    transacción y la base no es del backend;
  - un script SQL idempotente, corrido con las credenciales de administrador.
- **Uno o dos roles.**
  - Con dos roles, el servicio consulta con un rol de solo lectura y la ingesta escribe con
    otro. Es lo más estricto: un servicio comprometido no podría alterar el corpus.
  - Con un rol, el mismo usuario carga y consulta. Menos configuración, y el corpus es
    bibliografía pública, sin datos de pacientes.

## Decisión

### 1. Uso: opción B, con citas verificables

- El servicio recupera los fragmentos y los agrega al prompt, cada uno con un código corto
  `F1`…`Fn` (como los códigos del catálogo), su obra (título, organismo, año) y su página.
- **El texto de cada fragmento llega dividido en oraciones numeradas** (`F3.1`, `F3.2`…).
  Cada fila de una tabla y cada ítem de una lista cuenta como una oración. La división se
  hace en la ingesta y se guarda con el fragmento, así que el prompt y lo que ve el
  profesional usan las mismas oraciones.
- **Solo el diagnóstico situacional (`situational_diagnosis`) y las recomendaciones
  contextuales (`contextual_recommendations`) pueden tener afirmaciones clínicas, y solo si
  las respalda un fragmento citado.** Sin un fragmento que la respalde, no se afirma.
- Los demás textos siguen con la regla de la v9: sin afirmaciones clínicas.
- Las recomendaciones clínicas siguen saliendo del catálogo (DA-43), y RF-35 se mantiene en
  todos los textos: sin cantidades ni calorías.
- Los fragmentos orientan también la elección de las opciones (las pautas de T57), sin cita
  por opción. Su efecto se mide con los indicadores de T58.
- La plantilla que lo implementa es `plan_proposal_v10`, una versión nueva, sin tocar la v9.

### 2. Cambio de contrato (modifica DA-28)

**Entrada:** sin cambios. La consulta sale de campos que ya viajan (punto 4).

**Salida, `proposal`:** se agrega `citations`, opcional, con `[]` por defecto.

| Campo | Tipo | Regla |
|---|---|---|
| `citations` | lista, 0 a 20 | Las citas de los dos textos que pueden citar |
| `citations[].field` | `situational_diagnosis` \| `contextual_recommendations` | El texto que la cita respalda |
| `citations[].fragment_code` | texto, `^F\d+$` | Uno de los códigos enviados en el prompt |
| `citations[].sentences` | lista de enteros, 1 a 5, sin repetir | Números de las oraciones del fragmento que respaldan la afirmación |

La IA no copia texto: cita por número. El texto citado lo arma el backend con las
oraciones de `retrieval.fragments[].sentences`, así que siempre es el del documento.

**Salida, `generation`:** se agrega `retrieval`, que el backend guarda en `ai_generation`
junto con lo que ya guarda (RF-41).

| Campo | Contenido |
|---|---|
| `status` | `ok` (hay fragmentos), `empty` (nada que consultar o nada sobre el umbral), `disabled` (`RAG_ENABLED=false`) o `unavailable` (falla) |
| `reason` | Con `unavailable`: `database`, `timeout` o `model` |
| `corpus_version`, `embedding_model`, `query_version` | Qué corpus, qué modelo (con revisión) y qué versión de la consulta se usaron |
| `queries` | Los textos de consulta (salen de datos del catálogo, no del paciente) |
| `duration_ms` | Duración de la recuperación |
| `fragments[]` | `code`, `fragment_id`, `document_id`, `title`, `organization`, `year`, `page` (`pagina_pdf`), `url`, `score` y `sentences` (las oraciones numeradas, en orden) |

Con `fragments[].sentences`, el backend tiene lo necesario para mostrar cada cita con obra,
página y las oraciones citadas, sin consultar la base del corpus. El backend sigue sin
acceso a esa base.

**Validación de las citas.** Es determinística, en el mismo paso que `violations_against`,
que pasa a recibir también los fragmentos enviados. Cada violación es un
`ContractViolation` con su `loc` (`["citations", i, ...]`):

| Violación | `msg` |
|---|---|
| `fragment_code` no está entre los enviados | Código de fragmento no enviado |
| Un número de `sentences` no existe en ese fragmento | Oración inexistente en el fragmento |
| Hay citas y no se enviaron fragmentos (`status` distinto de `ok`) | Citas sin fragmentos recuperados |

Un `field` distinto de los dos permitidos, más de 20 citas o una lista de oraciones vacía,
con más de 5 o con repetidos son errores del esquema Pydantic. Todas estas fallas responden lo mismo que hoy
responde una salida que no respeta el contrato: **`502 INVALID_PROVIDER_OUTPUT`**, con
`details.errors[]` y `details.generation` (incluido `retrieval`). El backend ya mapea ese
código a `503 IA_UNAVAILABLE` con `reason: invalid_output` y deja la traza. **No se agrega
ningún código de error.**

**Por qué oraciones numeradas y no una cita copiada.** Una primera versión de este diseño
pedía a la IA copiar la cita textual (`quote`) y la comparaba con el fragmento. Un solo
carácter distinto (una palabra cambiada, un corte de línea del PDF corregido) rechazaba la
propuesta entera, y descartar solo la cita no servía porque dejaba la afirmación sin
fuente. Con números:
- **No hay errores de copia.** La validación es un control de existencia, como el de los
  códigos del catálogo.
- **Hay menos tokens de salida,** porque la IA no repite texto.
- **La cita es igual de precisa:** el profesional ve las oraciones exactas del documento.

El costo es dividir en oraciones el texto de PDF, que en tablas y listas no es perfecto:
- se toma como unidad cada fila y cada ítem;
- si un fragmento no se puede dividir con confianza, queda como una sola oración, y la cita
  muestra el fragmento entero.

T51 mide el porcentaje de propuestas rechazadas por citas inválidas como indicador propio.
Nunca se acepta una cita inválida.

**Riesgo residual.** Una afirmación clínica sin cita, o una cita que no respalda lo que dice
el texto, no se detecta automáticamente. Lo mitigan la plantilla, la cita visible junto al
texto y la revisión profesional. La cita es lo que vuelve verificable la afirmación: el
profesional ve la obra, la página y las oraciones citadas.

### 3. Límite con el motor de reglas (riesgo 15)

- Ningún fragmento crea, modifica ni desactiva una regla. El corpus no se lee desde el
  backend, y el motor valida la propuesta igual que hoy (RF-43).
- Si un fragmento contradice la configuración, manda la configuración. Eso incluye el
  catálogo permitido (DA-31, DA-40), las condiciones del paciente y la composición esperada
  (DA-29, `expected_composition`). La plantilla v10 lo dice, y la validación de códigos ya
  impide usar un alimento que no se ofreció.
- Un fragmento puede nombrar un alimento que el paciente no puede comer. La cita lo muestra
  como fuente, no como indicación, y los ítems del plan siguen saliendo solo del catálogo
  permitido.

### 4. Consulta de recuperación (RNF-07)

- **Datos de entrada, solo estructurados:**
  - las condiciones de tipo `pathology` (`conditions[].name`, nombres del catálogo de
    patologías que cura el administrador);
  - las categorías de objetivo (`goal_categories`, DA-49 y DA-64);
  - la población (`population`, DA-64): franja de edad y estado fisiológico vigente, que
    calcula el backend sin enviar fechas;
  - el tipo y el nombre de catálogo del alimento o grupo de las alergias, intolerancias y
    rechazos (DA-63 y DA-71);
  - los tipos de comida pedidos (`meal_types`).
- **Nunca** se usan `goal` (texto libre), las observaciones, los textos de cocina, de
  trabajo, de hábitos o de comidas fuera del hogar, ni las preferencias.
- **Varias consultas fijas por patología, y por población y objetivo con guía propia,** una por
  aspecto (qué priorizar, qué limitar, cómo repartir las comidas). Son frases en español
  versionadas en el código (`consulta_v5`), llevan el prefijo `query: ` y nombran las
  comidas pedidas. Por ejemplo: "alimentos que conviene priorizar en el desayuno, almuerzo,
  merienda y cena de una persona con {patología}". Una población o un objetivo sin guía no
  suma consultas propias: lo cubren las de base (DA-71).
- **Una consulta por restricción** (a lo sumo 3): qué alimentos reemplazan a {nombre} para
  cubrir sus nutrientes, solo en los generales (DA-63). Una intolerancia a la leche busca
  además en la guía de lactosa (DA-71).
- **Consultas de base, para todo paciente** (DA-63): las 4 de una alimentación saludable,
  solo en los generales, con un cupo propio en el resultado (`cupo_base`). La lista de
  consultas nunca está vacía. El orden es patologías, poblaciones, objetivos, restricciones
  y base.
- **Filtro por documento.**
  - Cada documento del corpus lleva un alcance: una patología, un objetivo o "general".
  - Una tabla fija en el código relaciona los nombres de las patologías del catálogo y la
    categoría de objetivo con esos alcances, y otras hacen lo mismo con la población (DA-64),
    con el cruce de objetivo y población, y con la intolerancia a la leche (DA-71).
    Una restricción sin guía en el corpus busca solo en las generales.
  - La consulta de una patología busca en sus guías y en las generales. Una patología que la
    tabla no conoce busca en todo el corpus.
- **Recuperación:**
  - hasta 4 fragmentos por consulta y 10 en total, por similitud coseno, con un umbral
    mínimo; las consultas del paciente se intercalan por puesto y las de base completan su
    cupo (DA-63);
  - sin fragmentos repetidos;
  - con MMR, para que no lleguen fragmentos casi iguales de páginas vecinas.
- **Búsqueda exacta, sin índice ANN.** Son unos pocos miles de vectores, y una búsqueda
  exacta tarda milisegundos. Un índice HNSW se agrega solo si el corpus crece.
- **Calibración medida, no supuesta (T49).** Se mide el recall contra la matriz de T57:
  cada pauta DM2 y OBE cita una página de su guía, y se cuenta si las consultas de esa
  patología u objetivo traen un fragmento de esa página. Así se evalúa la recuperación por
  separado de la generación.
  - Con ese recall se eligen k, el umbral y el peso de MMR.
  - Con el mismo recall se decide si entran dos mejoras, una por una:
    - la búsqueda híbrida (texto completo con un `tsvector` por idioma, fusionado por RRF);
    - el contexto generado por fragmento.
  - Cada una entra solo si sube el recall.
  - **Lo que ya dice la medición del 05/12/2026** (Mediciones):
    - con el corpus C, las varias consultas y el filtro cubren 12 de las 13 pautas sin las
      mejoras;
    - la búsqueda híbrida no sube la cobertura y cambia la mezcla de fragmentos, así que
      sigue en T49;
    - **el reordenador queda fuera del diseño inicial.** No subió la cobertura, `bge` la
      bajó, y suma segundos por generación en x86 (más en ARM). Se reconsidera solo si T49,
      con el corpus final, encuentra pautas que la búsqueda densa no trae.
- Las patologías sin guía en el corpus (HTA, CEL, ALG hasta que T46 habilite sus fuentes)
  quedan bajo el umbral, y la generación sigue para ellas como en la v9.

### 5. Falla del corpus: fallback registrado, con la meta de que no se use

Si la base del corpus no responde, si la recuperación supera su tope
(`RAG_TIMEOUT_SECONDS`) o si el modelo no cargó, la generación sigue sin fragmentos ni
citas, con la regla de la v9:

- `retrieval.status` queda en `unavailable` con su `reason`;
- el backend lo guarda en `ai_generation`;
- el plan muestra el aviso "generado sin bibliografía".

No hay un código de error nuevo. Que el RAG funcione bien es requisito, así que el fallback
se vigila:

- **Al arrancar,** el servicio carga el modelo y comprueba la base. Si algo falla, lo deja
  en el log como error, sin impedir que el servicio levante.
- **`/health`** informa el estado del RAG (base, modelo y cantidad de fragmentos de la
  versión vigente del corpus).
- **El smoke test del CD de staging** falla si el RAG no está disponible, como ya falla si
  corre el proveedor simulado (T74).
- **En el compose,** `ia` depende de `postgres` en estado healthy.
- **La recuperación reintenta la conexión una vez** antes de declarar `unavailable`.
- **En la medición de T51,** una generación con `unavailable` cuenta como falla de la
  corrida.

`RAG_ENABLED=false` (`status: disabled`) existe solo para medir sin RAG con la misma
plantilla. No se usa en staging.

### 6. Biblioteca: LangChain para fragmentar y recuperar

**Fragmentado.** `langchain-text-splitters` rehace los fragmentos del corpus en la ingesta, sobre el
  Markdown que entrega Docling (punto 9):
  - primero por sección, con `MarkdownHeaderTextSplitter`;
  - después por tamaño, con `RecursiveCharacterTextSplitter`, de unos 1.200 caracteres
    (cerca de 310 tokens) con unos 150 de solapamiento;
  - sin cruzar páginas, para que cada fragmento conserve la `pagina_pdf` que se cita;
  - el título de la sección vigente pasa de una página a la siguiente.
- Cada fragmento guarda dos textos:
  - **el que se vectoriza:** documento › sección › texto. El encabezado ubica el fragmento
    aunque su texto no nombre la patología;
  - **el que se muestra y se cita:** solo el texto, dividido en oraciones numeradas
    (punto 2).
- Los tamaños finales se ajustan con la calibración de T49. El `HybridChunker` de Docling se
  compara ahí contra este fragmentado, y se adopta solo si mejora el recall.

**Recuperación.** `langchain-postgres` (`PGVectorStore`), con la versión fijada, sobre la
tabla `fragmento` de `nutria_rag` (punto 8), que es nuestra:
- se le declaran la columna de texto, la de vectores, el id y las columnas de metadatos
  (documento, alcance, página, versión del corpus), que se filtran con sus operadores;
- la búsqueda híbrida usa una columna `tsvector` propia, armada en la ingesta con la
  configuración del idioma de cada documento, y la fusión se configura a RRF;
- el MMR es el de la biblioteca;
- se conecta con el rol de solo lectura y no crea tablas: el esquema lo crea el SQL
  versionado de `nutria-ia`.

**Lo que queda propio:**
- el modelo de embeddings, expuesto como un `Embeddings` de LangChain, que agrega los
  prefijos `query: ` y `passage: ` (punto 7);
- un retriever chico que corre las varias consultas, une los resultados, saca repetidos y
  corta en 10.

Si `PGVectorStore` no resuelve bien algo puntual, como el texto completo en dos idiomas,
esa parte se escribe como un `BaseRetriever` propio de LangChain, con la misma interfaz y
sin rehacer lo demás.

Quedan fuera de LangChain, a propósito:
- la llamada al modelo de lenguaje y las plantillas, que ya tienen contrato estricto,
  plantillas con hash y trazas;
- la validación de las citas, que es una regla de NutrIA.

El módulo de recuperación se escribe sin atarse a la generación del plan, para que lo
reutilice la generación de recetas (RF-39, T69).

### 7. Modelo de embeddings: `intfloat/multilingual-e5-small` en ONNX Runtime

- **Por qué e5-small.** Es el que más pautas cubre en la medición: 5/6 en DM2 y 7/7 en OBE
  con el corpus C, contra 5/6 y 5/7 de granite. Cada consulta tarda unos 15 ms. Qwen3-0.6B
  no se pudo medir por su costo de CPU, y podía ganar como mucho una pauta.
- Se fija la revisión del modelo (`614241f`), y la versión queda en cada fragmento y en
  `retrieval.embedding_model`.
- **Ejecución:** `onnxruntime` + `tokenizers` + `numpy`, sin `sentence-transformers` ni
  PyTorch. Se hace mean pooling con la máscara de atención y normalización L2, con
  `passage: ` al indexar y `query: ` al consultar.
- **El modelo va dentro de la imagen.** El Dockerfile de `nutria-ia` baja `model.onnx` y
  `tokenizer.json` de Hugging Face con la revisión fijada y verifica su SHA-256. La capa
  queda en cache, así que solo se vuelve a bajar si cambia la revisión.
  - **Por qué no un volumen** (lo que preveía el README de `datos-rag`): el volumen agrega
    un paso manual en la VM, copiar el modelo. Si ese paso falla o queda una versión vieja,
    el RAG cae al fallback (`reason: model`), y modelo e imagen pueden quedar desfasados.
    Dentro de la imagen, el modelo viaja con el código que lo usa y el CD no necesita nada
    aparte.
  - **Costo:** la imagen crece lo que pesa el modelo, y el build necesita conexión a
    Hugging Face cuando cambia la revisión. No hay un límite fijo de imagen (DA-14).
- **Cuantización.** Se empieza con el fp32 (470 MB en disco), que entra con holgura en la
  memoria de la VM. Una versión int8 propia para ARM (`onnxruntime.quantization`) se adopta
  solo si el recall de T49 no baja.
- **Un test de contrato** fija 384 dimensiones y el mismo vector para el mismo texto, como
  ya prevé la estrategia de pruebas.

### 8. Base separada: `nutria_rag` en el mismo Postgres

- **Base `nutria_rag` con dos roles,** ninguno con `SUPERUSER`, `CREATEDB` ni `CREATEROLE`,
  y los dos usados solo por `nutria-ia`:
  - `nutria_rag`, dueño de la base. Lo usa la ingesta (`RAG_INGEST_DATABASE_URL`).
  - `nutria_rag_lectura`, con `SELECT` solamente. Lo usa el servicio en marcha
    (`RAG_DATABASE_URL`).
  Así, un servicio comprometido no puede reescribir el corpus para meter pautas falsas que
  después se citen (riesgos 15 y 18).
- **El backend no se conecta a `nutria_rag`.** La base operativa revoca `CONNECT` a
  `PUBLIC`, así que los roles del corpus no pueden conectarse a ella.
- **Script SQL idempotente, versionado en `nutria-backend`** junto al compose. Crea los
  roles, la base, los permisos y la extensión `vector`, que necesita superusuario. Corre con las credenciales de
  administrador del compose desde un servicio `tools`, con un comando de la raíz `nutria/`,
  y el CD de staging lo corre antes de levantar el stack.
- **El esquema de `nutria_rag` lo mantiene `nutria-ia`,** en SQL versionado, no con Prisma.
  Tiene dos tablas:
  - `documento`: metadatos, licencia, URL, hash y versión del corpus;
  - `fragmento`, con:
    - el texto que se cita y sus oraciones numeradas (`jsonb`);
    - el texto que se vectoriza (documento › sección › texto);
    - documento, alcance, sección y `pagina_pdf`;
    - `vector(384)` y `tsvector` con la configuración del idioma del documento;
    - versión del corpus y modelo.
  La ingesta de una versión nueva reemplaza la anterior en una transacción y descarta los
  fragmentos con el mismo texto.
- **La ingesta corre en el contenedor de `nutria-ia`,** con un comando de la raíz que lee
  `datos-rag/` montado en solo lectura. En staging se copia a la VM solo el corpus
  procesado (el modelo ya viene en la imagen), y la ingesta se corre una vez por versión
  del corpus.

### 9. Extracción y preparación del corpus: Docling, fuera del servicio

- **Docling extrae los PDF** a Markdown por página, con OCR para las páginas imagen, tablas
  y títulos de sección. Reemplaza a `pdftotext`.
- **Corre fuera de la imagen del servicio.** Va en una etapa propia del Dockerfile de
  `nutria-ia` o en un servicio `tools` del compose, con un comando de la raíz `nutria/`, una
  vez por versión del corpus.
  - El resultado es un corpus procesado y versionado en `datos-rag/` (fuera de git): un
    archivo por documento, con su página y su método (texto u OCR) en cada parte.
  - La ingesta liviana (punto 6) fragmenta, vectoriza y carga ese corpus.
  - La imagen que corre en la VM no lleva Docling ni PyTorch.
- **Limpieza, con reglas versionadas por documento en los metadatos del corpus:**
  - se excluyen las páginas que no tienen pautas: portadas, índices, avisos, bibliografía y
    anexos de metodología (perfiles GRADE, estrategias de búsqueda);
  - los encabezados y pies que Docling no quite se sacan por patrón;
  - las tablas quedan enteras, en un fragmento.
- **Revisión del OCR.** Ninguna página con OCR entra al corpus sin revisión. Para cada una
  hay un archivo de corrección versionado, que reemplaza al texto del OCR, con la misma
  lectura a mano que ya se hizo para OBE pp. 30, 31 y 33 en T57. El fragmento queda marcado
  con su método, y lo que se cita es el texto corregido.
- **trafilatura** se usa solo si T46 suma una fuente que exista únicamente como página web.

## Consecuencias

- **Cards que siguen:**
  - **T46:** composición del corpus, con las fuentes de `02_fuentes_por_revisar` (GAPA, MAN,
    HTA, CEL), la versión extensa de OBE y la revisión de derechos. Suma:
    - el alcance de cada documento, para el filtro;
    - las páginas que se excluyen;
    - la corrección de las páginas con OCR.
  - **Extracción con Docling** (punto 9), sobre el corpus inicial primero.
  - **Base, ingesta y fragmentado** (puntos 6 a 8).
  - **T49:** recuperación y calibración por recall contra T57, incluidas las mejoras que
    entran solo si suben el recall.
  - **Contrato y plantilla v10** en `nutria-ia` (puntos 1 y 2).
  - **Backend y frontend:** guardar `retrieval` en `ai_generation`, guardar y mostrar las
    citas con obra y página, dejar que el profesional las quite, y mostrar el aviso de
    "generado sin bibliografía".
  - **T51:** medición contra la línea de base sin RAG vigente (DA-52, corrida del
    05/12/2026).
- **Modelo de datos del backend.** `ai_generation` suma la recuperación, y el plan suma sus
  citas. Las dos cosas van con migraciones nombradas en la card del backend. Con las citas,
  lo clínico que redacta la IA tiene fuente, como RF-47 exige para las reglas.
- **Imagen de `nutria-ia`:** unos 287 MB más en `site-packages` (196 MB del runtime y
  91 MB de `langchain-text-splitters` y `langchain-postgres`), sin PyTorch. Se suma el
  modelo, de 470 MB, que va dentro de la imagen. Docling, de 1,8 GB, va solo en la etapa de
  extracción, que no se despliega.
- **Pautas que hoy no se pueden recuperar.** Con el OCR corregido, OBE pp. 30 y 33 entran al
  corpus como texto. Son las fuentes de PA-OBE-02, PA-OBE-05 y PA-OBE-06, que
  `pautas-de-adecuacion.md` daba como fuera del alcance del RAG.
- **Más pasos antes de cada versión del corpus:** extraer, revisar el OCR y declarar las
  exclusiones. El costo está en la curaduría, no en el cómputo: el corpus inicial tiene 746
  páginas, a 1,2 s por página de texto, y las de OCR son pocas.
- **RNF-14:** hasta 10 fragmentos de unos 1.200 caracteres suman cerca de 3.000 tokens de
  entrada por generación. El P95 se mide en T51.
- **Riesgo 18:** baja en los dos textos que pueden citar, porque lo clínico queda con una
  fuente visible. Sigue el riesgo de una afirmación sin cita o con una cita que no la
  respalda.
- **Riesgo 15:** el corpus queda fuera del motor. Todos sus fragmentos tienen
  `revisado_por_nutricionista=false`, así que la selección de las fuentes (T46) y la
  revisión profesional de cada plan siguen siendo la barrera. La cita por oraciones hace que esa
  revisión sea posible.
- **RNF-07:** la consulta no usa ningún texto del paciente, y el corpus no tiene datos de
  pacientes. El proveedor externo recibe los fragmentos, que son bibliografía pública.
- **El fallback sin RAG es un estado vigilado, no el normal.** Se ve en `/health`, en el
  smoke test, en `ai_generation` y en el aviso del plan.
- **Actualiza decisiones anteriores:**
  - DA-13 queda completa en uso, biblioteca, modelo, extracción, base y roles. La
    composición del corpus sigue en T46.
  - DA-41: las pautas PA-OBE-02, PA-OBE-05 y PA-OBE-06 pasan a ser recuperables cuando
    entre el OCR corregido de OBE pp. 30 y 33.
  - DA-03 (`imagen-pgvector-desde-el-inicio.md`) suponía los embeddings en la base operativa
    y manejados con Prisma. La extensión se activa en `nutria_rag`, y el esquema no es de
    Prisma.
  - AGENTS.md y el skill `servicio-ia-fastapi` decían `sentence-transformers`. Se
    reemplaza por ONNX Runtime con `tokenizers`.
- **Trazabilidad:** Plan (RAG con LangChain o LlamaIndex); riesgos 15 y 18; IA2 DA-13, DA-28
  y Tabla 4; RNF-07, RNF-14; DA-29, DA-41, DA-49; T57, T61.
