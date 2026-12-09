# Calibración de la recuperación del RAG: parámetros, y qué mejoras no entran

**Fecha:** 08/12/2026
**Tarea relacionada:** T49

## Contexto

DA-55 (punto 6) dejó para T49 los parámetros de la recuperación: cuántos fragmentos por
consulta, el umbral de similitud y MMR. La búsqueda híbrida (RRF) y el contexto por
fragmento entran solo si suben el recall, y el reordenador queda fuera. T49 pide además
comparar el HybridChunker de Docling con el fragmentado de T48 (1.200 caracteres con 150 de
solapamiento).

La medida es el recall contra la matriz de T57 (`docs/pautas-de-adecuacion.md`):

- **Recall:** de las 13 pautas DM2 (guía 08) y OBE (guía 12), cuántas tienen al menos un
  fragmento recuperado de una de sus páginas. DM2 consulta con la patología `Diabetes` y
  OBE con `goal_category = lose_weight`, las dos con las cuatro comidas.
- **Útiles:** cuántos fragmentos recuperados son de una página de alguna pauta.
- **GEN:** de 11 pautas generales (GAPA pp. 26 y 27, Manual pp. 19 a 22), cuántas llegan
  en cada grupo, sumadas (máximo 22). Es la métrica secundaria: el plan también se apoya en
  las guías generales.

Lo mide `npm run rag:calibrar` (`nutria-ia/app/rag/calibracion.py`) con el corpus-v2
ingerido y el recuperador real. Barre 330 combinaciones de k (2 a 4), reparto entre la guía
propia y las generales, umbral (0 y de 0,86 a 0,90), `lambda_mult` (0,3 a 1) y búsqueda
híbrida. Las variantes de fragmentado y de contexto se miden con el mismo recuperador sobre
un almacén en memoria, que con el corpus ingerido da el mismo resultado que la base. Los
resultados quedan en `docs/mediciones-de-recuperacion/`.

## Alternativas consideradas

**Primera calibración, con el corpus tal como lo dejó T82** (1.597 fragmentos):

| Configuración | Recall | Útiles | GEN |
|---|---|---|---|
| Sin reparto: las 4 por consulta compiten entre la guía propia y las generales (umbral 0,88, MMR 0,7) | 9/13 | 7 | 13/22 |
| 3 de la guía propia y 1 de las generales, umbral 0,88, MMR 0,7 | 12/13 | 11 | 10/22 |
| Solo la guía propia, sin MMR | 13/13 | 13 | 0/22 |
| Búsqueda híbrida, la mejor de 66 combinaciones | 10/13 | 10 | 0/22 |

Sin reparto, los fragmentos de las guías generales tienen similitudes parecidas a los de la
guía de la patología y la desplazan. Sin generales se cubren las 13 pautas, pero el plan
pierde las guías alimentarias generales. La híbrida fusiona por RRF, sin MMR, y nunca pasó
de 10/13.

Variantes medidas en esa primera calibración, con los parámetros elegidos:

| Variante | Fragmentos | Recall | Útiles | GEN |
|---|---|---|---|---|
| Fragmentado de T48, 1.200 caracteres (el ingerido) | 1.597 | 12/13 | 11 | 10/22 |
| HybridChunker de Docling, 310 tokens | 1.651 | 10/13 | 10 | 7/22 |
| HybridChunker de Docling, 480 tokens | 1.269 | 13/13 | 11 | 10/22 |
| Fragmentado de T48, 1.500 caracteres | 1.384 | 13/13 | 10 | 10/22 |
| Fragmentado de T48, 1.800 caracteres | 1.257 | 13/13 | 11 | 10/22 |
| Contexto por fragmento (GPT-6 Luna, DM2, OBE y generales) | 1.272 | 11/13 | 9 | 12/22 |

- El HybridChunker solo mejora cuando sus fragmentos son más grandes, y el fragmentado de
  T48 al mismo tamaño da lo mismo: la mejora viene del tamaño, no del fragmentador.
- El contexto por fragmento costó US$ 0,198 y bajó el recall.
- La pauta que faltaba, PA-OBE-01, aparecía con fragmentos más grandes. Sobre 13 pautas era
  una diferencia dentro del ruido, y fragmentos más grandes suman tokens al prompt y pasan
  más seguido el límite de 512 tokens del modelo.

**Testimonios de OBE.** Las pruebas con el proveedor real mostraron fragmentos de la guía de
obesidad ocupados por testimonios de pacientes: la guía intercala 43, y no son pautas. El
procesamiento del corpus ahora los saca (`bloques_excluidos` en el manifiesto) y el corpus
ingerido queda en 1.583 fragmentos. Con eso, la calibración repetida da:

| Configuración (corpus sin testimonios) | Recall | Útiles | GEN |
|---|---|---|---|
| Sin reparto (umbral 0,88, MMR 0,7) | 11/13 | 8 | 13/22 |
| **3 de la guía propia y 1 de las generales, umbral 0,88, MMR 0,7** | **13/13** | **13** | **10/22** |
| Solo la guía propia, MMR 0,7 | 13/13 | 15 | 0/22 |
| Búsqueda híbrida, la mejor de 66 combinaciones | 10/13 | 9 | 0/22 |

La híbrida sigue sin pasar de 10/13: frente a la densa sin MMR con el mismo k, reparto y
umbral, pierde en 61 de 66 combinaciones.

## Decisión

- **Parámetros** (`Parametros` en `nutria-ia/app/services/recuperacion/recuperador.py`):
  4 fragmentos por consulta (3 de la guía propia y 1 de las generales), 10 en total, umbral
  de similitud coseno 0,88, MMR con `fetch_k` 20 y `lambda_mult` 0,7, sin búsqueda híbrida.
  Cubre las 13 pautas DM2 y OBE. Con e5-small las similitudes del corpus caen entre 0,86 y
  0,91, así que el umbral es estrecho a propósito.
- **Testimonios de OBE:** fuera del corpus procesado.
- **Búsqueda híbrida:** queda implementada (RRF con el `tsvector` del idioma de cada fila,
  porque la de `langchain-postgres` usa un solo idioma y reemplaza la distancia por el
  puntaje RRF) y apagada: nunca pasó de 10/13.
- **Fragmentado:** sigue el de T48 a 1.200 caracteres. El HybridChunker no entra.
- **Contexto por fragmento:** no entra.
- **Reordenador:** fuera, como decidió DA-55.

## Consecuencias

- Un cambio de consultas, parámetros o fragmentado se mide con `npm run rag:calibrar`
  contra la última medición registrada antes de adoptarlo.
- Con más pautas en la matriz (HTA, CEL), el tamaño del fragmento se puede volver a medir
  con menos ruido.
- Un bloque de una guía que no es contenido (testimonios, notas editoriales) va en
  `bloques_excluidos` del manifiesto, y el corpus se vuelve a ingerir y calibrar.
- **Completa DA-55 (punto 6):** k, umbral, MMR y el reparto entre guía propia y generales
  quedan fijados; la búsqueda híbrida, el contexto por fragmento y el HybridChunker se
  midieron y no entran.
- **Actualiza DA-56:** el corpus-v2 procesado excluye los testimonios de OBE.
- **Trazabilidad:** DA-41 (matriz de T57), DA-55, DA-56; RNF-07.
