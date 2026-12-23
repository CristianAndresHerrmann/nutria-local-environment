# Mediciones de la recuperación del RAG

Resultados de `npm run rag:calibrar` (`nutria-ia/app/rag/calibracion.py`): recall de la
recuperación contra la matriz de pautas de T57, con el corpus ingerido en `nutria_rag`.
Cada corrida deja un JSON `AAAA-MM-DD-<etiqueta>.json` con los parámetros vigentes, la mejor
combinación por recall y el barrido completo. La decisión que salió de estas mediciones es
DA-58 ([`calibracion-de-la-recuperacion.md`](../decisiones/calibracion-de-la-recuperacion.md)).

## Qué se mide

- **Recall:** de las 13 pautas DM2 (guía 08) y OBE (guía 12), cuántas tienen al menos un
  fragmento recuperado de una de sus páginas. DM2 consulta con la patología `Diabetes` y OBE
  con la categoría `lose_weight`, las dos con las cuatro comidas.
- **Útiles:** fragmentos recuperados de una página de alguna pauta.
- **GEN:** pautas generales (GAPA pp. 26 y 27, Manual pp. 19 a 22; 11 en total) cubiertas en
  cada grupo, sumadas. Desde `consulta_v2` (T79) hay un grupo `GEN`, un paciente sin datos que
  solo tiene las consultas de base (máximo 33 entre los tres grupos).
- **Poblaciones** (desde `consulta_v3` y el corpus v3): para persona mayor, embarazo y
  lactancia, cuántos de los fragmentos traídos son de las guías de su alcance. No hay pautas
  T57 para ellas. Desde `consulta_v4` (T86) se cuentan igual masa muscular, deporte, el bajo peso en
  personas mayores y la intolerancia a la leche.

## Vigente (23/12/2026, corpus-v4, 1.773 fragmentos, `consulta_v5`)

4 fragmentos por consulta de la guía propia, sin reparto con las generales (`k_general` 0),
cupo de 5 para las consultas de base, 10 en total, umbral 0,87, MMR con `lambda_mult` 0,7,
sin búsqueda híbrida: **13 de 13** pautas, 10 útiles, GEN 10 · 10 · 11 de 11 en DM2, OBE y
`GEN`; de la guía propia, persona mayor 5, embarazo 5, lactancia 4, masa muscular 2, deporte 4,
bajo peso en mayores 1 y lactosa 4 (DA-63, DA-65, DA-71).

## Corridas

| Archivo | Qué mide | Recall | Útiles | GEN | Veredicto |
|---|---|---|---|---|---|
| `2026-12-08-t49-calibracion.json` | Barrido de 330 combinaciones sobre el corpus sin testimonios | 13/13 la vigente | 13 | 10 | Vigente. La híbrida no pasa de 10/13 |
| `2026-12-08-t49-hybridchunker-310.json` | HybridChunker de Docling, 310 tokens | 10/13 | 10 | 7 | No entra |
| `2026-12-08-t49-hybridchunker-480.json` | HybridChunker de Docling, 480 tokens | 13/13 | 11 | 10 | No entra: el de T48 al mismo tamaño da lo mismo |
| `2026-12-08-t49-fragmentado-t48-1500.json` | Fragmentado de T48, 1.500 caracteres | 13/13 | 10 | 10 | Sin adoptar |
| `2026-12-08-t49-fragmentado-t48-1800.json` | Fragmentado de T48, 1.800 caracteres | 13/13 | 11 | 10 | Sin adoptar: una pauta más, dentro del ruido |
| `2026-12-08-t49-contexto-por-fragmento.json` | Contexto por fragmento con GPT-6 Luna (DM2, OBE y generales), US$ 0,198 | 11/13 | 9 | 12 | No entra |
| `2026-12-10-t79-consulta-v2.json` | `consulta_v2` (consultas de base y de restricciones) y barrido del cupo de base, corpus-v2 | 13/13 | 10 | 31 de 33 | Vigente en T79 (DA-63): el cupo de 5 cubre la GAPA p. 27, a costa de 3 útiles |
| `2026-12-10-t79-consulta-v3.json` | `consulta_v3` (poblaciones y objetivos) con el corpus-v3 | 13/13 | 10 | 31 de 33 | Vigente en T79 (DA-64, DA-65). Lactancia trae 2 fragmentos de su guía con umbral 0,88 y 4 con 0,87; el umbral no se cambia en esta corrida |
| `2026-12-23-t86-corpus-v4.json` | `consulta_v4` (deporte, adolescencia, peso y lactosa) con el corpus-v4 | 13/13 | 10 | 31 de 33 | Seis fuentes, umbral 0,88. No llega nada de masa muscular, subir de peso ni bajo peso en mayores; con 0,87 llegan masa muscular (2) y bajo peso (1) |
| `2026-12-23-t86-corpus-v4-integrado.json` | El corpus-v4 integrado: sin las guías de adolescencia ni de subir de peso, umbral 0,87 | 13/13 | 10 | 31 de 33 | Integrado (DA-71), con `consulta_v4` |
| `2026-12-23-t86-consulta-v5.json` | `consulta_v5`: sin consultas para una población u objetivo sin guía | 13/13 | 10 | 31 de 33 | Vigente (DA-71). Mismo resultado |

Las variantes (todas menos la primera) se midieron antes de sacar los testimonios de OBE,
contra el corpus ingerido entonces (1.597 fragmentos), que con los parámetros vigentes daba
12 de 13. Sacar los testimonios cubrió la pauta que faltaba (PA-OBE-01) sin cambiar el
tamaño del fragmento.

Las variantes se miden con los parámetros vigentes sobre un almacén en memoria
(`comparacion_en_memoria` en cada JSON), que con el corpus ingerido da lo mismo que la
base. El reordenador quedó fuera por DA-55.
