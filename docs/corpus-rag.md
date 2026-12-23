# Corpus bibliográfico del RAG

Qué documentos forman el corpus del RAG, de dónde salen, qué páginas entran y con qué
condiciones de uso. El servicio de IA recupera fragmentos de estos documentos y los cita
(DA-55). El corpus no tiene datos de pacientes y no interviene en las reglas clínicas
(DA-13). Fundamento de la composición en
[DA-56](decisiones/composicion-del-corpus-v2.md), [DA-65](decisiones/composicion-del-corpus-v3.md) y
[DA-71](decisiones/composicion-del-corpus-v4.md).

Trazabilidad: Plan 5.6 (casos clínico-nutricionales), riesgos 15 y 18; IA2 DA-13; DA-41,
DA-55; T46, T57, T79, T86.

## Versión vigente: `corpus-v4` (23/12/2026)

El v3 más cuatro fuentes: dos de deporte, una de bajo peso en personas mayores y una de intolerancia a
la lactosa (T86, DA-71). Son 21 documentos y 530 páginas; la ingesta deja 1.773 fragmentos. Detalle en
[Objetivos y restricciones](#objetivos-y-restricciones-corpus-v4-deporte-bajo-peso-y-lactosa).

## Versión anterior: `corpus-v3` (09/12/2026)

El v2 más las guías de embarazo, lactancia y personas mayores (T79, DA-65), que la consulta
pide según la población del paciente (DA-64). Son 17 documentos (13 del v2 y 4 entradas
nuevas) y 521 páginas; la ingesta deja 1.756 fragmentos. Detalle en
[Poblaciones](#poblaciones-corpus-v3-embarazo-lactancia-y-personas-mayores).

## Versión anterior: `corpus-v2` (07/12/2026)

Parte del paquete del 27/10/2026 (`datos-rag/corpus-v1/`, fuera de git). Ese paquete
inventarió 30 referencias y armó un corpus inicial de 8 documentos. La v2:

- **suma** la GAPA, su Manual, la GPC de HTA, la GPC de enfermedad celíaca y la guía de
  ANMAT de menú libre de gluten, que son las fuentes de las pautas de T57 y de la matriz de
  T55;
- **suma** la GPC nacional de prevención cardiovascular, la guía nacional de enfermedad
  renal crónica y la guía nacional de dislipemias de Uruguay, para pacientes con esas
  patologías aunque todavía no estén en el catálogo;
- **saca** el consenso ADA/EASD 2026 y dos revisiones sistemáticas (DASH y dieta
  mediterránea), que no son guías oficiales;
- **define**, por documento, el alcance (para el filtro de la recuperación) y las páginas
  que entran.

Son 13 documentos y 469 páginas. Los fragmentos los arma la ingesta (T48), con la
extracción de Docling.

## Criterios

### Inclusión

Un documento entra si cumple todo esto:

1. **Es una guía oficial o bibliografía general de un organismo identificable:** el
   Ministerio de Salud de la Nación, ANMAT o un organismo intergubernamental (OMS, FAO).
   Desde DA-65 también valen las fuentes oficiales provinciales y las de CABA. El ministerio de
   salud de otro país entra solo por la excepción del criterio 5.
2. **Tiene URL oficial y versión** (edición o año) verificadas. Sin URL oficial y versión,
   no se incorpora.
3. **Tiene sus condiciones de uso registradas:** la licencia o la declaración del
   documento. Si el documento no declara nada, se registra el régimen del sitio que lo
   publica.
4. **Tiene contenido de alimentación** para la población adulta general, para una patología,
   para un objetivo del paciente (DA-64; hoy solo "bajar de peso", `lose_weight`, tiene guía)
   o para una población que el paciente tenga como dato (embarazo, lactancia y personas
   mayores, DA-65). Una guía sin pautas de alimentación no le aporta nada al plan.
5. **Respeta la jurisdicción:** si una guía argentina trata el tema, se usa la argentina.
   Una recomendación de otro país no reemplaza a una argentina, y el corpus de 2026 pide no
   mezclarlas. **Excepción:** si ninguna guía oficial argentina trae pautas de alimentación
   para una patología, entra la guía oficial del ministerio de salud de un país de la
   región, con su propio alcance: es el caso de la de dislipemias de Uruguay (31).
   Cristian aprobó la excepción el 07/12/2026. Desde DA-65 entra también la guía de embarazo
   y lactancia de Uruguay (18 y 18L). En embarazo acompaña a la argentina (17), que es de
   2012 y de vigencia no confirmada.

**Criterio ampliado (Cristian, 10/12/2026; DA-71).** Desde el corpus v4 los criterios 1 y 5 se amplían:
entran también guías oficiales de otros países, de organismos internacionales y posicionamientos de
sociedades científicas. Se prefieren las oficiales, y primero las argentinas y de la región. De cada
fuente se registran autor, año, sustento y licencia. No entran las que tienen participación de marcas.

### Exclusión

- Blogs, material comercial y documentos sin autor u organismo identificable.
- Artículos y revisiones sistemáticas: no son guías y no se convierten en pautas.
- Documentos con derechos reservados, licencia ND o sin condiciones conocidas, cuando el
  uso que haría NutrIA (fragmentar y citar) no está cubierto.
- Guías de una población que el paciente no tenga como dato que dispare su consulta. Desde
  T79 lo tienen las personas mayores, el embarazo y la lactancia (ver
  [Poblaciones](#poblaciones-corpus-v3-embarazo-lactancia-y-personas-mayores)).
- **Nunca datos de pacientes**, ni reales ni ficticios (DA-13).

### Páginas que entran

Por documento, entran las páginas con pautas o recomendaciones. Quedan fuera, como fija
DA-55:

- portadas, autoridades, créditos, índices y abreviaturas;
- bibliografía;
- anexos de metodología: preguntas PICO, conflictos de intereses, estrategias de búsqueda,
  perfiles GRADE, tablas de resumen de evidencia y marcos EtD;
- capítulos de diagnóstico epidemiológico o de desarrollo de la guía, que no tienen pautas.

Hay una excepción. En la guía de enfermedad renal (15), las consideraciones de aplicación
de las recomendaciones de alimentación están dentro del marco EtD, así que entran solo esas
páginas (pp. 31 a 33).

Las páginas son `pagina_pdf`: la página física del archivo, empezando en 1. Es el número
que se guarda en cada fragmento y se cita. En el Manual de la GAPA la página impresa va de
1 a 6 más adelante que la del PDF. En las demás fuentes coinciden, salvo las de la OMS, que
numeran el frente en romanos.

## Documentos del corpus v2

### Ficha bibliográfica

| ID | Clave | Título | Organismo | Edición | Alcance |
|---|---|---|---|---|---|
| 01 | GAPA | Guías Alimentarias para la Población Argentina. Documento técnico metodológico | Ministerio de Salud de la Nación | 2016, aprobadas por la Res. 693/2019 (Anexo I). El archivo trae las autoridades de 2020 | `general` |
| 02 | MAN | Manual para la aplicación de las Guías Alimentarias para la Población Argentina | Ministerio de Salud de la Nación | 2018, aprobado por la Res. 693/2019 (Anexo II). El archivo trae las autoridades de 2020 | `general` |
| 05 | — | Dietas saludables sostenibles: principios rectores | FAO y OMS | 2020 (edición en español; la inglesa es de 2019) | `general` |
| 06 | — | Carbohydrate intake for adults and children: WHO guideline | OMS | 2023 | `general` |
| 07 | — | Saturated fatty acid and trans-fatty acid intake for adults and children: WHO guideline | OMS | 2023 | `general` |
| 08 | DM2 | Guía de Práctica Clínica Nacional sobre Prevención, Diagnóstico y Tratamiento de la Diabetes Mellitus Tipo 2 (versión extensa) | Ministerio de Salud de la Nación | 2019 | `diabetes` |
| 09 | HTA | Guía de Práctica Clínica Nacional. Prevención, Diagnóstico y Tratamiento de la Hipertensión Arterial. Versión breve para el equipo de salud | Ministerio de Salud de la Nación | 2026, presentada el 22/05/2026 | `hipertension` |
| 10 | CV | Guía de práctica clínica nacional sobre prevención cardiovascular | Ministerio de Salud de la Nación | 2021. El archivo se difundió en 2023 | `cardiovascular` |
| 12 | OBE | Guía de Práctica Clínica Nacional sobre Abordaje Integral de la Obesidad en personas adultas. Versión breve para equipos de salud | Ministerio de Salud de la Nación | 2023 | `lose_weight` |
| 13 | CEL | Guía de práctica clínica sobre diagnóstico y tratamiento de la enfermedad celíaca en el primer nivel de atención | Ministerio de Salud de la Nación | 2016 | `celiaquia` |
| 14 | ALG | Guía de recomendaciones para un menú libre de gluten seguro, 2.ª edición | ANMAT / INAL | Octubre de 2023, aprobada por la Disp. ANMAT 10867/2023 | `celiaquia` |
| 15 | ERC | Guía nacional de manejo de la enfermedad renal crónica en adultos en el primer nivel de atención | Ministerio de Salud de la Nación (adapta la guía OPS/OMS 2020) | Versión 2022 | `renal` |
| 31 | DLP | Guía nacional de recomendaciones para el abordaje de las dislipemias del adulto | Ministerio de Salud Pública de Uruguay | 2024. El archivo es la versión corregida que publica el MSP (02/2026) | `cardiovascular` |

- **Alcance.** Lo usa el filtro por documento de la recuperación (DA-55, punto 4). La
  consulta de un alcance busca en sus documentos y en los `general`. Tablas fijas en el
  servicio de IA (`app/services/recuperacion/consultas.py`) traducen los datos del paciente
  a alcances, también los de los corpus v3 y v4:

  | Dato del paciente | Alcance |
  |---|---|
  | Patología `Diabetes` (hoy; la guía es solo de tipo 2: ver abajo) | `diabetes` |
  | Patología diabetes tipo 2, cuando el catálogo la separe | `diabetes` |
  | Patología diabetes tipo 1, cuando el catálogo la separe | solo `general` |
  | Patología prediabetes (glucemia alterada en ayunas o tolerancia a la glucosa alterada), cuando el administrador la cree | `diabetes` |
  | Patología `Hipertensión` | `hipertension` |
  | Patología `Celiaquía` | `celiaquia` |
  | `goal_categories` incluye `lose_weight` | `lose_weight` |
  | `goal_categories` incluye `gain_muscle` o `sports_performance` | `deporte` (DA-71) |
  | `goal_categories` incluye `gain_weight` y `population`, `older_adult` | `bajo_peso_mayores` (DA-71) |
  | `goal_categories` incluye `maintain_weight`, o `gain_weight` sin `older_adult` | no suma consultas propias: no tiene guía, lo cubren las de base (`consulta_v5`, DA-71) |
  | `goal_categories` incluye `improve_habits` u `other` | no suma consultas propias: lo cubren las de base (DA-63) |
  | `population` incluye `older_adult` | `personas_mayores` |
  | `population` incluye `pregnancy` | `embarazo` |
  | `population` incluye `lactation` | `lactancia` |
  | `population` incluye `child` o `adolescent` | no suma consultas propias: no tiene guía, lo cubren las de base (`consulta_v5`, DA-71) |
  | **Intolerancia** a la leche, los lácteos o la lactosa, sin alergia a ninguno de ellos | `lactosa` (DA-71) |
  | Las demás alergias, intolerancias y rechazos, con el nombre de catálogo del alimento o grupo | solo `general` (DA-63) |
  | Patología cardiovascular (dislipemia, cardiopatía), cuando el administrador la cree | `cardiovascular` |
  | Patología hígado graso (MASLD), cuando el administrador la cree | solo `general` (ver abajo) |
  | Patología renal (enfermedad renal crónica), cuando el administrador la cree | `renal` |

  Las patologías cardiovascular, renal y de hígado graso todavía no están en el catálogo.
  Hasta que el administrador las cargue y la tabla sume su nombre, una patología que la
  tabla no conoce busca en todo el corpus (DA-55), y ahí también encuentra estas guías.
- **`diabetes` es solo tipo 2.**
  - La GPC DM2 excluye de forma expresa la diabetes tipo 1, la LADA y la diabetes
    gestacional (p. 11).
  - La prediabetes sí está cubierta: la R5 recomienda un programa intensivo de estilo de
    vida (p. 21, dentro del rango incluido).
  - El catálogo tiene una sola patología, `Diabetes`. Hoy un paciente con tipo 1 recibe
    pautas de DM2, y le aplican las reglas por patología de diabetes de T35 y T55, que salen
    de la GPC DM2.
  - **Diabetes tipo 1 no tiene fuente en el corpus.** Ninguna guía cumple los criterios (ver
    [Patologías frecuentes sin guía oficial argentina](#patologías-frecuentes-sin-guía-oficial-argentina)).
    Por eso la tipo 1 se mapea solo a `general`, y no a todo el corpus, para que no
    recupere la GPC DM2.
  - Hace falta separar las dos en el catálogo y revisar a cuál se le aplican las reglas de
    diabetes. Es un cambio en `nutria-backend` (seed y matriz de reglas), en T80.
- **Hígado graso.** La guía de la Sociedad Argentina de Hepatología no entra, porque es de
  una sociedad científica. Igual sirve para saber qué cubrir. Su pauta de alimentación es
  el cambio de estilo de vida: dieta saludable, descenso de peso de al menos 5 % (7 a 10 %
  para la inflamación y la fibrosis), actividad física, y nada de alcohol ni tabaco (cap. de
  tratamiento). Eso ya lo cubren la GAPA y su Manual (`general`).
  - El descenso de peso se cubre con OBE cuando el objetivo es bajar de peso
    (`goal_categories`).
  - No se mapea a `lose_weight` por la patología, porque hay hígado graso sin exceso de peso.
- **Claves.** Son las de `pautas-de-adecuacion.md` y `reglas-clinicas.md`. CV, ERC y DLP
  son nuevas. DLP lleva el ID 31 porque no estaba en el inventario de corpus-v1 (01 a 30). Las fuentes de la OMS y la FAO no tienen clave, porque ninguna pauta ni regla las
  cita.
- **Sin reglas ni pautas para CV, DLP y ERC.** El motor no tiene reglas para esas patologías, ni
  hay pautas de T57 para medir su recuperación. Lo que el RAG le lleve a la IA lo revisa el
  profesional, como todo el plan.

### Origen, páginas y condiciones de uso

| ID | URL oficial (página / PDF) | Páginas incluidas (`pagina_pdf`) | Condiciones de uso |
|---|---|---|---|
| 01 | [Gráfica de la GAPA](https://www.argentina.gob.ar/salud/alimentacion-saludable/grafico) / [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2020-08/guias-alimentarias-para-la-poblacion-argentina.pdf) | 25–30 (cap. 2, mensajes y gráfica), 99–187 (cap. 4, objetivos nutricionales), 226–231 (5.2, de las recomendaciones a los mensajes): 101 de 264 | (a) |
| 02 | [Presentación del Manual](https://www.argentina.gob.ar/noticias/salud-presenta-un-manual-para-la-implementacion-de-las-guias-alimentarias-para-la-poblacion) / [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2020-08/guias-alimentarias-para-la-poblacion-argentina_manual-de-aplicacion_0.pdf) | 11–107 (caps. 1 a 3: gráfica, los 10 mensajes, rotulado), 129–138 (anexo de nutrientes y frutas y verduras de estación): 107 de 143 | (a) |
| 05 | [OMS](https://www.who.int/publications/i/item/9789241516648/) / [PDF de FAO](https://openknowledge.fao.org/server/api/core/bitstreams/46a559db-2c90-4267-b1f8-c2218b126c46/content) | 10–17 (introducción, objetivos, principios rectores y acciones): 8 de 44 | CC BY-NC-SA 3.0 IGO (p. 2) |
| 06 | [OMS](https://www.who.int/publications/i/item/9789240073593) / [PDF en NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/sites/books/NBK593396/pdf/Bookshelf_NBK593396.pdf) (b) | 9–17 (resumen e introducción), 36–43 (recomendaciones y aplicación): 17 de 100 | CC BY-NC-SA 3.0 IGO (p. 4) |
| 07 | [OMS](https://www.who.int/publications-detail-redirect/9789240073630) / [PDF en NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/sites/books/NBK593397/pdf/Bookshelf_NBK593397.pdf) (b) | 9–19 (resumen e introducción), 46–56 (recomendaciones y aplicación): 22 de 134 | CC BY-NC-SA 3.0 IGO (p. 4) |
| 08 | [GPC del MSAL](https://www.argentina.gob.ar/salud/habitos-saludables/guias-de-practica-clinica-y-documentos-de-apoyo) / [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2020-09/guia-nacional-practica-clinica-diabetes-mellitius-tipo2_2019.pdf) | 14–54 (recomendaciones), 138–151 (estrategias de aplicación), 244–254 (anexo práctico 1, alimentación, con el método del plato): 66 de 306 | "Acceso y uso libre, citándolos adecuadamente" (p. 8) |
| 09 | [Presentación](https://www.argentina.gob.ar/noticias/guia-breve-para-el-abordaje-de-la-hipertension-arterial-en-todos-los-niveles-de-atencion) / [PDF](https://www.argentina.gob.ar/sites/default/files/guia-breve-hta-2026-14-05.pdf) | 4–25 (de "Acerca de esta guía" a urgencias): 22 de 40 | (a) |
| 10 | [GPC del MSAL](https://www.argentina.gob.ar/salud/habitos-saludables/guias-de-practica-clinica-y-documentos-de-apoyo) / [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2023-03/GPCCardio_1703_20-3-2023.pdf) | 14–30 (acerca de la guía, recomendaciones y comentarios): 17 de 176 | (a) |
| 12 | [GPC del MSAL](https://www.argentina.gob.ar/salud/habitos-saludables/guias-de-practica-clinica-y-documentos-de-apoyo) / [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2023-12/gpc-obesidad-breve.pdf) | 6–48 (de la obesidad como problema de salud al sueño): 43 de 54 | "Acceso y uso libre, citando adecuadamente" (p. 5) |
| 13 | [GPC del MSAL](https://www.argentina.gob.ar/salud/habitos-saludables/guias-de-practica-clinica-y-documentos-de-apoyo) / [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2018-10/0000000634cnt-guia_enfermedad_celiaca_2016_web.pdf) | 21–48 (introducción, alcances, recomendaciones, diagnóstico, tratamiento): 28 de 75 | (a) |
| 14 | [Disp. 10867/2023](https://www.argentina.gob.ar/normativa/nacional/disposici%C3%B3n-10867-2023-395264/texto) / [PDF](https://www.argentina.gob.ar/sites/default/files/anmat_guia_menu_lg_2023.pdf) | 7–28 (módulos 1 a 7), 31 (anexo 2, rótulo): 23 de 41 | (a) |
| 15 | [Guías del Ministerio de Salud de Neuquén](https://salud.neuquen.gob.ar/guias-2/) / [PDF](https://salud.neuquen.gob.ar/wp-content/uploads/2024/10/Guia-Nacional-de-Manejo-de-la-ERC-en-adultos-en-el-PNA.pdf) (c) | 7–9 (presentación, alcance y uso), 16–19 (resumen de las recomendaciones), 31–33 (recomendaciones de sodio y de proteínas, con sus consideraciones): 10 de 164 | (c) |
| 31 | [Publicaciones del MSP](https://www.gub.uy/ministerio-salud-publica/comunicacion/publicaciones) / [PDF](https://www.gub.uy/ministerio-salud-publica/sites/ministerio-salud-publica/files/documentos/publicaciones/MSP_GUIA_%20ABORDAJE_DISLIPEMIAS_ADULTO_CORREGIDO_5_02%20(1).pdf) | 58–62 (cap. 7, recomendaciones nutricionales, con su tabla de recomendaciones y las notas de alimentos): 5 de 134 | (d) |

**(a) Sin declaración propia en el documento.** Se buscó en el texto completo y no aparece
ninguna licencia, ni las fórmulas "uso libre" o "reproducción". Se publica en
argentina.gob.ar, cuyos [términos y condiciones](https://www.argentina.gob.ar/terminos-y-condiciones)
dicen: "El Administrador licencia todos sus contenidos bajo la licencia Creative Commons
Atribución 4.0 Internacional […] excepto cuando se declare lo contrario" (verificado el
07/12/2026). Así que se trata como CC BY 4.0: se cita con obra, organismo, año y página,
que es lo que ya hace cada cita del RAG.

**(b) Copia de la OMS en NCBI Bookshelf.** El PDF que se guarda es el que la OMS distribuye
por NCBI Bookshelf. Tiene el mismo ISBN y la misma declaración de licencia (© World Health
Organization 2023, p. 4). IRIS, el repositorio de la OMS, le devuelve una página HTML a una
descarga automática (verificado el 07/12/2026). La URL oficial que se cita es la página de
la OMS.

**(c) Documento nacional publicado por una provincia.** La guía es del Ministerio de Salud
de la Nación (DNAIENT y Programa Nacional de Abordaje Integral de Enfermedades Renales),
pero la página nacional de GPC tiene vacía la sección de guías de enfermedad renal. Solo
publica una "Vía clínica" de una página, de 2024, sin pautas de alimentación (verificado el
07/12/2026). La URL oficial disponible es la del Ministerio de Salud de Neuquén.
- **Condiciones de uso:** ni el documento ni ese sitio declaran condiciones, así que es la
  única fuente del corpus sin un régimen registrado.
- **Por qué entra igual:** es una publicación oficial de acceso público, se cita con obra,
  organismo, año y página, y se incluyen solo 10 páginas.
- **Pendiente:** confirmar las condiciones con el Ministerio. Si se publica en
  argentina.gob.ar, la URL se reemplaza y pasa a (a).

**(d) Guía oficial de otro país, por la excepción del criterio 5.** Ninguna guía oficial
argentina trae pautas de alimentación para la dislipemia. La GPC cardiovascular (10) la
trata con fármacos, y de alimentación solo trae el plan reducido en sal (p. 19).
- **Condiciones de uso:** el documento no declara licencia ni restricciones. Los
  [términos del portal del MSP](https://www.gub.uy/ministerio-salud-publica/terminos-y-condiciones-de-uso)
  dicen: "Salvo indicación en contrario, la información contenida en el Portal será
  considerada de carácter público" (verificado el 07/12/2026). Se registra así, sin
  asimilarla a una licencia abierta, y se cita con obra, organismo, año y página.
- **Versión:** el MSP publica dos archivos de la misma guía. Entra el corregido (archivo del
  09/02/2026), que tiene las mismas páginas y capítulos que el original y un texto
  prácticamente igual. Hay otra copia en el sitio del Fondo Nacional de Recursos, con otra
  diagramación (101 páginas), que no se usa.
- **Lo que entra:** el cap. 7 completo, con las recomendaciones graduadas (p. 60) y las
  notas de alimentos de cada recomendación (pp. 61 y 62). Quedan fuera los capítulos de
  fármacos, el de actividad física (cap. 8) y las situaciones especiales (embarazo, personas
  mayores, ERC), que esperan las poblaciones pendientes.
- **Encaja con la GAPA:** el patrón es de tipo mediterráneo con alimentos rioplatenses
  (pulpas magras, aceites en crudo, legumbres, pescados de la región), y no contradice los
  mensajes de la GAPA.

### Archivo, integridad y extracción

| ID | Ruta local (en `datos-rag/corpus-v1/`) | Bytes | SHA-256 | Extracción en corpus-v1 | Páginas imagen dentro del rango |
|---|---|---|---|---|---|
| 01 | `02_fuentes_por_revisar/pdf/01_guias_alimentarias_para_la_poblacion_argentina.pdf` | 12855805 | `03e67e7a77b7ae68cb7bba5ccbf1e8e0b80b95a080f4feb44fdb9bd92cc7bc67` | texto | 28–30 (gráfica) |
| 02 | `02_fuentes_por_revisar/pdf/02_guias_alimentarias_para_la_poblacion_argentina_manual_de_aplicacion.pdf` | 13768273 | `417d2f9676126f859807ff18cba6f3bede6579c391a2420bab4d7f94232171b3` | **OCR, todo el documento** (escaneado) | todas |
| 05 | `01_corpus_rag_inicial/pdf/05_dietas_saludables_sostenibles_principios_rectores.pdf` | 6709078 | `10dac5a4f705cdc83c4810cde8ee6db5bc666b65694ac8e2955b3c0fd0e9db99` | texto | — |
| 06 | `01_corpus_rag_inicial/pdf/06_carbohydrate_intake_for_adults_and_children_who_guideline.pdf` | 1073722 | `81548c804ebf031aa06a71f762c4ed72f680d4cb2caba44b011459fe5c841cd0` | texto | — |
| 07 | `01_corpus_rag_inicial/pdf/07_saturated_fatty_acid_and_trans_fatty_acid_intake_for_adults_and_children_who_guideline.pdf` | 1309261 | `767c24d20e90357e71831e3e19813f79c84457c8a24ddbca931237a58bd3d503` | texto | — |
| 08 | `01_corpus_rag_inicial/pdf/08_guia_de_practica_clinica_nacional_sobre_prevencion_diagnostico_y_tratamiento_de_la_diabetes_mel.pdf` | 4762320 | `74983d655280ecd0c4355f7f25e85b6ba8d1a1061408130dfda036ed21169631` | texto | 244 (portada del anexo) |
| 09 | `02_fuentes_por_revisar/pdf/09_guia_de_practica_clinica_nacional_prevencion_diagnostico_y_tratamiento_de_la_hipertension_arter.pdf` | 2120505 | `f21863e081a4331a822eb348b1b792644e03edd9146e8789afefc588bf6ed220` | texto | 7 (vía clínica) |
| 10 | `02_fuentes_por_revisar/pdf/10_guia_de_practica_clinica_nacional_sobre_prevencion_cardiovascular.pdf` | 7931174 | `6088ec39b2ea5f51519111b2e42d7a5a4372fec30b4299190d7a03e618dc736a` | texto | — |
| 12 | `01_corpus_rag_inicial/pdf/12_guia_de_practica_clinica_nacional_sobre_abordaje_integral_de_la_obesidad_en_personas_adultas_ve.pdf` | 7552108 | `e6cc6e0651fff2fa7ae2fabc5d63c0cd6b2aeffc3eb6e3b2be17d9e625c96c44` | texto | 29–31 y 33 (en parte) |
| 13 | `02_fuentes_por_revisar/pdf/13_guia_de_practica_clinica_sobre_diagnostico_y_tratamiento_de_la_enfermedad_celiaca_en_el_primer_.pdf` | 1494056 | `0c93afef9d5da61cec5c55b370412f044d404364743d8accdc5868392e73fa88` | texto | — |
| 14 | `02_fuentes_por_revisar/pdf/14_guia_de_recomendaciones_para_un_menu_libre_de_gluten_seguro_segunda_edicion.pdf` | 3498595 | `ec0a584a673029c8229c3cdc59c9c30fbc908a300b5129272a99e23696c5a664` | texto | — |
| 15 | `02_fuentes_por_revisar/pdf/15_guia_nacional_de_manejo_de_la_enfermedad_renal_cronica_en_adultos_en_el_primer_nivel_de_atencio.pdf` | 2831770 | `270dff5366585797fb2a3d141c93a606653413bf778b35822bb8af8bc1d8e864` | texto | — |
| 31 | `../fuentes-t46/dislipemias-uy-2024.pdf` (fuera de corpus-v1) | 1096176 | `d796f95f45f6d4673a9e7d9995bcd13f82d22f6d7e7c38d383216b30622a6fdd` | sin extraer (tiene capa de texto) | — |
| 17 | `03_solo_consulta/pdf/17_nutricion_y_embarazo_recomendaciones_en_nutricion_para_los_equipos_de_salud.pdf` (v3) | 672485 | `662177938c5fec482b5660d819c08406b36522a82ed1321df9c4b2e881cf894f` | sin extraer (tiene capa de texto) | 17 (gráfica, fuera del rango) |
| 18, 18L | `02_fuentes_por_revisar/pdf/18_pautas_de_atencion_nutricional_de_la_mujer_durante_el_embarazo_y_la_lactancia.pdf` (v3) | 3476956 | `ac2b8f2d208b79c466f18caac17d08e4d74b936b2d2711367b86fc673ea75ba7` | texto | — |
| 19 | `02_fuentes_por_revisar/pdf/19_manual_de_alimentacion_para_personas_mayores_herramientas_para_los_equipos_de_salud_que_acompan.pdf` (v3) | 1961798 | `4f7a89e3e2cb7a1d5b8ec531a3bb551522a7a5da3038e709c2cc36f154817c47` | texto | — (la gráfica de la GAPA de la p. 14 repite el texto de la página) |

- **Fechas.**
  - Los 12 archivos de corpus-v1 se recuperaron el 27/10/2026, con el paquete, y se
    incorporan al corpus v2 el 07/12/2026. Ese día se volvieron a calcular sus SHA-256, y
    coinciden con los del inventario del paquete (`04_metadatos/bibliografia.json`).
  - La guía de dislipemias (31) se bajó y se incorporó el 07/12/2026.
- **Extracción.** La de corpus-v1 (`pdftotext`, y Tesseract en el Manual) quedó
  reemplazada por la de Docling (DA-55), hecha en T82: el corpus procesado está en
  `datos-rag/corpus-v2/procesado/`. Cómo se corre y qué deja cada paso: README de
  `nutria-ia`, sección "Corpus del RAG". El manifiesto de la herramienta
  (`nutria-ia/corpus/corpus-v2.yaml`) copia este inventario: si cambia uno, cambia el otro.
- **OCR.** Ninguna página con OCR entra sin revisión a mano (DA-55, punto 9). En T82 se
  revisaron las 116 páginas con OCR (las de la tabla y el Manual entero): cada una tiene su
  archivo de corrección en `datos-rag/corpus-v2/correcciones/`, transcripto desde la imagen
  de la página. Las lecturas a mano previas de OBE pp. 30, 31 y 33 (T57) y de la tabla de
  estación del Manual (DA-54) coinciden con las correcciones, salvo una coma: DA-54 escribe
  "pomelo, pera" y el original no la tiene.
- **Control de la transcripción.** El 08/12/2026 se contrastaron contra la imagen una muestra
  de 53 páginas corregidas y las tablas de las 73 páginas de texto sin corrección, sin
  observaciones. La muestra incluye las páginas con OCR y con figuras de fuera del Manual,
  la GAPA p. 103, las páginas citadas del Manual y 10 páginas del Manual al azar.
- **Figuras con texto.** Algunas páginas de texto tienen tablas o diagramas pegados como
  imagen, que Docling sin OCR no lee: OBE pp. 17, 18 y 36 a 41 (causas secundarias,
  fármacos, complicaciones y las tablas de ejercicio), ALG pp. 9, 17 y 27 (puntos claves,
  diagrama de flujo y solución de alcohol), HTA p. 15 (bebidas estándar) y la infografía de
  los principios rectores de 05 (pp. 14 y 15). También tienen su corrección, como las de
  OCR. La tabla 27 de la GAPA (p. 103), que Docling mezcló con sus notas, está corregida.
- **Testimonios de OBE.** La guía de obesidad intercala 43 testimonios de pacientes ("…",
  Persona de género…). No son pautas, y en las pruebas de T49 ocupaban fragmentos de la
  recuperación. El procesamiento los saca (`bloques_excluidos` en el manifiesto), también de
  las páginas corregidas.
- **Páginas en blanco.** CEL pp. 22, 32, 36 y 42 son dorsos en blanco: entran vacías.
- **Páginas citadas.** Toda página que citan las pautas, las reglas, el catálogo y las
  decisiones (59 páginas distintas) cae dentro de los rangos incluidos. Con la conversión de
  página impresa a `pagina_pdf`, eso incluye las del Manual. El manifiesto de `nutria-ia`
  guarda un fragmento de cada una, y el corpus procesado no se escribe si una no lo
  contiene.

## Distribución de los PDF

Los PDF no se versionan: `datos-rag/` está en el `.gitignore` de la raíz. Algunos tienen
licencia NC, y el repositorio podría hacerse público. El repo guarda solo este inventario,
con la URL y el hash de cada archivo.

1. La extracción (`npm run corpus:extraer`, T82) toma cada PDF de su ruta local en
   `datos-rag/` y verifica su SHA-256 contra esta tabla. Si no coincide, no lo extrae: un
   hash distinto es otra versión del documento, y se revisa antes de actualizar el
   inventario. Si el PDF no está, se baja de la URL del PDF de la tabla de origen.
2. La ingesta (`npm run rag:ingesta`, T48) no lee los PDF: lee el corpus procesado y
   verifica el SHA-256 de cada archivo contra su manifiesto. A la VM de staging se copia
   solo ese corpus procesado.

Las fuentes 06 y 07 no se pueden bajar de IRIS de forma automática (nota b). Se bajan de la
URL de NCBI Bookshelf de la tabla.

## Fuentes evaluadas y excluidas

### GPC de Obesidad, versión extensa

- **Documento evaluado:** Ministerio de Salud de la Nación, *Guía de Práctica Clínica
  Nacional sobre Abordaje Integral de la Obesidad en personas adultas*, 2023, versión
  extensa.
  - [PDF](https://www.argentina.gob.ar/sites/default/files/bancos/2023-11/guia_practica_clinica_nacional_sobre_abordaje_integral_obesidad_personas_adultas_14112023.pdf),
    publicado en la página de GPC del MSAL;
  - 174 páginas, 13061974 bytes;
  - SHA-256 `2994f53dd7772a9fff27cd40bedf2e117e2e36b6dcdf7d695795142b5dbaa877`;
  - bajado el 07/12/2026 a `datos-rag/fuentes-t46/obe-extensa-2023.pdf`;
  - condiciones de uso, p. 14: "acceso y uso libre, citándolos adecuadamente".
- **Resultado: no entra en el corpus v2.**
  - **Recomendaciones:** las de alimentación, R8 a R10 (pp. 21 y 22), son las mismas que trae
    la versión breve (ID 12), con el mismo texto.
  - **Capítulo "Planes de alimentación":** está en las pp. 113 a 141 y es el Anexo 4, un
    resumen narrativo de la evidencia (tamaños de efecto y certeza GRADE). Es la clase de
    anexo que DA-55 excluye, y no contiene pautas por comida.
  - **Herramientas prácticas:** la extensa no nombra el plato ni los grupos de la GAPA. Los
    grupos y el plato por comida, que son las fuentes de PA-OBE-02, PA-OBE-05 y PA-OBE-06,
    están solo en la breve (pp. 29 a 33).
  - **Calidad del texto:** las pp. 58 a 99 no tienen texto extraíble, y el resto lo tiene en
    parte con la fuente desplazada. Incorporarla exigiría OCR revisado a mano sin sumar
    pautas.
- **Se reconsidera** si T49 encuentra una pauta OBE que la breve no permite recuperar.

### Guías respiratorias

Se buscaron guías oficiales argentinas de enfermedades respiratorias. La página de GPC del
MSAL tiene dos, y se bajaron el 07/12/2026 a `datos-rag/fuentes-t46/`:

| Documento | Archivo | SHA-256 | Resultado |
|---|---|---|---|
| [GPC para el Diagnóstico y Tratamiento de la EPOC](https://www.argentina.gob.ar/sites/default/files/bancos/2018-10/0000000707cnt-2017-08_guia-practica-clinica-epoc_guia-completa.pdf), MSAL (el archivo es de 2017), 156 páginas. También hay una [guía de lectura rápida](https://www.argentina.gob.ar/sites/default/files/bancos/2018-10/0000000987cnt-2017-08_guia-practica-clinica-epoc_guia-breve.pdf) | `epoc-gpc-completa-2017.pdf` (8709848 bytes) y `epoc-gpc-breve-2017.pdf` | `3bc5c9251702e159664ce158be342c8d2b38b8824fae4dc53433c52e042448e5` y `93ad2311ab759fcf8e58259cafddf93148279b778bda89538f5b25b30f3815c1` | No entra |
| [GPC Nacional del Tratamiento del Asma Leve en personas adultas](https://www.argentina.gob.ar/sites/default/files/bancos/2023-05/gpc-asma.pdf), MSAL 2022, 64 páginas. Declara "acceso y uso libre, citándolos adecuadamente" (p. 10) | `asma-leve-2022.pdf` (1771769 bytes) | `7c2fa8a12192105d9d315c0f7d2f6b3024b92d950d5bd68e68de539f499d689d` | No entra |

- **Motivo:** ninguna tiene pautas de alimentación, así que no cumplen el criterio 4.
  - La de EPOC nombra la alimentación solo como uno de los temas de la educación para el
    automanejo (p. 48) y como signo de gravedad ("disnea que impide […] la alimentación",
    p. 134).
  - La de asma la menciona solo como factor de riesgo de las enfermedades crónicas (p. 9).
- **Consecuencia:** un paciente con EPOC o asma recibe las pautas generales (GAPA y su
  Manual).
- **Se reconsidera** si el Ministerio publica material de alimentación para estas
  patologías, o si la nutricionista indica una fuente en T65.

### Patologías frecuentes sin guía oficial argentina

El 07/12/2026 se buscaron guías oficiales para tres patologías de alta prevalencia:

| Patología | Qué se encontró | Resultado |
|---|---|---|
| Dislipemia | Sin guía del MSAL dedicada. La GPC de prevención cardiovascular (10) la trata con fármacos, y el consenso de la SAC (11) está excluido. Hay una guía nacional oficial de Uruguay, con un capítulo de alimentación | **Entra** la de Uruguay (31), con alcance `cardiovascular`, por la excepción del criterio 5. Ver nota (d) |
| Hígado graso (MASLD, antes HGNA) | Sin guía del MSAL ni de la OPS o la OMS. Hay una [guía de MASLD de la Sociedad Argentina de Hepatología](https://sahe.org.ar/wp-content/uploads/2026/03/Guia-MASLD-SAHE-edicion-final-con-Vancouver.pdf) (SAHE, archivo de 03/2026), una de la AAEEH de 2019 y otras de sociedades extranjeras (AEEH 2026, WGO) | No entra ningún documento: son de sociedades científicas (criterio 1). Igual se cubre: su pauta de alimentación (dieta saludable, descenso de peso, sin alcohol) está en la GAPA y en OBE, y la tabla mapea la patología a `general` |
| Diabetes tipo 1 | Sin GPC nacional vigente para adultos. Las únicas guías oficiales con capítulo de alimentación son viejas o de otra jurisdicción: la *Guía de diagnóstico y tratamiento en diabetes* (Res. MSAL 58/2003; su capítulo de tipo 1 es de infancia y adolescencia), la *Guía Clínica Diabetes Mellitus Tipo 1* del MINSAL de Chile (2013, con derechos reservados y reproducción permitida solo para difusión y capacitación). El material reciente del MSAL es educativo o pediátrico: el *Manual de educación diabetológica* (21) y cuadernillos para familias | No entra ninguna: ninguna es una guía vigente para adultos que cumpla los criterios 1, 3 y 5. La tipo 1 se mapea solo a `general` (ver [`diabetes` es solo tipo 2](#documentos-del-corpus-v2)) |

- **Diabetes tipo 1 es la que más falta hace.** Su alimentación depende de la insulina (el
  conteo de hidratos), y NutrIA no planifica cantidades (RF-35). Hasta que haya una
  fuente, la pauta la pone el profesional.
- **Se reconsideran** si el MSAL publica una guía, o si la nutricionista indica una fuente
  oficial en T65.

### Fuentes de `02_fuentes_por_revisar`

| ID | Documento | ¿Hace falta para T55 o T57? | Decisión |
|---|---|---|---|
| 01 | GAPA | Sí: fuente de PA-GEN, de DA-52 y de reglas de T55 | Entra |
| 02 | MAN | Sí: fuente de PA-GEN, DA-51, DA-52 y DA-54 | Entra |
| 09 | HTA breve 2026 | Sí: PA-HTA y reglas de hipertensión | Entra |
| 13 | CEL 2016 | Sí: PA-CEL y lista de alimentos con TACC (p. 43) | Entra |
| 14 | ALG 2023 | Sí: PA-CEL (contaminación cruzada) | Entra |
| 10 | GPC nacional de prevención cardiovascular 2021 | No | Entra con alcance `cardiovascular`. Es sobre todo farmacológica (estatinas, aspirina, fibratos); de alimentación trae el plan reducido en sal (p. 19) |
| 15 | Guía nacional de ERC en el primer nivel, 2022 | No | Entra con alcance `renal`: alimentación reducida en sodio y aporte de proteínas (pp. 17 y 31 a 33). Ver nota (c) |
| 03 | Guía alimentaria de Uruguay 2022 | No | Excluida: otra jurisdicción, y la GAPA cubre lo mismo |
| 11 | Consenso de prevención cardiovascular, SAC 2023 | No | Excluida: es de una sociedad científica y no acredita condiciones de uso |
| 18 | Pautas nutricionales en el embarazo y la lactancia, Uruguay 2024 | No | Entra en el corpus v3 (DA-65), como dos documentos: 18 (`embarazo`) y 18L (`lactancia`). Ver [Poblaciones](#poblaciones-corpus-v3-embarazo-lactancia-y-personas-mayores) |
| 19 | Manual de alimentación para personas mayores (MSAL, sin fecha editorial) | No | Entra en el corpus v3 (DA-65), con alcance `personas_mayores`. Ver [Poblaciones](#poblaciones-corpus-v3-embarazo-lactancia-y-personas-mayores) |
| 21 | Manual de educación diabetológica (MSAL 2025) | No | Excluida: es oficial y vigente, pero es un manual para armar programas de educación (contenidos, carga horaria, evaluación), sin pautas de alimentación (criterio 4). Se revisó también para la diabetes tipo 1: solo la nombra |
| 27–30 | Recetarios (MSAL, Santa Fe, INTA) | No | Excluidos del RAG: alimentan el catálogo y la generación de recetas (T69) |

### Resto del inventario de corpus-v1

| ID | Documento | Motivo |
|---|---|---|
| 04 | Guía alimentaria de Brasil | No se pudo obtener (HTTP 503) y es de otra jurisdicción |
| 16 | KDIGO 2024 (ERC) | Licencia ND: no permite fragmentarla. La guía nacional (15) cubre la ERC |
| 17 | Nutrición y embarazo, MSAL 2012 | Entra en el corpus v3 (DA-65), con alcance `embarazo`. Vigencia no confirmada: pregunta para T65. Ver [Poblaciones](#poblaciones-corpus-v3-embarazo-lactancia-y-personas-mayores) |
| 20 | ESPEN, geriatría 2022 | Todos los derechos reservados |
| 22 | Guía de DM2 de la SAD, 2025 | Sociedad científica, licencia ND. La GPC ministerial de 2019 sigue vigente |
| 23 | Consenso ADA/EASD 2026 | Sale del corpus: es un consenso de sociedades científicas de otra jurisdicción, no una guía oficial. Pregunta para T65 |
| 24 | ESsCD 2025 (celiaquía) | Licencia ND y otra jurisdicción |
| 25 | Metaanálisis sobre DASH, *Nutrients* 2024 | Sale del corpus: es un artículo, no una guía. Pregunta para T65 |
| 26 | Umbrella review sobre la dieta mediterránea, *Nutrition & Dietetics* 2024 | Sale del corpus: es un artículo, no una guía. Pregunta para T65 |

### Candidatas para una segunda etapa

No se evaluaron. Se anotan para cuando T49 o T65 muestren que hace falta más cobertura:

- **GPC nacional de HTA, versión extensa** (MSAL; el archivo es de 2024): figura en la
  página de GPC del MSAL. La breve de 2026 es la que citan las pautas.
- **Documento de consenso de enfermedad celíaca** (MSAL, 2017): figura como material de
  apoyo en la página de GPC.
- **Resúmenes de la OMS sobre la ingesta de sodio (2013) y de azúcares (2015):** están en
  `datos-rag/fuentes-markdown/pdfs/`.
- **Consenso argentino de HTA 2025 y consenso intersocietario de obesidad 2023:** son de
  sociedades científicas, así que primero habría que verificar sus condiciones de uso.

No se incorporan los posicionamientos de ISSN (proteína y ejercicio) ni de ACSM, AND y DC
(nutrición y rendimiento), que `pautas-de-adecuacion.md` anotaba para "aumentar masa
muscular". Son de sociedades científicas extranjeras. Ese objetivo tiene categoría desde
DA-64, y desde el corpus v4 lo cubren las dos fuentes de deporte de CABA.

**Objetivos sin guía oficial** (masa muscular o deportista, subir y mantener el peso):
Cristian decidió el 07/12/2026 mantener solo fuentes oficiales. En nutrición deportiva el
criterio depende mucho del perfil de cada nutricionista. Los objetivos y las poblaciones
nuevas entraron en T79 (DA-64 y DA-65). El 10/12/2026 amplió el criterio de fuentes, y T86 sumó
las de deporte y la de bajo peso en personas mayores (DA-71).

## Poblaciones (corpus v3): embarazo, lactancia y personas mayores

Entraron en T79 (DA-65), cuando el paciente pasó a tener el dato que dispara la consulta
(DA-64): la franja de edad, calculada desde la fecha de nacimiento, y el estado fisiológico
(embarazo o lactancia) con su período. La consulta recibe solo la población vigente en la
fecha de la generación, sin fechas (RNF-07).

| ID | Clave | Documento | Organismo y año | Alcance | Páginas (PDF) | Condiciones de uso |
|---|---|---|---|---|---|---|
| 17 | EMB | Nutrición y embarazo. Recomendaciones en nutrición para los equipos de salud | MSAL, Dir. Nac. de Maternidad e Infancia, 2012 | `embarazo` | 2, 4 a 9, 11 a 15, 18 | Sin declaración propia; publicado en el portal de salud de Mendoza |
| 18 | EMBUY | Pautas de atención nutricional de la mujer durante el embarazo y la lactancia | MSP Uruguay, 2024 | `embarazo` | 33-34, 39, 65 a 75 | Información de carácter público (portal del MSP) |
| 18L | LAC | El mismo documento, sección de lactancia | MSP Uruguay, 2024 | `lactancia` | 108 a 113, 120 a 122 | Ídem |
| 19 | PM | Manual de alimentación para personas mayores | MSAL, archivo de 2023 | `personas_mayores` | 12 a 27 (parte 2; cada página del PDF son dos impresas) | CC BY 4.0 (términos de argentina.gob.ar) |

- **Páginas:** solo pautas alimentarias. Quedan afuera la antropometría, los requerimientos por
  nutriente y las dosis de suplementos (17 p. 10; 18 pp. 114 a 119), para que una indicación
  farmacológica no llegue a toda la población (como DM2 p. 254, DA-59).
- **Sin fuente oficial en el corpus:** niñez y adolescencia más allá de la GAPA (que es para
  mayores de 2 años), menores de 2 años, subir y mantener el peso, masa muscular y deporte.
  Consultan solo los documentos generales. Se evaluaron y no entraron:
  - "Recomendaciones de alimentación y nutrición para personas mayores" (5 páginas,
    `fuentes-markdown/pdfs/gpc-16`), que no identifica el ministerio que la emite;
  - "Nutrición y deporte: mini guía para deportistas" (GCBA, 2025), sin un archivo publicado
    verificable (la URL responde 404).
- **Reglas.** Embarazo y lactancia tienen restricciones de inocuidad (por ejemplo, alimentos
  con riesgo de listeriosis o toxoplasmosis). Si se quieren controlar, van al motor
  determinístico como reglas con ficha (`reglas-clinicas.md`), no al RAG.
- **Para T65:** la vigencia de la guía argentina de embarazo (2012) y el corte de 60 años.

## Objetivos y restricciones (corpus v4): deporte, bajo peso y lactosa

Entraron en T86 (DA-71). El motivo de cada una, sus condiciones de uso y las descartadas están en la
[decisión](decisiones/composicion-del-corpus-v4.md).

| ID | Clave | Documento | Organismo y año | Alcance | Páginas (PDF) | Condiciones de uso |
|---|---|---|---|---|---|---|
| 32 | DEP | [Nutrición y deporte: Mini guía para deportistas](https://static.buenosaires.gob.ar/sites/default/files/2025-12/Folleto_Nutrici%C3%B3n%20y%20deportes%20%281%29.pdf) | GCBA, 2025 | `deporte` | 2 y 3 | CC BY 2.5 AR (pie del sitio) |
| 33 | FUT | [Ficha Técnica para Futbolistas](https://static.buenosaires.gob.ar/sites/default/files/2026-07/Ficha%20T%C3%A9cnica%20Futbol.pdf) | GCBA, programa Alimentá tu Juego, 2026 | `deporte` | 1 | Ídem |
| 35 | BPM | [Nutrición en las personas adultas mayores](https://www.gub.uy/ministerio-salud-publica/sites/ministerio-salud-publica/files/documentos/publicaciones/MSP_NUTRICION_PERSONAS_ADULTAS_MAYORES%20%281%29.pdf) | MSP Uruguay, 2023 | `bajo_peso_mayores` | 42 y 43 | Información de carácter público (portal del MSP) |
| 36 | LACT | [Alimentación, dieta y nutrición para la intolerancia a la lactosa](https://www.niddk.nih.gov/health-information/informacion-de-la-salud/enfermedades-digestivas/intolerancia-lactosa/alimentos-dietas-nutricion) | NIDDK (EE. UU.), 2018 | `lactosa` | Web en PDF | Libre de derechos, citando al NIDDK |

- **Los enlaces de CABA** van con el dominio `static.buenosaires.gob.ar`. Los que publica el sitio dan
  404. Por eso DA-65 había dejado afuera la mini guía.
- **Sin cantidades:** gramos, calorías, volúmenes y suplementos se sacan del texto, y el procesado
  falla si queda alguno (`no_contiene`).
- **Evaluadas y no incorporadas:** la guía de adolescencia del MINSAL de Chile (34) y la página del NHS
  para subir de peso (37). Los ID no se reutilizan. Sus PDF quedan en `datos-rag/fuentes-t86/`.
- **Siguen sin guía:** adolescencia y niñez más allá de las GAPA, menores de 2 años, subir de peso en
  adultos, mantener el peso y digestión en general.

### Archivo e integridad

| ID | Ruta local (en `datos-rag/fuentes-t86/`) | Bytes | SHA-256 | Fecha de consulta |
|---|---|---|---|---|
| 32 | `deporte-mini-guia-caba-2025.pdf` | 886252 | `242b698677416200b3aeb2c593620ae759a5afb6065f4042e6a8215ecf3b5e32` | 23/12/2026 |
| 33 | `ficha-tecnica-futbol-caba-2026.pdf` | 250390 | `4e00ab01ea7f08ed3b2ef054a3c790d8a5f0df0dc83f0c00de03d496c0302b99` | 23/12/2026 |
| 35 | `personas-mayores-msp-uruguay-2023.pdf` | 1278220 | `b08da02733fadbb158b32c34705f52e31722013b5ad02fc35e6dd3ebd089c1f5` | 23/12/2026 |
| 36 | `lactosa-niddk-2018.pdf` | 470823 | `3e0f3e9823162552377a2ceee51f064d69fd35466b5eac0e5b3e3c3bbef33ebe` | 23/12/2026 |

## Validación con la nutricionista

**Pendiente para T65.** La composición todavía no se presentó. En la entrevista se le
presenta:

1. **La lista del corpus v2 por alcance:**
   - general: GAPA, MAN, FAO/OMS, OMS hidratos y OMS grasas;
   - diabetes: DM2;
   - hipertensión: HTA breve;
   - celiaquía: CEL y ALG;
   - bajar de peso: OBE breve;
   - cardiovascular: CV y DLP (Uruguay);
   - renal: ERC;
   - sin fuente propia: diabetes tipo 1 y hígado graso, que usan solo las generales.
2. **Las preguntas:**
   - ¿Falta alguna guía que use en la práctica para estas patologías o para bajar de peso?
   - ¿Alguna de las elegidas está desactualizada o no la usaría?
   - ¿Suma el consenso ADA/EASD (23) o las revisiones sobre DASH (25) y dieta mediterránea
     (26), aunque no sean guías oficiales argentinas?
   - ¿Hace falta la versión extensa de la GPC de HTA, o alcanza con la breve?
   - ¿Hace falta el Manual de educación diabetológica (21)?
   - ¿Qué fuente usa para la diabetes tipo 1?
   - ¿Le sirve la guía uruguaya de dislipemias (31), o usa otra?
   - ¿Qué fuente usa para el hígado graso? ¿Alcanzan las pautas generales y las de OBE?
   - ¿Qué patologías y objetivos ve más en el consultorio? Ordena las prioridades de las
     próximas versiones del corpus.
   - ¿Qué fuente usa para la alimentación en EPOC y asma?
   - ¿Qué guías usa para embarazo, lactancia y personas mayores? ¿Desde qué edad aplica
     pautas de persona mayor?
   - Del corpus v4 (T86):
     - ¿Las pautas para deportistas (qué comer antes y después de entrenar) sirven para un adolescente?
     - ¿Cuánta lactosa suele tolerar un paciente intolerante? ¿Cuándo sugiere yogur, quesos duros o
       lactasa?
     - ¿Qué guía usa para adolescentes y para un adulto que quiere subir de peso? Se evaluaron la de
       Chile y la página del NHS, y no entraron.
     - ¿Qué pautas da a una persona mayor con bajo peso?
     - ¿Qué fuente usa para la digestión en general y para la niñez?
   - ¿Las páginas excluidas dejan afuera algo que use? Por ejemplo, el diagnóstico
     epidemiológico de la GAPA.

Registro de la sesión, a completar en T65:

| Fecha | Confirmó | Agregó | Descartó | Observaciones |
|---|---|---|---|---|
| — | — | — | — | — |

Si la nutricionista agrega o descarta un documento, se arma una versión nueva del corpus
(`corpus-v5`), con su fila en este inventario y su decisión.
