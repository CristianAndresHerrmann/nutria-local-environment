---
name: servicio-ia-fastapi
description: Cómo armar o modificar un endpoint del servicio de IA (FastAPI) de NutrIA — contrato, prompts, trazabilidad y qué datos no se envían al proveedor. Usar al tocar código en nutria-ia.
---

# Servicio de IA — FastAPI

Este skill opera dentro de `nutria-ia/`. El servicio de IA es un asistente del
nutricionista, no un reemplazo: propone, no decide, y no aplica restricciones
clínicas por su cuenta.

## Contrato de cada endpoint

- **Pydantic estricto** en request y response: nada de aceptar o devolver campos
  sueltos sin schema. Si el modelo generativo devuelve algo que no matchea el
  schema esperado, es un error a manejar explícitamente, no algo que se pasa
  igual al backend.
- **Prompts versionados**: cada prompt vive identificado con una versión (por
  ejemplo, en el nombre de archivo o una constante), para poder rastrear qué
  versión generó una respuesta dada.
- **Parseo estricto de la respuesta del modelo**: si la respuesta no matchea la
  estructura esperada, se reintenta o se falla explícitamente — no se intenta
  "adivinar" la estructura con regex ad hoc.

## Qué no se envía al proveedor externo

- Ningún dato personal identificable del paciente (nombre, contacto, etc.).
- Ninguna regla clínica ni resultado del motor de reglas determinístico — ese
  motor vive en el backend y no se replica ni se consulta al modelo generativo.
- Antes de agregar un campo nuevo al payload que se envía al proveedor,
  confirmar explícitamente que no es dato personal ni dato clínico crítico.

## Trazabilidad

Registrar entrada, prompt/versión usada, respuesta del modelo y si fue validada o
no — sin incluir los datos personales del paciente en ese registro (anonimizar o
referenciar por id interno).

## Código simple

- Antes de crear un módulo, buscar en `app/services/` y `app/schemas/`: la limpieza de textos
  del modelo vive en `citation_marks.py`.
- No sumar variables de entorno, parámetros ni reintentos que la tarea no pide.
- Al terminar, `npm run lint:ia` y `npm run test:ia` en verde.

## Prohibido

- No inventar ni afirmar reglas clínicas nuevas: las reglas clínicas las define
  el motor determinístico del backend (`REGLA_CLINICA`, `HALLAZGO`), este
  servicio no las genera ni las modifica.
- No afirmar que una respuesta de IA es "clínicamente segura" — eso lo determina
  la validación posterior (motor de reglas + revisión del nutricionista), nunca
  el propio servicio de IA.
- No usar datos reales de pacientes en pruebas o demos del servicio.

## Infraestructura (referencia)

ONNX Runtime en vez de PyTorch (imagen más liviana, build más rápido en ARM y
menos memoria en la VM de staging; sin un tope de tamaño fijo), embeddings locales con
`intfloat/multilingual-e5-small` (384 dimensiones) en `onnxruntime` + `tokenizers`, sin
`sentence-transformers`, contra `pgvector` en la base separada `nutria_rag`. La ingesta
escribe con el rol dueño (`RAG_INGEST_DATABASE_URL`) y el servicio en marcha lee con un rol
de solo lectura (`RAG_DATABASE_URL`). El esquema de `nutria_rag` es SQL versionado en
`app/rag/sql/` (un archivo nuevo por cambio, nunca editar uno aplicado), y se aplica con
`npm run rag:esquema`; las pruebas contra la base llevan el marcador `integracion` y se
corren con `npm run test:ia:integracion`. La ingesta (`app/rag/ingesta.py`) se corre con
`npm run rag:ingesta`, una vez por versión del corpus; el modelo viene en la imagen
(`app/rag/embeddings.py`, revisión fijada y SHA-256 en el Dockerfile). La recuperación arma la consulta solo con datos estructurados
(patologías, `goal_categories`, `population`, nombres de catálogo de las alergias,
intolerancias y rechazos, y tipos de comida), nunca con texto libre del paciente, las
observaciones de las condiciones ni fechas (DA-63, DA-64). La recuperación
usa `PGVectorStore` de `langchain-postgres` sobre la tabla propia `fragmento`; la llamada al modelo de lenguaje y las plantillas no usan LangChain. Las citas
nombran un fragmento enviado y los números de sus oraciones (la IA no copia texto), y se
validan contra los fragmentos enviados. La recuperación vive en `app/services/recuperacion/`
(consultas y tabla de alcances, almacén, recuperador con sus `Parametros`); si falla, la
generación sigue sin bibliografía (`retrieval.status` `unavailable`). Un cambio de consultas,
parámetros o fragmentado se mide con `npm run rag:calibrar` antes de adoptarlo. Diseño
completo en `docs/decisiones/diseno-del-rag.md` (DA-55). En staging el
servicio no tiene ruta pública: solo lo alcanza el backend por la red interna de
Docker (`docker-compose.staging.yml` de `nutria-backend`) — nunca expuesto público.
