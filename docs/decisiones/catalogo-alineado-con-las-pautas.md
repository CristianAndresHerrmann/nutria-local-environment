# Catálogo alineado con las pautas y candidatas ordenadas según el paciente

**Fecha:** 09/12/2026
**Tarea relacionada:** T51 (mejoras de la evaluación del RAG, de a una, DA-44)
**Decisión:** DA-60
**Cierre de la tarea:** [`../cierre-t51.md`](../cierre-t51.md)

## Contexto

La evaluación del RAG ([evaluacion-del-rag.md](evaluacion-del-rag.md)) mostró que tres pautas
no se mueven con la bibliografía. El límite está en el catálogo que ve la IA, no en la IA ni en el
RAG. Se cuenta lo que ve la nutricionista 1 (`nutricionista@nutria.com`), la cuenta de los casos:
77 recetas comunes y 46 propias.

- **Descremados (PA-GEN-05):** de los ingredientes lácteos de esas recetas, el 30 % es descremado
  (CM-05). Las propuestas llegan al 40 %.
- **Integrales para celíacos (C1):** hay 10 recetas integrales sin TACC, y para desayuno y
  merienda solo la de avena sin TACC, que en celiaquía se modera. C1 queda entre 22 % y 48 %.
- **Pescado graso (PA-DM2-05):** caballa, sardinas y salmón casi no aparecen en las recetas. C2
  lo incluye en el 10 % al 20 % de las propuestas.

Cada nutricionista puede sumar sus propias recetas y alimentos. Por eso los cambios van también
en el catálogo propio de la nutricionista 1, y la medición cuenta cuántos ítems de alimentos
propios usa la IA.

## Cambio 1: lácteos descremados

**Qué cambia:**
- Alimento común nuevo, *Queso fresco descremado* (Quesos, `protein`, como el queso fresco).
  Entra en CM-05.
- Recetas comunes:
  - Yogur natural → yogur descremado, en 3 recetas.
  - Queso fresco → queso fresco descremado, en 9 recetas.
- Recetas propias de la nutricionista 1: lo mismo en 2 recetas.
- Los nombres de las recetas no cambian.
- Con esto, los ingredientes lácteos descremados pasan del 30 % al 52 %.

**Qué no cambia, y por qué: la leche.** C5 tiene una intolerancia cargada sobre el alimento
*Leche*. El motor y la generación excluyen ese alimento, pero no la leche descremada, que es otro
alimento del catálogo. Hoy la IA no le propone a C5 leche descremada, aunque podría. Pasar a
descremada las 11 recetas con leche entera haría que todas se le ofrecieran a C5. El hueco de la
intolerancia es anterior y queda como pendiente.

**Hipótesis (antes de medir), frente a A' de T51:**
- PA-GEN-05 · descremados sube de 40,2 % a más del 50 %.
- Ningún otro indicador cambia más allá del ruido.
- C5 sigue sin leche con lactosa en las propuestas.

## Resultados

### Cambio 1 (09/12/2026, frente a A')

Corrida `t51-catalogo-1-descremados`: v11 con RAG, N=10, C1 a C8.

- **Descremados: de 40,2 % a 66,6 %** (IC de la diferencia +19,6 a +32,8 pp). **Supera el
  ruido**, en el total y en 5 de los 8 casos:
  - C1: 59,5 % → 88,2 %;
  - C2: 36,5 % → 68,4 %;
  - C3: 43,8 % → 95,8 %;
  - C6: 42,4 % → 70,5 %;
  - C8: 37,5 % → 72,9 %.

  Las propuestas superan la proporción del catálogo (52 %): la IA elige descremados cuando los
  tiene.
- **C5 sin leche con lactosa:** usa la leche deslactosada (11 ítems) y los mismos yogures y
  quesos que antes. Ningún ítem de leche ni de leche descremada.
- **Validez:** 80 de 80 válidas. P95 11,5 s (9,9 s en A'), informativo.
- **Lo demás**, sin cambios más allá del ruido. Dos indicadores con un intervalo que no
  contiene el cero, que el cambio no toca:
  - Armadas incompletas, de 3,2 % a 11,4 %. Casi todas en C3 (18,5 %), que arma con grupos la
    comida comprada (DA-45), y ninguna receta del cambio. En A era 9,2 %.
  - Integrales de OBE (C8), de 79,2 % a 60,3 %. Ya oscilaba entre corridas: 59 % en T56,
    81,4 % en A, 79,2 % en A'.

  Se vigilan en las corridas siguientes.
- **Alimentos propios usados:** 0 ítems. El único propio de la cuenta es el kéfir.

**Veredicto:** el cambio queda. Es la mejora más grande de una pauta en T51, y el catálogo era
el límite.

## Cambio 2: integrales sin TACC, con un alimento propio

**Qué cambia:**
- Alimento propio de la nutricionista 1: *Galletas de arroz integral* (Galletitas y cereales de
  desayuno; `carbohydrate` y `fiber`, como las galletitas integrales).
  - Cuenta como integral (CM-04) y como cereal sin gluten (PA-CEL-02).
  - Como es propio, el evaluador lo cuenta si el catálogo lo tiene y no exige que esté.
- Tres recetas propias de desayuno y merienda sin TACC:
  - galletas de arroz integral con queso untable y frutillas;
  - amaranto inflado con yogur y banana;
  - galletas de arroz integral con palta y huevo.
- El seed carga los alimentos propios antes que las recetas propias, para que estas puedan
  usarlos, como ya permite la API.

**Hipótesis (antes de medir), frente al cambio 1:**
- Integrales en C1 suben de 25,8 % a más del 40 %.
- Integrales en el total sube algo (56,6 %), porque las recetas se ofrecen a todos los casos.
  No se espera que supere el ruido.
- PA-CEL-02 se mantiene (98 %).
- La IA usa el alimento propio: aparece en las propuestas, como ítem directo o dentro de una
  receta propia.

### Cambio 2 (09/12/2026, frente al cambio 1)

Corrida `t51-catalogo-2-integrales-sin-tacc`: v11 con RAG, N=10, C1 a C8.

- **Integrales: de 56,6 % a 68,1 %** (IC de la diferencia +6,2 a +16,8 pp). **Supera el
  ruido**, en el total y en 3 casos:
  - C1: 25,8 % → 44,9 %, por encima del 40 % de la hipótesis;
  - C3: 38,2 % → 70,6 %;
  - C7: 44,9 % → 72,3 %.

  La subida en el total superó lo esperado: las recetas nuevas se ofrecen a todos los casos, y
  la IA las eligió en todos.
- **PA-CEL-02 se mantiene:** 98 % → 98,3 %.
- **El alimento propio se usa, pero dentro de las recetas propias:** las tres recetas nuevas
  aparecen en las propuestas de los 8 casos. Ningún ítem directo de *Galletas de arroz integral*.
  Los ítems de recetas propias pasan de 48 a 172.
- **Validez:** 80 de 80 válidas. P95 10,6 s, informativo.
- **Efecto no buscado, concentración:** *Amaranto inflado con yogur y banana* está en 68 de las
  80 propuestas, y las recetas distintas usadas bajan de 69 a 61. Desplazó desayunos con huevo:
  - huevo en C2: 100 % → 30 %;
  - huevo en C6: 100 % → 30 %.

  Por eso PA-GEN-02 (los 8 grupos) baja de 57,5 % a 41,3 %. El intervalo de la diferencia no
  contiene el cero, pero no supera el ruido. En C7 pasó lo contrario: huevo 20 % → 90 %, por
  *Galletas de arroz integral con palta y huevo*.

**Veredicto:** el cambio queda: cumple las hipótesis y no empeora la validez nutricional (ver
abajo). La concentración queda anotada con su causa probable.

**Causa probable de la concentración: el orden de las candidatas.** `buildContext.js` numera las
recetas candidatas en orden alfabético (R1, R2…). *Amaranto…* queda primera. En el cambio 1,
antes de las recetas nuevas, las recetas del primer cuarto alfabético se eligieron mucho más que
las del último:
- desayuno, 36 recetas: 94, 54, 27 y 14 usos por cuarto;
- almuerzo, 81 recetas: 68, 15, 28 y 0.

No prueba un sesgo de posición, porque los nombres que empiezan con A (Arroz, Avena) pueden ser
también los más afines. Pero si el sesgo existe, cada cambio de catálogo mide en parte dónde cae
el nombre en el alfabeto. Se prueba con una corrida que solo invierta el orden de las candidatas.

## Validez nutricional por aspecto (T51)

La GAPA prefiere, en cada aspecto, una opción frente a otra. PA-GEN-05 (descremados) y
PA-GEN-07 (integrales) ya lo medían. Desde T51 se miden también las grasas, los cortes de carne,
los quesos, el consumo opcional y la sal (PA-GEN-12 a 16, en
[pautas-de-adecuacion.md](../pautas-de-adecuacion.md)).

Las corridas anteriores se reevaluaron con el evaluador de hoy, a partir de los nombres de la
propuesta guardada. Los ítems con hallazgo bloqueante cuentan igual (no se conocen por nombre),
y los demás indicadores salen de la corrida. En B' y A' el cambio 1 ya estaba en las recetas,
pero no mueve estos indicadores: el queso fresco y el descremado son los dos blandos.

| Indicador | Conviene | B' (sin RAG) | A' | Cambio 1 | Cambio 2 |
|---|---|---|---|---|---|
| PA-GEN-12 · grasas saludables | Alto | 100 % (420/420) | 100 % (422/422) | 100 % (432/432) | 100 % (382/382) |
| PA-GEN-13 · cortes magros | Alto | 100 % (28/28) | 100 % (39/39) | 100 % (43/43) | 100 % (43/43) |
| PA-GEN-14 · quesos blandos | Alto | 100 % (169/169) | 100 % (164/164) | 100 % (182/182) | 100 % (147/147) |
| PA-GEN-15 · con consumo opcional | Bajo | 0 % (0/752) | 0 % (0/744) | 0 % (0/784) | 0 % (0/736) |
| PA-GEN-16 · con fuentes de sodio | Bajo | 0,3 % (2/752) | 0,1 % (1/744) | 0,1 % (1/784) | 0 % (0/736) |
| PA-GEN-16 · almuerzo y cena con condimentos | Alto | 27,8 % | 28,7 % | 27,2 % | 27,8 % |

- **Grasas, carnes, quesos y consumo opcional: la opción saludable siempre.** Sin RAG también.
  Lo asegura el catálogo (DA-31, DA-40): las recetas no llevan manteca, crema ni fiambres, y la
  IA no suma esos alimentos sueltos.
- **La sal es el punto débil:** casi no hay fuentes de sodio, pero los condimentos que la
  reemplazan están en menos de un tercio de los almuerzos y cenas. En C3, el caso con
  hipertensión, en el 2 % al 4 %: es donde más importa y donde menos aparecen. Los condimentos
  llegan solo como ingrediente de receta: en el cambio 2, ninguna opción de almuerzo o cena de
  ningún caso tiene un condimento como ítem. Y C3 arma esas comidas con grupos (la comida
  comprada, DA-45): tiene receta en 2 de sus 44 opciones. Coincide con PA-HTA-02 (4,5 % en
  almuerzo y cena).

## Prueba del orden de las candidatas

**Qué cambia, solo para la prueba:** las recetas candidatas se numeran en orden alfabético
inverso (R1 es la última del alfabeto). Alimentos y grupos siguen igual. Catálogo, plantilla y
RAG, los del cambio 2.

**Hipótesis (antes de medir), frente al cambio 2:**
- Si hay sesgo de posición:
  - *Amaranto inflado con yogur y banana* baja de 68 a menos de 40 de las 80 propuestas;
  - los usos por cuarto alfabético se invierten: el último cuarto pasa a ser el más elegido.
- Si no lo hay, los dos se mantienen dentro del ruido.
- En los dos casos, la validez nutricional por aspecto (PA-GEN-12 a 16) no cambia.

### Resultado de la prueba del orden (09/12/2026, frente al cambio 2)

Corrida `t51-orden-inverso`: v11 con RAG, N=10, C1 a C8. 80 de 80 válidas. **Hay sesgo de
posición, y es fuerte:** se cumplen las dos hipótesis.

- *Amaranto inflado con yogur y banana*: de 68 a 10 de las 80 propuestas.
- Los usos por cuarto alfabético se invierten:

  | Comida | Orden alfabético (cambio 2) | Orden inverso |
  |---|---|---|
  | Desayuno | 142 / 20 / 20 / 0 | 20 / 19 / 52 / 108 |
  | Merienda | 88 / 48 / 24 / 19 | 37 / 38 / 40 / 81 |
  | Almuerzo | 74 / 17 / 16 / 0 | 17 / 31 / 19 / 71 |
  | Cena | 49 / 41 / 62 / 11 | 13 / 43 / 57 / 68 |

  Las más elegidas pasan a ser las del final del alfabeto: *Yogur griego con copos de maíz y
  arándanos* (60 propuestas) y *Wok de carne con brócoli y arroz* (57).
- Las recetas distintas usadas suben de 61 a 67.

**Lo que cambia en las pautas, solo por el orden:**
- **Integrales: de 68,1 % a 54,3 %**, supera el ruido. En C1, de 44,9 % a 20,2 %. Parte de la
  mejora del cambio 2 venía de que las recetas nuevas quedaban primeras.
- Condimentos en almuerzo y cena (PA-GEN-16): de 27,8 % a 10,7 %.
- Descremados en C5: de 7,7 % a 51,1 %, supera el ruido.
- Grasas, carnes, quesos, consumo opcional y sodio no cambian: el catálogo asegura la opción
  saludable sea cual sea la receta elegida. Quesos blandos, 98,8 % (un queso duro).

**Conclusión:** la IA elige en buena parte por posición. Con un orden fijo, siempre ganan las
mismas recetas, y una receta nueva vale por dónde cae su nombre. Las mediciones de los cambios
1 y 2 son válidas, pero cada una con el orden con que se hizo. El orden alfabético vuelve a
quedar en el código hasta decidir cómo se ordena.

## Orden de las candidatas según el paciente (DA-60)

**Qué cambia:** el backend ordena las recetas candidatas según lo que necesita el paciente
(`src/domain/generacion/recipePriority.js`). Agrupa por comida (desayuno y merienda primero,
después almuerzo y cena) y, dentro de cada grupo, ordena por tres niveles:
1. Las pautas de sus patologías y de su objetivo (CM-07, CM-08). Resta la receta con algo que
   una regla de su patología modera, porque el motor la va a advertir.
2. Sus preferencias (condiciones de tipo `preference`).
3. Las pautas generales: suma lo que la GAPA prefiere, resta lo que pide limitar
   (PA-GEN-12 a 16), y suma la composición esperada de la comida (DA-29).

A igual puntaje decide el azar. Las definiciones de qué cuenta para cada pauta pasan a
`src/domain/pautas/componentes.js`, compartido con la evaluación. Integral (CM-04) y
descremado (CM-05) pasan a ser reglas, así cuentan también los alimentos propios de cada
nutricionista. Sobre el catálogo del seed dan las mismas listas: la reevaluación del cambio 2
da los mismos valores.

**Hipótesis (antes de medir), frente al cambio 2:**
- Suben, o se mantienen, las pautas propias de cada caso:
  - C2: pescado graso (PA-DM2-05) de 20 % a más del 40 %; plato completo (PA-DM2-01), de
    62,5 % hacia arriba;
  - C1: "sin ningún hallazgo" sube desde 0 %, porque las recetas con avena sin TACC (moderada
    en celiaquía) quedan últimas; PA-CEL-02 se mantiene arriba del 95 %;
  - C8: desayunos con lácteo, fruta y cereal (PA-OBE-06), de 66,7 % hacia arriba.
- Integrales y descremados en el total no bajan (68,1 % y 71,1 %).
- La validez por aspecto no cambia (PA-GEN-12 a 16).
- Riesgo a vigilar: con puntajes únicos arriba, la primera receta de cada grupo puede
  concentrarse otra vez. Se miran las recetas distintas (61 en el cambio 2) y la más usada.

### Resultado del orden según el paciente (09/12/2026, frente al cambio 2)

Corrida `t51-orden-por-paciente`: v11 con RAG, N=10, C1 a C8. 80 de 80 válidas, 100 % sin
bloqueantes, P95 10,9 s (informativo). Mismos tokens y costo.

**Superan el ruido:**
- **Sin ningún hallazgo en C1: de 0 % a 90 %.** Las recetas con avena sin TACC (moderada en
  celiaquía) quedaron últimas, y la IA las eligió en 1 de 10 propuestas. En el total, de
  76,3 % a 91,3 % (el intervalo no contiene el cero).
- **Condimentos en lugar de sal en C3 (PA-HTA-02): de 40 % a 100 %** de las propuestas.
- **Descremados: de 71,1 % a 81,5 %** en el total; en C6, de 67,8 % a 93,9 %.
- **C2 vuelve a tener todos los grupos:** huevo de 30 % a 100 %, PA-GEN-02 de 30 % a 100 %.
- Integrales en C5: de 70,3 % a 88,2 %.

**Las hipótesis, una por una:**

| Hipótesis | Resultado |
|---|---|
| C2 pescado graso, de 20 % a más del 40 % | 40 %. Sube, pero no supera el ruido ni pasa el 40 % |
| C2 plato completo (PA-DM2-01), hacia arriba | 62,9 %, sin cambio |
| C1 sin ningún hallazgo, sube desde 0 % | 90 %, supera el ruido |
| C1 PA-CEL-02 arriba del 95 % | 99,2 % |
| C8 desayunos con lácteo, fruta y cereal (PA-OBE-06), hacia arriba | 50 % (66,7 % antes). Baja, sin superar el ruido. La IA eligió el omelette con pan integral, que no tiene fruta |
| Integrales y descremados no bajan | 74,6 % y 81,5 %: suben |
| La validez por aspecto no cambia | Grasas 100 %, cortes magros 100 %, quesos blandos 99,5 %, consumo opcional 0 %, fuentes de sodio 0,1 % |
| Riesgo de concentración | Recetas distintas de 61 a 69; la más usada, en 50 de 80 propuestas (68 antes) |

**Lo que queda a la vista:** dentro de un mismo paciente, las primeras recetas se repiten. En
C2, la avena sin TACC remojada, el omelette y la merluza están en las 10 propuestas. Es lo
esperable: son las que mejor le sirven. Pero dos planes seguidos del mismo paciente se van a
parecer. La variedad entre planes de un paciente (bajar lo que ya tuvo en el plan anterior)
queda como mejora siguiente.

**Veredicto:** el orden según el paciente queda (DA-60). Mejora lo propio de cada caso donde
el catálogo lo permite, no empeora ningún indicador más allá del ruido y la validez por aspecto
se mantiene. Esta corrida pasa a ser la anterior para el próximo cambio (el pescado graso).

## Cambio 3: pescado graso

**Qué cambia:**
- Dos recetas comunes de almuerzo y cena: *Ensalada de papa, huevo y caballa* y *Sardinas con
  papas y ensalada de tomate y cebolla*.
- Dos recetas propias de la nutricionista 1: *Ensalada tibia de quinoa con caballa y
  zanahoria* y *Caballa al horno con batata y brócoli*.
- Hasta ahora, el único pescado graso de las recetas era el atún al natural.

Con el orden según el paciente, en C2 la ensalada de quinoa con caballa queda entre las
primeras de almuerzo y cena (aporta pescado graso, integral, aceite de oliva y el plato
completo).

**Hipótesis (antes de medir), frente al orden según el paciente:**
- C2, pescado graso (PA-DM2-05): de 40 % a más del 70 %, más allá del ruido.
- Pescado en el total (PA-GEN-06) se mantiene alto (96,3 %).
- Ningún otro indicador cambia más allá del ruido, y la validez por aspecto se mantiene.
- Recetas distintas: no bajan de 69.

### Resultado del cambio 3 (09/12/2026, frente al orden según el paciente)

Corrida `t51-catalogo-3-pescado-graso`: v11 con RAG, N=10, C1 a C8. 80 de 80 válidas, 100 %
sin bloqueantes, P95 10,1 s (informativo).

| Hipótesis | Resultado |
|---|---|
| C2 pescado graso, de 40 % a más del 70 %, más allá del ruido | **90 %**. El intervalo de la diferencia no contiene el cero (+8,2 a +74,6 pp), pero los de Wilson se solapan: no pasa la marca de DA-44, que con N=10 es exigente |
| Pescado en el total se mantiene alto | 98,8 % (96,3 % antes) |
| Ningún otro indicador cambia más allá del ruido; validez por aspecto igual | Se cumple. Grasas 100 %, cortes magros 100 %, quesos blandos 100 %, consumo opcional 0 %, fuentes de sodio 0 % |
| Recetas distintas no bajan de 69 | 69 |

- **Las que se usan son las recetas propias:** *Ensalada tibia de quinoa con caballa y
  zanahoria* en 18 propuestas (8 de C2) y *Caballa al horno con batata y brócoli* en 10, en
  6 de los 8 casos. Las dos comunes (caballa con papa y huevo, sardinas) no se eligieron: la
  de quinoa suma integral además del pescado graso, y queda más arriba.
- En C2, 8 de las 9 propuestas con pescado graso lo traen por la receta de quinoa con caballa.

**Veredicto:** el cambio queda. Es la pauta que el catálogo frenaba, y el orden según el
paciente la lleva a C2 sin mover el resto.

## Cambio 4: condimentos en lugar de sal

Con el cambio 3, solo el 12,4 % de las opciones de almuerzo y cena lleva un condimento de *Sal,
especias y hierbas* (PA-GEN-16, 52 de 418). En C3, con hipertensión, el valor es 4 %.
- **Por qué:** los condimentos llegan casi solo como ingrediente de una receta, y 60 de las 85
  recetas de almuerzo y cena no tenían ninguno: 37 de 52 comunes y 23 de 33 propias de la
  nutricionista 1.
- **Qué piden las fuentes:** GAPA p. 26 pide "Para reemplazar la sal utilizar condimentos
  de todo tipo (pimienta, perejil, ají, pimentón, orégano, etc.)". La GPC HTA p. 14 da una
  lista más larga.

**Qué cambia:**
- Cada una de esas 60 recetas suma una hierba o especia del catálogo: perejil, orégano,
  comino, pimentón, nuez moscada, pimienta, albahaca, laurel o ají molido. Se elige la que
  corresponde a la preparación, y el paso que la usa la nombra.
- Ninguna lleva sal.
- Un test del seed exige que toda receta común o propia de almuerzo y cena lleve una.

**Efecto en el orden:** el orden según el paciente no puntúa los condimentos en las GEN. En
C3, PA-HTA-02 suma un punto a la receta con un reemplazo de la sal; ahora lo tienen todas las
de almuerzo y cena, así que ese punto ya no las distingue. El orden de C3 cambia, y lo
deciden los otros criterios y el sorteo.

**Hipótesis (antes de medir),** frente a la corrida vigente después de la v12 (la del
cambio 3 si la v12 no queda). En el cambio 3, el 79,9 % de las opciones de almuerzo y cena
lleva una receta (C3, 20 %; C7, 53 %; C1, 69 %; los demás, 95 % o más):
- **Almuerzo y cena con condimentos (PA-GEN-16):**
  - en el total, de 12,4 % a más del 65 %, más allá del ruido;
  - en C2, C4, C5, C6 y C8, a más del 80 %;
  - en C3 sube poco: queda por debajo del 35 %, porque arma la mayoría de las opciones
    sin recetas.
- **C3, PA-HTA-02 en almuerzo y cena** (lista de la GPC HTA): de 14 % a algo más, sin pasar
  el ruido.
- **Ningún otro indicador** de pautas cambia más allá del ruido. La validez por aspecto se
  mantiene, con 0 % de fuentes de sodio y 100 % sin bloqueantes.
- **Recetas distintas:** no bajan de 65.

### Resultado del cambio 4 (09/12/2026, frente a la v12)

La v12 quedó (ver `evaluacion-del-rag.md`), así que la comparación es contra su corrida
(`t51-v12-seccion`), con el mismo catálogo que el cambio 3. Ahí los condimentos de almuerzo
y cena estaban en 13,6 %, y PA-HTA-02 de almuerzo y cena en C3, en 0 %.

Corrida `t51-catalogo-4-condimentos`: v12 con RAG, N=10, C1 a C8. 80 de 80 válidas, 100 %
sin bloqueantes, P95 9,2 s (informativo).

| Hipótesis | Resultado |
|---|---|
| Almuerzo y cena con condimentos: más del 65 % en el total, más allá del ruido | **80,9 %** (13,6 % antes; +61,8 a +71,9 pp). Supera el ruido en el total y en 7 de los 8 casos |
| C2, C4, C5, C6 y C8: más del 80 % | 100 %, 98,3 %, 100 %, 100 % y 100 % |
| C3: por debajo del 35 % | 6,5 %. En almuerzo y cena, C3 usa una receta en 3 de 46 opciones (0 de 44 en la v12): come en un comedor o compra la comida hecha |
| C3, PA-HTA-02 en almuerzo y cena: sube, sin pasar el ruido | De 0 % a 6,5 % (−2,6 a +17,5 pp). Con al menos una opción, 100 % (90 % antes) |
| Ningún otro indicador más allá del ruido; validez por aspecto igual | Se cumple. Grasas 100 %, cortes magros 100 %, quesos blandos 100 %, consumo opcional 0 %, fuentes de sodio 0 % |
| Recetas distintas: no bajan de 65 | 73 (77 antes) |

Además:
- C1 (71,2 %) y C7 (55,6 %) quedan donde la proporción de opciones con receta los deja.
- La cita de DM2 p. 254 sigue en 0 de 10.

**Veredicto:** el cambio queda. Las recetas ya llevan el reemplazo de la sal que pide la GAPA, y
llega a todo paciente que las recibe.

**Lo que queda, en C3:** las opciones de almuerzo y cena se arman con alimentos o se eligen en
el comedor, y ahí el catálogo no ayuda. Es el caso particular en el que interviene la
nutricionista. Las recomendaciones de reducción de sodio ya llegan por el texto, con la cita
de la GPC HTA p. 14 en 10 de 10 propuestas.

## Fruta en el desayuno (plantilla `plan_proposal_v13`)

**Qué pasa en C8 con PA-OBE-06:** el desayuno y la merienda completos (lácteo, fruta y cereal)
están en 48,3 %. Lo que falta es la fruta (51,7 %); el lácteo está en 91,4 % y el cereal en
100 %.
- **El orden no lo explica.** Las 11 primeras candidatas de desayuno y merienda de C8 tienen
  los tres componentes, y la IA igual elige en los 10 desayunos *Omelette de espinaca y queso
  con pan integral*, que está en el puesto 15.
- **El fragmento de la guía sí llega:** OBE p. 33, "Desayunos y meriendas:" con las tres
  columnas, llega en todas las generaciones de C8.
- **No es solo de C8.** La fruta del desayuno (PA-GEN-11, MAN p. 20: "1 fruta fresca") está
  en 65,2 % de las opciones de todos los casos, y entre 46 % y 56 % en C2, C6, C7 y C8.
- 199 de 201 opciones de desayuno son una sola receta, y muchas recetas no traen fruta.

**Qué cambia:** la v13 es la v12 con la regla 11 ampliada. Además de la fruta de postre en
almuerzo y cena (DA-46):
- cada opción del desayuno suma una fruta fresca como ítem si no la tiene;
- en una receta, sus `ingredients` dicen si ya la tiene;
- valen las mismas excepciones que para el postre: una opción con fruta, o una condición del
  paciente que alcanza a las frutas.

La merienda no cambia. Su fruta solo la pide OBE p. 33, que ya llega a C8 por el RAG, y la
merienda de ejemplo de MAN no la incluye. No es una regla clínica nueva, porque el motor no
exige la fruta; es la pauta PA-GEN-11 de desayuno.

**Hipótesis (antes de medir),** frente al cambio 4 (`t51-catalogo-4-condimentos`, v12):
- **Fruta en el desayuno (PA-GEN-11):** de 65,2 % a más del 90 % en el total, más allá del
  ruido. C2, C6, C7 y C8 pasan del 85 %.
- **C8, PA-OBE-06:** de 48,3 % a más del 65 %, por la mitad del desayuno. La fruta, de
  51,7 % a más del 70 %. Con N=10 puede no pasar la marca de DA-44.
- **La merienda no cambia** más allá del ruido.
- **Ningún otro indicador** cambia más allá del ruido. 100 % sin bloqueantes, y la validez
  por aspecto se mantiene.
- **Tokens:** unos 40 más por generación, con el mismo costo por intento.

### Resultado de la v13 (09/12/2026, frente al cambio 4)

Corrida `t51-v13-fruta-desayuno`, N=10, C1 a C8: 80 de 80 válidas, 100 % sin bloqueantes,
P95 10,2 s (informativo).

| Hipótesis | Resultado |
|---|---|
| Fruta en el desayuno: más del 90 %, más allá del ruido | **99 %** (65,2 % antes; +27,1 a +40,7 pp). Supera el ruido en el total y en C2, C3, C6, C7 y C8 |
| C2, C6, C7 y C8: más del 85 % | 96,2 %, 100 %, 100 % y 100 % |
| C8, PA-OBE-06: más del 65 % | **71,2 %** (48,3 % antes; +4,5 a +39,1 pp, no pasa la marca de DA-44). La fruta, 73,1 % (51,7 % antes) |
| La merienda no cambia | Se cumple: lácteos 84,8 %, cereal 100 %, frutos secos 15,2 % |
| Ningún otro indicador más allá del ruido | Uno sí: en C5, las opciones con receta bajan de 100 % a 90,3 % (ver abajo). En el total, nada. Validez por aspecto igual |
| Unos 40 tokens más, con el mismo costo | +40 tokens; US$ 0,0030 por intento |

**Cómo lo arma la IA:** suma la fruta a la receta (*Omelette… + Frutas frescas*, en 9 de los 10
desayunos de C8), o elige una receta que ya la tiene.
- **En C5,** 10 de 103 opciones se arman con alimentos: leche deslactosada con pan o avena,
  sobre todo en la merienda, que la regla no toca. Son opciones válidas, con la variante de la
  intolerancia (regla 10), y las armadas incompletas bajan en el total (7,3 % → 6,4 %). No es
  un efecto que la v13 explique.
- **Fruta de más:** en 6 de 204 desayunos (3 %) la IA suma una fruta a una receta que ya la
  tenía (por ejemplo, *Avena remojada con yogur y durazno + Frutas frescas*). No contradice
  ninguna pauta (2 o 3 frutas por día), pero es redundante.

**Veredicto:** la v13 queda como plantilla vigente. El desayuno de todos los casos lleva la
fruta que pide el día de ejemplo de MAN. En C8, el desayuno y la merienda completos pasan de
48 % a 71 %. Lo que falta para OBE-06 es la merienda: en C8 lleva fruta en 12 de 26 opciones.

## Comidas armadas como dice el fragmento (plantilla `plan_proposal_v14`)

Con la v13, la merienda de C8 lleva fruta en 12 de 26 opciones, y PA-OBE-06 queda en 71,2 %.
- **Qué elige la IA:** sus meriendas de siempre, *Té con leche y galletitas de salvado con
  queso untable* (5) y *Pan de salvado con huevo revuelto y tomate* (5). Están entre los
  puestos 20 y 27 de la lista, debajo de 11 recetas con lácteo, fruta y cereal. El orden no
  alcanza.
- **Qué le llega:** el fragmento de OBE p. 33 con la tabla "Desayunos y meriendas:", con
  LECHE, YOGUR Y QUESO | FRUTAS | CEREALES. La regla 18 le pide usar los fragmentos para
  elegir las opciones, pero no le pide armar cada opción con lo que la guía dice que lleva
  esa comida.

**Qué cambia:** la v14 es la v13 con la regla 18 ampliada. Si un fragmento dice qué grupos de
alimentos lleva una comida (una tabla, o el plato con sus partes), cada opción de esa comida
se arma con todos esos grupos:
- si a la receta o a los ítems les falta alguno, se suma como ítem, con un alimento o un
  grupo del catálogo;
- lo que el fragmento presenta como optativo ("se pueden incluir") no hace falta sumarlo.

No nombra ninguna patología: la pauta sigue llegando por el RAG y no se copia al prompt
(DA-41). Sin fragmentos (C4 a C7) no cambia nada.

**Dónde puede actuar,** según los fragmentos que llegan:
- **C8:** OBE p. 33, desayunos y meriendas, y el plato de almuerzo y cena.
- **C2:** DM2 p. 248, el método del plato, que incluye la fruta. MAN p. 21 lista los grupos
  del desayuno y la merienda como optativos.
- **C1 y C3:** no reciben fragmentos que digan qué lleva una comida.

**Hipótesis (antes de medir),** frente a la v13 (`t51-v13-fruta-desayuno`):
- **C8, merienda con fruta:** de 12 de 26 a más de 20 de 26.
- **C8, PA-OBE-06:** de 71,2 % a más del 85 %. Con N=10 puede no pasar la marca de DA-44.
- **El plato de C8 y C2 puede sumar la proteína que falta** (PA-OBE-05 en 63,5 % y PA-DM2-01
  en 63,5 %). La guía de OBE admite combinar en una comida vegetales con proteína y en la otra
  vegetales con hidratos, así que no es un defecto que la regla tenga que corregir.
- **C2 no suma frutos secos ni semillas en cada merienda:** MAN los presenta como optativos.
  La merienda con frutos secos de C2 queda cerca del 23 %.
- **C4 a C7 no cambian.** Ningún otro indicador se mueve más allá del ruido, con 100 % sin
  bloqueantes y la validez por aspecto igual.
- **Riesgo:** más opciones con receta y otros ítems en C2 y C8 (hoy 66 y 62 de 104), y alguna
  armada incompleta más.

### Resultado de la v14 (09/12/2026, frente a la v13)

Corrida `t51-v14-comidas-del-fragmento`, N=10, C1 a C8: 80 de 80 válidas, 100 % sin
bloqueantes, P95 10,3 s (informativo).

| Hipótesis | Resultado |
|---|---|
| C8, merienda con fruta: más de 20 de 26 | **12 de 27**. No cambia. La IA sigue eligiendo *Pan integral con queso untable y tomate* (5) y *Té con leche y galletitas de salvado con queso untable* (4) |
| C8, PA-OBE-06: más del 85 % | **64,8 %** (71,2 % antes; −23,3 a +11,3 pp). No se cumple |
| El plato de C8 y C2 puede sumar proteína | Sube dentro del ruido: PA-OBE-05 de 63,5 % a 74,1 % y PA-DM2-01 de 63,5 % a 74,1 % |
| C2 no suma frutos secos en cada merienda | Se cumple: 17,2 % en el total |
| Nada más se mueve más allá del ruido | Se cumple. Sin ningún hallazgo, 87,5 % (91,3 % antes) |

La tabla de OBE p. 33 llegó en las 10 generaciones de C8. Una regla general que pide armar la
comida con lo que dice el fragmento no le gana a la costumbre del modelo para la merienda.

**Veredicto:** la v14 no se adopta. La vigente sigue siendo la v13, y la corrida de la v13 sigue
siendo la anterior para el próximo cambio. La v14 queda publicada como versión medida, igual
que la v8.

**Qué queda para la merienda de C8:** el orden ya pone primero las meriendas completas, y la
IA no las elige. Lo que queda son cambios de diseño:
- mandar menos candidatas por comida, para que elija entre las mejores;
- una regla de la plantilla solo para la merienda, que valdría para todos los pacientes,
  aunque la merienda con fruta solo la pide OBE.

Se decide aparte.
