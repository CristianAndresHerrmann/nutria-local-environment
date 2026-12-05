# Catálogo base de alimentos

Origen, criterios y pendientes del catálogo común de alimentos que carga el seed (T28;
RF-24, RF-25; DA-21 y DA-32). La lista completa vive en
`nutria-backend/scripts/seed-data/catalogs.js` y no se repite acá.

## Volumen y origen

| | |
|---|---|
| Grupos raíz | 12 |
| Subgrupos | 32 |
| Alimentos comunes | 232 (el objetivo de DA-21 es de 150 a 250) |
| Con categoría `complementary` | 40 |
| Origen del listado y de los grupos | **V** (pendiente de validación) |
| Origen de las categorías | **S** en lo que respaldan la GAPA y su Manual, **V** en el resto ([tabla](#categorías-frente-a-la-gapa), DA-52) |

Es una propuesta del desarrollador a partir de los grupos de las *Guías Alimentarias para
la Población Argentina* (GAPA, Ministerio de Salud de la Nación, adoptadas por la
Resolución 693/2019), la misma fuente de DA-29. No la revisó una nutricionista. Las 31
asignaciones del seed anterior se conservan y pasan al mismo régimen. T56 contrastó la
categoría de cada alimento con los grupos de la GAPA, con página. Lo que la fuente no
respalda sigue V y se lleva a la entrevista de validación, porque las advertencias de
composición de T27 dependen de las categorías.

El relevamiento original lo armó el desarrollador con apoyo de un asistente de IA. Quien
lo cargó es responsable de su contenido: la IA no es un origen.

## Criterios

- **Materia prima, no preparaciones (DA-21).** Un alimento se consume solo o como
  ingrediente. Milanesas, tartas o ñoquis son recetas (T30). Se incluyen productos
  envasados de uso habitual como ingrediente (tapas de tarta, pan lactal, galletitas).
- **Dos niveles de grupos.** Los alimentos van siempre en un grupo hoja; un grupo raíz sin
  subgrupos (Infusiones, Bebidas) es hoja.
- **Taxonomía neutra (DA-21).** Los subgrupos se arman por origen o uso culinario, no por
  restricción clínica. Las variantes sin TACC están en su subgrupo natural (pan sin TACC
  en Panificados y harinas). Qué alimentos restringe cada patología lo define el motor de
  reglas, con su ficha en `reglas-clinicas.md`.
- **Categorías (RF-25)**, con las convenciones del seed: lácteos como proteína, papa como
  hidrato, frutas como fibra (ninguna como hidrato: la fruta no reemplaza al hidrato del
  plato), legumbres secas y en conserva como proteína, hidrato y fibra, palta como grasa
  saludable. Alimentos sin aporte a la composición: `complementary` (DA-32), incluidos los
  que la GAPA pone en el grupo de consumo opcional, como las galletitas dulces y los
  bizcochos de grasa (DA-52). Las galletitas de agua, integrales, de salvado y sin TACC
  conservan `carbohydrate`, como reemplazo del pan (GAPA p. 105). El ajo y el
  queso rallado conservan `vegetable` y `protein` aunque se usen como condimento. Si no,
  los ítems de grupo Lácteos, Quesos y "Bulbos, raíces y tallos" se quedan sin categoría,
  porque un grupo aporta solo las que comparten todos sus alimentos (DA-30, DA-42).
- **Productos envasados sin "exceso en sodio".** Panes, quesos, conservas y demás envasados
  del catálogo se consideran versiones sin el sello "exceso en sodio". Es una premisa del
  proyecto (DA-43), coherente con la GPC HTA, p. 14: "preferir los que no estén rotulados
  como 'exceso en sodio'". Por eso no tienen regla en hipertensión. Las reglas cubren lo que
  es alto en sodio por naturaleza, con o sin sello, o lo que una fuente pide limitar: sal
  fina, caldo en cubo, aderezos (salsa de soja, mayonesa, mostaza, kétchup), fiambres y
  embutidos, y aceitunas (DA-51). La recomendación de Hipertensión le indica al paciente
  que elija esas versiones.
- **Compatibilidad con el seed.** El seed hace upsert por nombre y no borra. Los 15 nombres
  de grupo y los 31 de alimento anteriores no se renombran, porque los grupos no tienen
  baja lógica y las condiciones y recetas del seed los referencian por nombre. Algunos
  alimentos cambian de subgrupo (Leche a Leches y yogures, Fideos secos a Pastas).
- **Kéfir** no está en el catálogo común: es el alimento privado de ejemplo del seed, y el
  servicio rechaza un nombre común repetido.

## Categorías frente a la GAPA

Contraste de T56 (DA-52). Cada fila agrupa alimentos con las mismas categorías y la misma
fuente. Lo que la fuente respalda es **S**. Lo que no nombra, o lo que contradice otra
fuente, es **V** y tiene su pregunta en [Pendientes](#pendientes-para-la-entrevista-de-validación).

| Clave | Obra | Páginas |
|---|---|---|
| GAPA | Ministerio de Salud de la Nación. *Guías alimentarias para la población argentina* (documento técnico). 2016. La página del PDF es la impresa. | 26, 27, 105, 106, 109, 128, 163, 166, 167, 229, 230 |
| MAN | Ministerio de Salud de la Nación. *Manual para la aplicación de las Guías Alimentarias para la Población Argentina*. 2018. Página impresa (la del PDF va entre paréntesis). | 14 (13), 15 (14), 17 (16), 18 (17), 22 (21), 24 (23), 46 (43), 47 (44), 48 (45), 58 (54), 60 (56), 86 (80), 94 (88) |

Los grupos de la gráfica (GAPA pp. 229-230) son seis: 1 "Verduras y frutas"; 2 "Legumbres,
cereales, papa, pan y pastas"; 3 "Leche, yogur y queso"; 4 "Carnes y huevo"; 5 "Aceite,
frutas secas y semillas"; 6 "Alimentos de consumo opcional". El agua segura va en el centro
y no es un grupo. Las fichas de los grupos 1 y 3 del Manual (PDF 13-14) son imagen y no
están en el texto extraído: esos grupos se citan desde la GAPA.

Los números de página del Manual se tomaron de las páginas vecinas, porque el texto
extraído no siempre los trae o los trae con un dígito de más ("286" en la PDF 80, "394" en
la PDF 88). El desfasaje entre el PDF y la página impresa cambia a lo largo del Manual.

| Alimentos del catálogo | Categorías | Grupo y cita | Origen |
|---|---|---|---|
| Panes, harinas, almidón, fécula, premezcla, pan rallado y pastas (Panificados y harinas, Pastas) | `carbohydrate`; `fiber` en las versiones integrales y el pan de salvado | Grupo 2. MAN p. 14 (PDF 13): "Fuente principal de hidratos de carbono complejos, fibra (en el caso de las legumbres y los cereales en sus variedades integrales)". GAPA p. 105: "cereales preferentemente integrales y derivados, pastas". | S |
| Tapas de tarta y Tapas de empanada | `carbohydrate` | La GAPA no las ubica. MAN p. 58 (PDF 54) nombra la "masa de tarta y empanadas" solo entre las fuentes de sal invisible. | V |
| Arroz, avena, polenta, quinoa, trigo burgol, cebada perlada, amaranto (Arroz y granos) | `carbohydrate`; `fiber` en los integrales | Grupo 2. GAPA p. 27, mensaje 8: "entre los cereales arroz integral, avena, maíz, trigo burgol, cebada y centeno". MAN p. 14 (PDF 13): "(arroz, avena, quinoa, cebada, etc.)". El amaranto no se nombra. | S |
| Salvado de avena y Salvado de trigo | `fiber` | MAN p. 17 (PDF 16) pone el "salvado de trigo" junto a los cereales mínimamente procesados, que son del grupo 2. El catálogo no le da `carbohydrate`, porque es un agregado y no una porción de cereal (CM-04). | V |
| Galletitas de agua, integrales, de salvado y sin TACC, y Tostadas de arroz | `carbohydrate`; `fiber` en las integrales y de salvado | GAPA p. 105: el grupo 2 no incluye galletitas, "dejando solo el 'pan'", pero se indica "la cantidad de galletas que pueden utilizarse para su reemplazarlo". En cambio, MAN p. 60 (PDF 56) da como ejemplos de consumo opcional las "galletitas dulces, saladas". | S como reemplazo del pan; V si las saladas son de consumo opcional |
| Galletitas dulces simples y Bizcochos de grasa | `complementary` (antes `carbohydrate`) | Grupo 6. GAPA pp. 106 y 167: "galletitas dulces", "panificados dulces o salados". MAN p. 18 (PDF 17), ultraprocesados: "bizcochos de grasa". | S |
| Copos de maíz sin azúcar y sin TACC | `carbohydrate` | Grupo 2. MAN p. 22 (PDF 21): "Pan o cereales de desayuno (sin azúcar)"; MAN p. 24 (PDF 23): "cereales (avena, copos de maíz sin azúcar)". | S |
| Granola | `carbohydrate`, `fiber` | GAPA p. 167 pone en consumo opcional los "cereales de desayuno con azúcar agregada". El catálogo no dice si la granola la tiene. | V |
| Leches, yogures y quesos | `protein` | Grupo 3, propio (GAPA p. 229). MAN p. 86 (PDF 80): "proteínas de origen animal presentes en la leche, yogur, queso, carnes y huevo". Que el lácteo cubra `protein` en R-04 es la convención de DA-29. | S |
| Yogur bebible | `protein` | GAPA p. 166 (Tabla 74) pone las "bebidas de leche… endulzadas" entre los ultraprocesados, y MAN p. 18 (PDF 17) la "leche chocolatada (azucarada)". El catálogo no dice si tiene azúcar. | V |
| Manteca y Crema de leche | `complementary` | GAPA p. 105: se nombra el grupo "leche, yogur y queso" para no "incorporar de forma errónea dentro de este grupo a productos como crema de leche y manteca". GAPA p. 167: "Alimentos grasos (mayonesa, crema, manteca, grasas sólidas)". | S |
| Carnes, aves, pescados, mariscos y huevos | `protein` | Grupo 4. MAN p. 15 (PDF 14): "aportan proteínas de alto valor biológico […] Incluye a todas las carnes comestibles rojas o blancas". GAPA p. 230 ilustra la lata de atún en este grupo. | S |
| `healthy_fat` de Caballa, Salmón, Sardinas en lata y Atún en aceite | `protein`, `healthy_fat` | MAN p. 94 (PDF 88), omega 3: "pescados (caballa, sardina, atún, merluza, salmón)". La Merluza y el Atún al natural no tienen `healthy_fat`. | S; V para merluza y atún al natural |
| Fiambres y embutidos | `protein` | GAPA p. 166: las carnes procesadas, "salchichas", "curados", están "en el grupo de 'carnes y huevo' de la gráfica". GAPA p. 163 cuenta los fiambres entre las calorías dispensables. | S |
| Legumbres secas y en conserva | `protein`, `carbohydrate`, `fiber` | Grupo 2 (GAPA p. 229; MAN p. 14). GAPA p. 27, mensaje 8: "arvejas, lentejas, soja, porotos y garbanzos" y "Combinar legumbres y cereales es una alternativa para reemplazar la carne". MAN p. 86 (PDF 80): aportan "fibra en sus versiones integrales y proteínas". | S |
| Tofu, Soja texturizada, Bebida de soja, Harina de garbanzo | `protein`; `fiber` en soja texturizada y harina de garbanzo | La GAPA no ubica los derivados de legumbres. La harina de garbanzo no tiene `carbohydrate`, a diferencia de las legumbres, y la bebida de soja no es del grupo 3. | V |
| Verduras de hoja, de fruto, bulbos, raíces y tallos, coles, flores y hongos | `vegetable` | Grupo 1. GAPA p. 230 ilustra lechuga, espinaca, tomate, rabanito, zanahoria, zapallito, zucchini, calabaza, zapallo, pepino, berenjena, pimiento y cebolla. GAPA p. 105: "hortalizas A y B". GAPA p. 166 pone los "hongos" con frutas y verduras. MAN p. 48 (PDF 45) trata el tomate en conserva como verdura. | S |
| `fiber` de la Zanahoria | `vegetable`, `fiber` | GAPA p. 128 nombra las "frutas y verduras" como fuente de fibra, pero la zanahoria es la única verdura del catálogo con `fiber`. | V |
| Arvejas frescas | `vegetable` | MAN p. 46 (PDF 43) las nombra entre las verduras de invierno. GAPA p. 27 nombra las "arvejas" entre las legumbres, sin distinguir secas y frescas. | V |
| Papa, Batata, Mandioca y Choclo (Tubérculos y choclo) | `carbohydrate` | GAPA p. 229, grupo 1: "No se incluyen papa, batata, choclo y mandioca en este grupo"; grupo 2: se incluyen "porque la composición nutricional de estas verduras es más similar a los cereales que a las hortalizas". Igual MAN p. 14 (PDF 13) y GAPA p. 27, mensaje 8. | S |
| Frutas frescas y desecadas | `fiber`, nunca `carbohydrate` | Grupo 1: la fruta va con las verduras, no con los feculentos (GAPA p. 229; p. 230 ilustra el limón). Fibra: GAPA p. 128. Desecadas: MAN p. 47 (PDF 44), "otras formas de consumo de frutas y verduras", que "Aportan […] fibra". | S |
| Palta y Aceitunas | `healthy_fat` | GAPA p. 109 y MAN p. 94 (PDF 88), ácido oleico: "palta y aceitunas". La GAPA no las ubica en un grupo de la gráfica, y MAN p. 48 (PDF 45) pone las aceitunas entre las conservas de verdura. | S la categoría; V el grupo Frutas oleosas |
| Frutos secos, maní y semillas | `healthy_fat`; `fiber` en chía y lino | Grupo 5. MAN p. 15 (PDF 14): "El aceite y las semillas tienen grasas de buena calidad". GAPA p. 27, mensaje 9: "maní, nueces, almendras, avellanas, castañas" y "chía, girasol, sésamo, lino". MAN p. 17 (PDF 16): semillas de "calabaza". Ninguna fuente nombra la pasta de maní ni la fibra de chía y lino. | S; V la pasta de maní y `fiber` de chía y lino |
| Aceites | `healthy_fat` | Grupo 5. GAPA p. 27, mensaje 9: "alternar aceites (como girasol, maíz, soja, girasol alto oleico, oliva y canola)": los cinco del catálogo. | S |
| Margarina | `complementary` | GAPA p. 26, mensaje 5: "Limitar el consumo de manteca, margarina, grasa animal y crema de leche". GAPA p. 166 (Tabla 74), ultraprocesados. | S |
| Azúcar, azúcar mascabo, miel, mermeladas, dulces, chocolate | `complementary` | Grupo 6. GAPA p. 167: "Azúcares libres (azúcar, dulces, mermeladas, etc.)", "chocolates", "golosinas". GAPA p. 163: azúcares "presentes de forma natural en la miel". GAPA p. 230 ilustra el "pote de dulce de leche". | S |
| Edulcorante y Cacao amargo en polvo | `complementary` | Sin grupo en la gráfica. GAPA p. 166 pone los "endulzantes" entre los ingredientes culinarios. | V |
| Sal, especias y hierbas | `complementary` | Sin grupo en la gráfica. GAPA p. 26, mensaje 4: "condimentos de todo tipo (pimienta, perejil, ají, pimentón, orégano, etc.)". GAPA p. 166: la sal es un ingrediente culinario. | S |
| Salsas y aderezos, Caldo en cubo | `complementary` | GAPA p. 167: "mayonesa". MAN p. 18 (PDF 17): "Aderezos: mayonesa, salsa golf, mostaza, kétchup, salsa de soja". GAPA p. 26, mensaje 4: "caldos". Vinagre, MAN p. 58 (PDF 54): en reemplazo de la sal. | S |
| Ingredientes de repostería | `complementary` | La GAPA no los ubica. | V |
| Infusiones | `infusion` | Sin grupo en la gráfica. GAPA p. 166 pone "te, café, infusiones de hierbas" entre los alimentos mínimamente procesados. La categoría es propia del proyecto. | V |
| Agua y Agua mineral | `complementary` | GAPA p. 230: el agua segura va "en el centro de la imagen", fuera de los grupos. | S |
| Soda | `complementary` | La GAPA no la nombra. | V |

**Diferencias de grupo, sin cambio de categoría:**

- Papa, batata, mandioca y choclo están en el grupo 2 de la GAPA, y en el catálogo son un
  subgrupo de Verduras. Se mantienen ahí por la taxonomía por origen (DA-21): una condición
  sobre Verduras los sigue alcanzando. Sus categorías coinciden con la GAPA, y las pautas ya
  los excluyen de la verdura (PA-GEN-03, `tubers` en `adequacy-guidelines.js`).
- La GAPA pone las galletitas fuera del grupo 2 (p. 105), y en el catálogo están en
  "Galletitas y cereales de desayuno", dentro de Cereales y derivados.
- La palta y las aceitunas no tienen grupo en la gráfica, y en el catálogo están en Frutas
  oleosas.

**Criterios de R-03 y R-04 sobre grupos y recetas (DA-30):** la GAPA no dice qué aporta un
ítem de grupo ni una receta. Los criterios no cambian y siguen V.

## Cobertura de los casos de prueba

El catálogo da alimentos identificables y alternativas para las tres patologías de los
casos de prueba. No define reglas: eso va en `clinical_rule`.

| Patología | Qué aporta el catálogo |
|---|---|
| Celiaquía | Variantes sin TACC separadas de sus equivalentes con trigo, avena, cebada o centeno (pan, premezcla, fideos, galletitas, avena, copos de maíz), y harinas de arroz, maíz, mandioca y garbanzo. Los copos de maíz comunes suelen llevar malta de cebada (DA-42). |
| Diabetes | Azúcares y dulces en un grupo propio, con edulcorante y mermelada reducida en azúcar como alternativas, y versiones integrales de pan, fideos, arroz y galletitas. |
| Hipertensión | Sal, caldo en cubo, salsa de soja, fiambres y embutidos como alimentos identificables. La sal con bajo contenido de sodio está en el catálogo, pero no es una alternativa recomendada: es cloruro de potasio, y su uso queda para la entrevista (DA-42). |

## Verificación

`nutria-backend/scripts/seed-data/catalogs.test.js` controla los datos sin base: nombres
únicos sin distinguir mayúsculas (alimentos y grupos), grupos existentes y hoja, padres
declarados antes que sus hijos, al menos una categoría válida y sin repetir, y que los
nombres que el seed referencia sigan existiendo. También las correcciones de DA-42:
ninguna fruta con `carbohydrate` y las legumbres secas con `carbohydrate`. Y las de DA-52:
lo que la GAPA pone en consumo opcional es `complementary`, y papa, batata, mandioca y
choclo tienen `carbohydrate` y no `vegetable`.
`clinical-cases.rules.test.js` corre el motor con estas categorías y controla que los
ítems de grupo (un lácteo, un queso, un panificado, un bulbo, una legumbre) completen la
opción, y que el ítem de grupo "Galletitas y cereales de desayuno" ya no complete el hidrato
(DA-52). `recipes.test.js` controla la composición de cada receta con estas categorías.

## Pendientes para la entrevista de validación

- [ ] Revisar el listado: alimentos que faltan, sobran o se nombran distinto en la consulta.
- [ ] Confirmar el nivel de detalle de las carnes (cortes individuales o "carne vacuna magra").
- [ ] Confirmar si se incluyen bebidas azucaradas y gaseosas, hoy excluidas.
- [ ] Validar las categorías asignadas, junto con los puntos abiertos de DA-29 (fruta y lácteo).
  Las que la GAPA respalda tienen origen S; las preguntas de las V (DA-52) son:
  - [ ] Galletitas de agua: la GAPA (p. 105) las admite como reemplazo del pan, y el Manual
    (p. 60) da las "galletitas saladas" como ejemplo de consumo opcional. ¿Siguen siendo el
    hidrato de un desayuno? Es la misma pregunta de PA-OBE-07.
  - [ ] Granola y Yogur bebible: ¿se consideran con azúcar agregada? En ese caso, la GAPA los
    pone en consumo opcional.
  - [ ] Tapas de tarta y de empanada: ¿cuentan como el hidrato del plato?
  - [ ] Salvados: ¿siguen solo como `fiber`, o la GAPA los cuenta con los cereales?
  - [ ] Derivados de legumbres: ¿la harina de garbanzo aporta `carbohydrate` como las
    legumbres? ¿La bebida de soja reemplaza al lácteo?
  - [ ] `fiber` en las verduras: la GAPA (p. 128) nombra frutas y verduras como fuente, y
    solo la zanahoria la tiene. ¿Qué marca `fiber` en el catálogo: cualquier fuente o una
    fuente destacada? Lo mismo para chía y lino.
  - [ ] `healthy_fat` en los pescados: el Manual (p. 94) nombra también la merluza y el atún
    entre las fuentes de omega 3. ¿La categoría marca solo los pescados grasos?
  - [ ] Arvejas frescas: ¿verdura (Manual p. 46) o legumbre (GAPA p. 27)?
  - [ ] Palta y aceitunas: ¿grasa saludable, fruta o, las aceitunas, conserva de verdura
    (Manual p. 48)?
  - [ ] Edulcorante, cacao amargo, ingredientes de repostería, infusiones y soda: sin grupo
    en la GAPA.
