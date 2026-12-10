# Composición del corpus v3: guías de embarazo, lactancia y personas mayores

**Fecha:** 09/12/2026
**Tarea relacionada:** T79

## Contexto

Con la población del paciente en la consulta (DA-64), las guías de esas poblaciones ya tienen
quién las pida. DA-56 había dejado el corpus en fuentes oficiales, y en T79 se decidió aceptar
también las provinciales y las de CABA, sin sociedades científicas.

## Alternativas consideradas

- **Pautas MSP Uruguay 2024 solas para embarazo.** Son las más nuevas, pero de otra
  jurisdicción.
- **Nutrición y embarazo, MSAL 2012, sola.** Es argentina, pero de 2012 y con vigencia no
  confirmada.
- **"Recomendaciones de alimentación y nutrición para personas mayores"** (5 páginas). No
  identifica el ministerio que la emite, y su última página es un protocolo de COVID: queda
  afuera.
- **"Nutrición y deporte: mini guía para deportistas"** (GCBA, 2025). La URL que dan los
  buscadores responde 404, y la página del programa "Alimentá tu Juego" no publica el
  documento: sin archivo verificable, no entra.

## Decisión

El corpus v3 es el v2 (13 documentos) más cuatro entradas, todas con capa de texto y sin OCR:

| ID | Clave | Documento | Alcance | Páginas (PDF) |
|---|---|---|---|---|
| 17 | EMB | Nutrición y embarazo, MSAL (Dir. Nac. de Maternidad e Infancia), 2012 | `embarazo` | 2, 4 a 9, 11 a 15, 18 |
| 18 | EMBUY | Pautas de atención nutricional de la mujer durante el embarazo y la lactancia, MSP Uruguay, 2024 | `embarazo` | 33-34, 39, 65 a 75 |
| 18L | LAC | El mismo documento, sección de lactancia | `lactancia` | 108 a 113, 120 a 122 |
| 19 | PM | Manual de alimentación para personas mayores, MSAL (archivo de 2023) | `personas_mayores` | 12 a 27 (parte 2) |

- Solo entran las páginas de pautas alimentarias. Quedan afuera la antropometría, los
  requerimientos por nutriente y las dosis de suplementos: en el 17, la p. 10 (hierro); en el
  18, las pp. 114 a 119. Así se evita una indicación farmacológica aplicada a toda la población,
  como la de DM2 p. 254 (DA-59).
- Un mismo PDF puede ser dos documentos del manifiesto, uno por alcance (18 y 18L).
- Manifiesto `nutria-ia/corpus/corpus-v3.yaml`, con verificaciones por página. La extracción y
  el procesado van en `datos-rag/corpus-v3/`, fuera de git; el crudo y las correcciones de v2 se
  copiaron sin cambios.
- **Sin fuente oficial en el corpus:**
  - niñez y adolescencia, más allá de la GAPA (que es para mayores de 2 años);
  - subir y mantener el peso;
  - masa muscular y deporte.
  Consultan solo los generales.

## Consecuencias

- Ingesta: 17 documentos y 1756 fragmentos (21 repetidos descartados).
- Calibración (`mediciones-de-recuperacion/2026-12-10-t79-consulta-v3.json`):
  - el recall DM2 y OBE sigue en 13 de 13, y las pautas GEN en 11 de 11 en los tres grupos;
  - fragmentos de la guía propia con los parámetros vigentes: persona mayor 5, embarazo 5,
    lactancia 2. Con umbral 0,87, lactancia llega a 4 sin mover el recall. No se cambia en esta
    corrida, para medir un cambio por vez (DA-44).
- La guía argentina de embarazo es de 2012, y su vigencia es un tema para T65.
- Las condiciones de uso siguen las de cada portal, y la distribución se diseña al
  comercializar.
- Amplía DA-56.
