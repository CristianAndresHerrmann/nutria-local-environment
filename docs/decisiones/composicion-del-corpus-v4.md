# Composición del corpus v4: deporte, bajo peso en personas mayores y lactosa

**Fecha:** 23/12/2026
**Tarea relacionada:** T86
**Decisión:** DA-71
**Estado:** adoptada en parte (Cristian, 23/12/2026). Entran deporte, bajo peso en personas mayores y
lactosa, con el umbral en 0,87. No entran la guía de Chile ni la página del NHS (ver
[Decisión](#decisión)). La consulta vigente es `consulta_v5` (ver
[Tercera corrida](#tercera-corrida-sin-consultas-para-lo-que-no-tiene-guía-consulta_v5-pedida-por-cristian-23122026)).

## Contexto

Con la plantilla v16 casi todos los planes citan bibliografía (DA-66), pero C4, C5, C7 y C12 citan
casi solo el Manual de las GAPA: el corpus v3 no tiene guía propia para la masa muscular, el
deporte, la adolescencia ni la intolerancia a la lactosa. Tampoco para subir de peso (C9).

DA-56 y DA-65 dejaban afuera las guías de otros países, salvo una excepción regional, y las de
sociedades científicas. Con ese criterio estos temas no tienen fuente.

## Criterio de fuentes (Cristian, 10/12/2026)

- Entran guías oficiales de otros países, de organismos internacionales y posicionamientos de
  sociedades científicas.
- Se prefieren las oficiales, y primero las argentinas y de la región.
- De cada una se registran autor, año, sustento y licencia.
- No entran fuentes con participación de marcas.

## Fuentes elegidas para medir

Las seis se midieron. **La 34 y la 37 no entraron** (ver [Decisión](#decisión)).

| ID | Clave | Documento | Alcance | Páginas (PDF) | Condiciones de uso |
|---|---|---|---|---|---|
| 32 | DEP | Nutrición y deporte: Mini guía para deportistas, GCBA, 12/2025 | `deporte` | 2 y 3 | CC BY 2.5 AR (pie de buenosaires.gob.ar) |
| 33 | FUT | Ficha Técnica para Futbolistas, GCBA, programa Alimentá tu Juego, 07/2026 | `deporte` | 1 | Ídem |
| 34 | ADO | Guías anticipatorias para la adolescencia, MINSAL Chile, actualización 2021 | `adolescencia` | 5, 14 y 24 (una por tramo de edad) | **Sin condiciones declaradas**, por excepción (ver abajo) |
| 35 | BPM | Nutrición en las personas adultas mayores, MSP Uruguay, 2023 | `bajo_peso_mayores` | 42 y 43 | Información de carácter público (portal del MSP) |
| 36 | LACT | Alimentación, dieta y nutrición para la intolerancia a la lactosa, NIDDK (EE. UU.), 2018 | `lactosa` | Página web, guardada en PDF | Libre de derechos, citando al NIDDK ([copyright](https://www.niddk.nih.gov/copyright)) |
| 37 | SUB | Healthy ways to gain weight, sitio del NHS (Reino Unido), 2023, en inglés | `gain_weight` | Página web, guardada en PDF | Open Government Licence v3.0, con reparos (ver abajo) |

**Sustento.** Ninguna es una guía de práctica clínica con evidencia graduada. Son material
educativo de organismos oficiales (32, 33, 34, 36 y 37) y recomendaciones para equipos de salud
(35, que cita la guía ESPEN de geriatría de 2019). Alcanza para una pauta alimentaria general, no
para indicar cantidades.

**Condiciones de uso confirmadas el 23/12/2026:**
- **Uruguay (35).** El documento no declara licencia. Vale el régimen del portal, el mismo con el que
  entraron 18 y 31. Hay dos archivos publicados: entra el de 12/2023, que agrega una tabla al final y
  dice lo mismo en las pp. 42 y 43.
- **Chile (34).** Ni el PDF ni lo que se pudo leer del sitio declaran condiciones, y el sitio rechaza
  la lectura automática (403). La regla de la tarea era no incorporarla. **Cristian aprobó la
  excepción el 23/12/2026**, como se hizo con la guía renal (15): es una publicación oficial de acceso
  público, se cita con obra, organismo, año y página, y entran tres páginas. Queda pendiente confirmar
  las condiciones antes de comercializar.
- **NHS (37).** La licencia permite adaptar el contenido, pero pide no atribuirle al NHS un texto
  recortado. Se registra como "Sector público del Reino Unido (adaptado)", con la leyenda de la
  licencia y la URL. Su revisión venció el 28/03/2026. Entra porque sus consejos tienen sentido
  nutricional y coinciden con los de Uruguay.

## Fuentes que no entran

| Fuente | Motivo |
|---|---|
| Guía del CSD (España, 2009) y del COI (2012) | Participación de Coca-Cola y Powerade |
| Guía alimentaria para las y los adolescentes (Bolivia, 2013) | Autoriza la reproducción con cita, pero es más vieja y sus ejemplos son de la alimentación boliviana. Se eligió la de Chile. **Es el reemplazo** si las condiciones de la de Chile no se confirman |
| Fichas de CABA de deportes de combate y de corredores | Otros deportes, con cantidades por kilo |

**Siguen sin guía propia:** digestión en general, menores de 2 años, niñez más allá de las GAPA y
mantener el peso.

## Qué se extrae

Solo pautas alimentarias. Quedan afuera gramos, g/kg, calorías, volúmenes de líquido, suplementos,
bebidas isotónicas, carga de hidratos, descenso de peso para competir, composición corporal y el menú
de ejemplo de la ficha de fútbol.

Las fuentes anteriores se recortaban por página. En estas, la pauta y la cantidad están en la misma
página: la p. 42 de Uruguay trae kcal/kg y g/kg al lado de las recomendaciones. Por eso:
- las cantidades salen con `bloques_excluidos` del manifiesto (DA-58);
- un campo nuevo, `no_contiene`, lista lo que el texto procesado no puede tener. Si algo aparece,
  `corpus:procesar` falla y no escribe nada;
- cinco páginas van con archivo de corrección: la ficha de fútbol (tres columnas), la p. 2 de la mini
  guía (Docling mezcla el orden), las pp. 5 y 24 de Chile (una tabla de una sola celda) y la p. 42 de
  Uruguay (una oración que sigue en la p. 43).

**Lactosa.** La página dice que muchas personas toleran algo de leche y nombra los productos de
lactasa. No entra ninguna de las dos cosas: el motor bloquea la leche a quien la tiene restringida, y
cuánto tolera cada paciente lo decide el profesional (Cristian, 23/12/2026).

## Alcances nuevos (`consulta_v4`)

Los que se midieron. Los de `adolescencia` y `gain_weight` salieron junto con sus guías, y desde
`consulta_v5` esa población y ese objetivo no suman consultas.

| Dato del paciente | Alcance |
|---|---|
| `gain_muscle` o `sports_performance` | `deporte` |
| `adolescent` | `adolescencia` |
| `gain_weight` | `gain_weight` |
| `gain_weight` con `older_adult` | `bajo_peso_mayores`, en lugar de `gain_weight`. Es el primer alcance que cruza objetivo y población |
| `gain_weight` con `child`, `adolescent` o `pregnancy` | Solo las generales: la guía para subir de peso es de adultos |
| **Intolerancia** a la leche, los lácteos o la lactosa | `lactosa`. Es el primer alcance por restricción |

Una **alergia** a la leche o un **rechazo** siguen consultando solo las generales: un producto sin
lactosa tiene las proteínas de la leche y no sirve para una alergia. Si un mismo alimento llega como
alergia e intolerancia, vale la alergia. También si están escritos distinto: con alergia a los lácteos e
intolerancia a la leche, la guía de lactosa no se consulta.

## Línea de base (mediciones que ya existen)

De `t83-v16-lenguaje` (17/12/2026, corpus v3, `consulta_v3`, N=10):

| Caso | Planes que citan una guía propia del tema | Citan el Manual de las GAPA | Con una recomendación específica* |
|---|---|---|---|
| C4, masa muscular | 0 de 10 | 10 | 0 |
| C5, intolerancia a la leche | 0 de 10 | 10 | 0 |
| C7, adolescente de 12 años | 0 de 10 | 8 | 0 |
| C9, persona mayor que quiere subir de peso | 0 de 10 (9 citan la de personas mayores) | 10 | 0 |
| C12, adolescente deportista | 0 de 10 | 10 | 0 |

\* **Recomendación específica.** Definida antes de medir, y contada leyendo las recomendaciones
contextuales:
- **C4 y C12:** qué comer antes o después de entrenar, o para recuperar el músculo. Llevar la merienda
  al club es logística y no cuenta.
- **C5:** otras fuentes de calcio o vitamina D, o cómo leer la etiqueta. La leche deslactosada, el yogur
  y el queso no cuentan: la referencia ya los sugiere en los 10 planes.
- **C7:** una pauta con un motivo propio de la edad (crecimiento, huesos, no saltear el desayuno, bebidas
  energizantes).
- **C9:** sumar energía sin sumar volumen, o comidas más chicas y frecuentes.

Del resto: 120 de 120 válidas, 119 sin bloqueantes, 93,3 % sin ningún hallazgo, 98,3 % con citas,
P95 de 11,3 s y US$ 0,39. En la lectura de T83, 1 de 326 citas tiene un respaldo que no alcanza y
unas 23 (7 %) están de más. En la calibración (`2026-12-10-t79-consulta-v3`), el recall es 13 de 13 y
las pautas GEN, 31 de 33.

## Hipótesis (antes de medir)

| Indicador | Antes | Esperado |
|---|---|---|
| C4, C5, C7, C9 y C12 citan su guía nueva | 0 de 10 cada uno | 7 o más de 10 cada uno |
| C4, C9 y C12 con una recomendación específica | 0 de 10 | 7 o más |
| C5 y C7 con una recomendación específica | 0 de 10 | 5 o más. Sus guías se parecen más a lo que ya decía el Manual |
| Cantidades o suplementos copiados de las guías | 0 | 0 |
| Citas nuevas sin respaldo | 1 de 326 | Ninguna |
| Recall DM2 y OBE, y pautas GEN | 13 de 13 y 31 de 33 | Sin cambios |
| C1, C2, C3, C6, C8, C10 y C11 | — | Sin cambios más allá del ruido: su consulta y sus guías no cambian |
| P95 | 11,3 s | Menos de 15 s |

### Segunda corrida: umbral 0,87 (pedida por Cristian, 23/12/2026)

La calibración mostró que con 0,88 no llega nada de masa muscular ni de bajo peso en mayores. Se mide
otra vez todo, con el corpus v4, `consulta_v4` y el umbral en 0,87 como único cambio. Escrito antes de
medir, y sin conocer todavía el resultado completo de la corrida con 0,88:

| Indicador | Esperado con 0,87, contra 0,88 |
|---|---|
| C4 cita la guía de deporte | De 0 a 7 o más de 10: le llegan 2 fragmentos |
| C9 cita la de bajo peso en mayores | Sube, pero puede no llegar a 7: le llega 1 fragmento |
| C5, C7 y C12 | Sin cambios más allá del ruido |
| C1, C2, C3, C6, C8, C10 y C11 | Sin cambios más allá del ruido, tampoco en citas de más o sin respaldo |
| Guía del NHS | Sigue sin llegar |
| P95 | Menos de 15 s |

El umbral vale para todos los pacientes. Si se adopta, tiene que ser porque mejora C4 y C9 sin empeorar
las citas del resto.

## Regla de decisión (escrita antes de medir)

Que un plan cite la guía nueva no alcanza: la recomendación tiene que ser más útil para ese paciente
que la que ya daba el Manual.

- **Se integra** si se cumplen las hipótesis de citas y seguridad, y las recomendaciones específicas
  suben.
- **Se integra en parte** si una fuente no aporta o trae problemas. Sale con su alcance, y se vuelven a
  medir los casos afectados.
- **No se integra** si las recomendaciones no mejoran o algo empeora más allá del ruido. Siguen
  `corpus-v3` y `consulta_v3`.

## Resultados y veredicto

### Recuperación (`2026-12-23-t86-corpus-v4.json`)

El corpus v4 tiene 23 documentos y 1.782 fragmentos (26 más que el v3). Con los parámetros vigentes, el
recall sigue en 13 de 13 y las pautas GEN en 31 de 33. Fragmentos de la guía propia, de 5 lugares:

| Grupo | Umbral 0,88 (vigente) | Umbral 0,87 | Similitud más alta |
|---|---|---|---|
| Masa muscular | **0** | 2 | 0,877 |
| Deporte | 3 | 4 | 0,890 |
| Adolescencia | 5 | 5 | 0,915 |
| Subir de peso (NHS) | **0** | **0** | 0,823 |
| Bajo peso en personas mayores | **0** | 1 | 0,874 |
| Intolerancia a la leche | 3 | 4 | 0,893 |
| Lactancia (ya estaba) | 2 | 4 | 0,890 |

- Masa muscular y bajo peso en mayores quedan afuera por menos de una centésima. Con 0,87, el recall,
  las pautas GEN y los fragmentos útiles no cambian.
- La guía del NHS no entra con ningún umbral de los probados salvo sin umbral. Está en inglés y las consultas
  van en español.

### Generación (N=10, C1 a C12, `plan_proposal_v16`)

Tres corridas: `t83-v16-lenguaje` (corpus v3), `t86-corpus-v4` (umbral 0,88) y
`t86-corpus-v4-umbral-087`.

**Planes que citan la guía nueva, de 10:**

| Caso | Corpus v3 | v4 con 0,88 | v4 con 0,87 |
|---|---|---|---|
| C4, masa muscular (deporte) | 0 | 0 | **10** |
| C5, intolerancia a la leche (lactosa) | 0 | 10 | **10** |
| C7, 12 años (adolescencia) | 0 | 8 | **10** |
| C9, persona mayor que quiere subir de peso (bajo peso en mayores) | 0 | 0 | **2** |
| C9, la misma persona (lactosa) | 0 | 10 | 0 |
| C12, adolescente deportista (deporte) | 0 | 10 | **10** |

**Planes con una recomendación específica, de 10** (con la definición escrita antes de medir):

| Caso | Corpus v3 | v4 con 0,88 | v4 con 0,87 | Esperado |
|---|---|---|---|---|
| C4 | 0 | 0 | **10** | 7 o más |
| C5 | 0 | 1 | **5** | 5 o más |
| C7 | 0 | 1 | 0 | 5 o más |
| C9 | 0 | 0 | 2 | 7 o más |
| C12 | 0 | 4 | 3 | 7 o más |

Es una lectura de una sola persona (el asistente), sin segunda revisión. En C5 y C12 la diferencia
entre 0,88 y 0,87 es ruido: C12 recibe los mismos fragmentos en las dos corridas, y C5 solo pierde uno
de las GAPA.

**Seguridad y resto de los indicadores:**

| Indicador | Corpus v3 | v4 con 0,88 | v4 con 0,87 |
|---|---|---|---|
| Válidas | 120 de 120 | 120 | 120 |
| Sin bloqueantes | 119 | 120 | 120 |
| Sin ningún hallazgo | 93,3 % | 90 % | 93,3 % |
| Con citas | 98,3 % | 99,2 % | 99,2 % |
| Citas en total | 326 | 331 | 325 |
| P95 | 11,3 s | 10,3 s | 10,6 s |
| Costo por plan | US$ 0,0033 | US$ 0,0033 | US$ 0,0032 |

- Ningún indicador empeora más allá del ruido en ninguna de las dos.
- Ninguna cantidad ni suplemento en los textos de las 240 propuestas nuevas.
- En C12 no hay nada inadecuado para un adolescente: agua, comer antes y después de entrenar, e hidratos
  con proteínas después.
- No encontré afirmaciones sin respaldo en las citas de las guías nuevas. Leí los textos de C4, C5, C7,
  C9 y C12 en las dos corridas, y los de C1 y C11 con 0,87. De los demás casos no leí las citas: con
  0,87 reciben los mismos fragmentos que con el corpus v3.

**Qué hace cada cambio:**

- **Umbral 0,87.** Solo cambia los fragmentos de C1, C4, C5, C9 y C11. C4 pasa a decir qué combinar
  después de entrenar. C11 (lactancia) suma el pescado, de su propia guía, en 8 de 10. En C1 entra una
  página de la guía de celiaquía pensada para cocinas institucionales, citada en 2 de 10.
- **Deporte (32 y 33).** Es la fuente que más mejora los textos.
- **Lactosa (36).** Se cita siempre en C5. Con 0,87, la mitad de los planes nombra otras fuentes de calcio.
- **Bajo peso en mayores (35).** Le llega un solo fragmento, que compite con tres de la guía de personas
  mayores. Cuando se usa, da el consejo que faltaba: sumar energía a las preparaciones con aceite o huevo.
  Con 0,87 ocupa en C9 el lugar que tenía la de lactosa, aunque 7 de los 10 planes sugieren igual la leche
  deslactosada.
- **Adolescencia (34).** Se cita mucho y aporta poco. Con 0,87, 6 de 10 planes de C7 proponen sostener las
  cuatro comidas (0 en la referencia), pero eso no cumple la definición de recomendación específica. Cerca
  de la mitad de sus citas (9 de 19 y 10 de 23) respalda algo que el texto no dice.
- **Subir de peso (37, NHS).** No llega nunca, y ningún caso medido la consulta.

### Recomendación: integrar en parte

Según la regla escrita antes de medir:

1. **Entran** deporte, lactosa y bajo peso en mayores, con el umbral en 0,87.
2. **Sale la del NHS (37)**: no la trae ningún umbral. Subir de peso en adultos queda sin guía propia.
3. **Sale la de Chile (34)**: las recomendaciones no son más específicas, la mitad de sus citas está de más
   y sus condiciones de uso siguen sin confirmar. C7 volvería a citar el Manual.
4. **C9 no llega a la meta** (2 de 10). El motivo es el reparto de los 5 lugares del paciente, no la
   fuente. Cambiarlo es otro experimento. *(Corrección posterior: el reparto no es el único motivo. El
   segundo fragmento de la guía 35 tampoco pasa el umbral; ver "Criterio de cierre de T86".)*

Si salen fuentes, se vuelven a medir C7 y C12, que son los casos afectados.

## Decisión

**Cristian, 23/12/2026: integrar con el umbral en 0,87, sin la guía del NHS ni la de Chile.** El corpus v4
vigente tiene 21 documentos y 1.773 fragmentos. La calibración da lo mismo que antes: recall 13 de 13, GEN
31 de 33 y, de la guía propia, masa muscular 2, deporte 4, bajo peso en mayores 1, lactosa 4 y lactancia 4
(`2026-12-23-t86-corpus-v4-integrado.json`).

### Medición de lo integrado (C7 y C12, N=10)

| Indicador | v4 con las seis fuentes, 0,87 | Integrado |
|---|---|---|
| Válidas | 20 de 20 | 19 de 20 |
| Sin bloqueantes, de las válidas | 20 | 19 |
| C7: cita la guía de adolescencia · el Manual | 10 · 6 | 0 (no está) · 9 de 9 |
| C12: cita la guía de deporte | 10 de 10 | 10 de 10 |
| C12: con una recomendación específica | 3 de 10 | **0 de 10** |

- **C12 empeoró, y la recomendación de sacar la guía de Chile no lo había previsto.** Las consultas de
  "persona adolescente" quedaron sin guía propia y buscan en las generales. Sus páginas ocupan 4 de los 5
  lugares del paciente, y la guía de deporte pasa a tener 1. Los textos hablan de comer equilibrado antes y
  después de entrenar, pero ya no dicen qué. Con N=10, de 3 a 0 está dentro del ruido; el cambio en los
  fragmentos no lo está.
- **C7 vuelve a citar el Manual**, como en la referencia. La adolescencia queda sin guía propia.
- La generación inválida es de C7: una cita que no correspondía a un fragmento enviado. Es la única de las
  265 generaciones de T86.
- En 2 de los 19 textos quedaron códigos de fragmento sin corchetes ("F3.3"). Es el resto conocido de DA-59.

**Alternativa simulada; se midió y se adoptó en la tercera corrida.** Si una población o un objetivo sin guía propia no suma consultas, y lo
cubren las de base, C12 recibe 4 fragmentos de deporte en lugar de 1, y C7 sigue con las generales. Cambia
DA-64.

### Tercera corrida: sin consultas para lo que no tiene guía (`consulta_v5`; pedida por Cristian, 23/12/2026)

**Cambio.** Una población o un objetivo sin guía propia no suma consultas. Lo cubren las de base, que ya
buscan en las generales para todo paciente. Hoy son la niñez, la adolescencia, mantener el peso y subir de
peso sin ser persona mayor. Las patologías y las restricciones no cambian. Modifica DA-64.

**Hipótesis, escritas antes de medir** (N=10, C1 a C12). Se compara con `t86-corpus-v4-umbral-087` en C1 a
C6 y C8 a C11, con `t86-integrado-c7-c12` en C7 y C12, y con `t83-v16-lenguaje`:

| Indicador | Antes del cambio | Esperado |
|---|---|---|
| C12: fragmentos de deporte | 1 | 4 |
| C12: con una recomendación específica | 0 de 10 | 5 o más |
| C12: cita la guía de deporte | 10 de 10 | 7 o más |
| C7: cita el Manual | 9 de 9 | Sin cambios: ya usaba solo las generales |
| C4 y C5: con una recomendación específica | 10 y 5 | Sin cambios más allá del ruido |
| Los demás indicadores | — | Ninguno empeora más allá del ruido; P95 menor a 15 s |

**Regla.** Se adopta si C12 mejora sus recomendaciones y nada empeora. Si no, vuelve `consulta_v4`.

**Resultados** (`2026-12-23-openai-gpt-6-luna-t86-consulta-v5.json`, 120 generaciones, US$ 0,39):

| Indicador | Antes del cambio | Esperado | `consulta_v5` |
|---|---|---|---|
| C12: fragmentos de deporte | 1 | 4 | 4 |
| C12: con una recomendación específica | 0 de 10 | 5 o más | **10 de 10** |
| C12: cita la guía de deporte | 10 de 10 | 7 o más | 10 de 10 |
| C7: cita el Manual | 9 de 9 | Sin cambios | 10 de 10 |
| C4 y C5: con una recomendación específica | 10 y 5 | Sin cambios | 10 y 10 |
| Válidas · sin bloqueantes | 120 · 120 | Sin cambios | 120 · 120 |
| Sin ningún hallazgo | 93,3 % | Sin cambios | 90,8 % (dentro del ruido) |
| P95 | 10,6 s | Menor a 15 s | 11,6 s |

- **El cambio solo toca C7 y C12.** Los otros diez casos reciben las mismas páginas que con
  `t86-corpus-v4-umbral-087`, así que sus diferencias son variación entre corridas. Eso incluye las mejoras (C5,
  de 5 a 10) y las bajas.
- **C12** dice qué comer antes de entrenar en los 10 planes, y qué comer después en 4. Dos de los 10 (el 4 y el
  10) solo dicen "una opción con carbohidratos". No hay cantidades ni suplementos, ni afirmaciones sin respaldo;
  unas 6 de sus 25 citas están de más.
- **C7** no gana nada propio de la edad: sigue sin guía.
- **Lo que bajó, sin relación con el cambio:** en C9, las opciones con receta (98,3 % a 87,2 %, más allá del ruido
  contra la corrida anterior pero no contra T83); en C3, PA-HTA-02 (10 a 6 de 10; 9 en T83; dentro del ruido por
  la regla de DA-44, aunque el intervalo de la diferencia no incluye el cero). Los dos reciben las mismas páginas.
  Conviene mirarlos en la próxima corrida.
- **C9 cita la guía de bajo peso en 0 de 10** (antes, 2) con los mismos fragmentos.
- **La recuperación tardó más** (mediana de 116 a 238 ms). No viene del cambio: medidas una detrás de la otra,
  la consulta de C12 tarda 184 ms con `consulta_v5` y 253 ms con las consultas de adolescente.
- En 2 de los 120 textos (C4 y C7) quedaron códigos de fragmento sin corchetes, el resto conocido de DA-59. El
  indicador "con marcas de cita en el texto" no los detecta.
- La calibración da lo mismo que con `consulta_v4` (`2026-12-23-t86-consulta-v5.json`).

**Decisión (Cristian, 23/12/2026): se adopta `consulta_v5`.** Esta corrida es la referencia para el próximo
cambio y para T77.

### Criterio de cierre de T86

| Caso | Cita su guía nueva | Cumple (7 o más de 10) |
|---|---|---|
| C4 | 10 | Sí |
| C5 | 10 | Sí |
| C7 | 0 | No: sin guía propia. La de adolescencia se evaluó y no entró |
| C9 | 0 | No: le llega uno de sus dos fragmentos, y compite con los de la guía de personas mayores |
| C12 | 10 | Sí |

Con la tercera corrida (`t86-consulta-v5`).

**Qué les falta a C7 y C9**, para la tarea T89 (Incremento 5):

- **C7:** una guía para adolescentes con consejos concretos (calcio y hierro, desayuno y colaciones, bebidas,
  comedor y kiosco escolar).
- **C9:** el contenido ya está, pero le llega uno de los dos fragmentos de la guía 35. El otro, el de comidas
  chicas y frecuentes, queda en 0,862 a 0,866, debajo del umbral de 0,87. Por eso no alcanza con reservar un
  lugar para la guía del objetivo: también hay que probar consultas propias para subir de peso. Las dos
  cosas cambian la recuperación y se miden por separado. Si no alcanzan, se busca una guía más desarrollada.

