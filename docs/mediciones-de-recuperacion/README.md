# Mediciones de la recuperación del RAG

Resultados de `npm run rag:calibrar` (`nutria-ia/app/rag/calibracion.py`): recall de la
recuperación contra la matriz de pautas de T57, con el corpus ingerido en `nutria_rag`.
Cada corrida deja un JSON `AAAA-MM-DD-<etiqueta>.json` con los parámetros vigentes, la mejor
combinación por recall y el barrido completo. La decisión que salió de estas mediciones es
DA-58 ([`calibracion-de-la-recuperacion.md`](../decisiones/calibracion-de-la-recuperacion.md)).

## Qué se mide

- **Recall:** de las 13 pautas DM2 (guía 08) y OBE (guía 12), cuántas tienen al menos un
  fragmento recuperado de una de sus páginas. DM2 consulta con la patología `Diabetes` y OBE
  con `goal_category = lose_weight`, las dos con las cuatro comidas.
- **Útiles:** fragmentos recuperados de una página de alguna pauta.
- **GEN:** pautas generales (GAPA pp. 26 y 27, Manual pp. 19 a 22; 11 en total) cubiertas en
  cada grupo, sumadas (máximo 22).

## Vigente (08/12/2026, corpus-v2 sin los testimonios de OBE, 1.583 fragmentos)

4 fragmentos por consulta (3 de la guía propia y 1 de las generales), 10 en total, umbral
0,88, MMR con `lambda_mult` 0,7, sin búsqueda híbrida: **13 de 13** pautas, 13 útiles, GEN
10 de 22.

## Corridas

| Archivo | Qué mide | Recall | Útiles | GEN | Veredicto |
|---|---|---|---|---|---|
| `2026-12-08-t49-calibracion.json` | Barrido de 330 combinaciones sobre el corpus sin testimonios | 13/13 la vigente | 13 | 10 | Vigente. La híbrida no pasa de 10/13 |
| `2026-12-08-t49-hybridchunker-310.json` | HybridChunker de Docling, 310 tokens | 10/13 | 10 | 7 | No entra |
| `2026-12-08-t49-hybridchunker-480.json` | HybridChunker de Docling, 480 tokens | 13/13 | 11 | 10 | No entra: el de T48 al mismo tamaño da lo mismo |
| `2026-12-08-t49-fragmentado-t48-1500.json` | Fragmentado de T48, 1.500 caracteres | 13/13 | 10 | 10 | Sin adoptar |
| `2026-12-08-t49-fragmentado-t48-1800.json` | Fragmentado de T48, 1.800 caracteres | 13/13 | 11 | 10 | Sin adoptar: una pauta más, dentro del ruido |
| `2026-12-08-t49-contexto-por-fragmento.json` | Contexto por fragmento con GPT-6 Luna (DM2, OBE y generales), US$ 0,198 | 11/13 | 9 | 12 | No entra |

Las variantes (todas menos la primera) se midieron antes de sacar los testimonios de OBE,
contra el corpus ingerido entonces (1.597 fragmentos), que con los parámetros vigentes daba
12 de 13. Sacar los testimonios cubrió la pauta que faltaba (PA-OBE-01) sin cambiar el
tamaño del fragmento.

Las variantes se miden con los parámetros vigentes sobre un almacén en memoria
(`comparacion_en_memoria` en cada JSON), que con el corpus ingerido da lo mismo que la
base. El reordenador quedó fuera por DA-55.
