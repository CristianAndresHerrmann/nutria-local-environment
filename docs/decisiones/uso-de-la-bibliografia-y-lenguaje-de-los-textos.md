# Uso de la bibliografía y lenguaje de los textos (plantillas v15 y v16)

**Fecha:** 17/12/2026
**Tarea relacionada:** T83
**Decisión:** DA-66

## Contexto

En la corrida vigente (`t79-poblaciones-corpus-v3`, plantilla v13, 12 casos, N=10) la recuperación
fue `ok` en los 120 planes, con 10 fragmentos cada uno. Aun así:
- **30 de 120 planes no tienen ninguna cita.** Casi todos dan solo consejos de logística. C8, que
  tiene guía propia (OBE) y recibe 5 fragmentos de ella en todos los planes, no cita en 4 de 10.
  No es un problema de seguridad: son recomendaciones pobres.
- **54 de 120 usan lenguaje de sistema** en los dos textos que guarda la medición. Son los 43 con
  "tu objetivo registrado…" más los que dicen "registrás", "registraste", "se registra", "figura"
  o "catálogo".
- **19 de 120 le nombran la bibliografía al paciente** ("la guía recomienda…"). Las citas son traza
  interna (T50).

**Causas en la plantilla:**
- La regla 6 admite que `contextual_recommendations` dé solo recomendaciones prácticas, y ninguna
  regla pide usar los fragmentos en los textos. La 18 los pide solo para elegir las opciones.
- La regla 9 dice "es el objetivo que la persona nutricionista registró", y el modelo repite la
  palabra.

## Alternativas consideradas

- **Exigir una cita en el contrato o rechazar la propuesta sin citas.** Empuja a citar lo que no
  viene al caso y descarta propuestas que ya se pagaron.
- **Los dos cambios en una sola versión.** Ahorra una corrida, pero no permite atribuir el efecto
  (DA-44).
- **Limpiar las palabras después de generar,** como las marcas de cita (DA-59). Una marca se borra;
  una frase hay que reescribirla.

## Plantilla `plan_proposal_v15`: usar la bibliografía

Es la v13 con dos cambios en la regla 6:
- si hay un fragmento pertinente, `contextual_recommendations` incluye al menos una recomendación
  de alimentación respaldada y citada, con prioridad para la guía propia del paciente sobre las
  generales. Si ninguno es pertinente, no se cita;
- las recomendaciones solo prácticas valen únicamente sin fragmentos pertinentes.

No sale de la v14, que no se adoptó. El contrato no cambia: una propuesta sin citas es válida.

**Hipótesis (antes de medir),** frente a `t79-poblaciones-corpus-v3`:

| Indicador | Antes | Esperado |
|---|---|---|
| Planes sin citas | 30 de 120 | Menos de 10 |
| C8 sin citas | 4 de 10 | 0 o 1; la mayoría cita OBE (antes, 6 de 10) |
| C4, C6 y C12 sin citas | 5 de 10 cada uno | 2 o menos cada uno |
| C1, C2, C3, C10 y C11 sin citas | 0 | 0 |
| Citas sin respaldo en su fragmento | — | Ninguna |
| Validez, sin bloqueantes, hallazgos y pautas | — | Sin cambios más allá del ruido |
| P95 | 9,6 s | Menos de 15 s |
| Planes que nombran "la guía" | 19 de 120 | Puede subir; lo corrige la v16 |

### Resultado de la v15 (17/12/2026)

Corrida `t83-v15-bibliografia`: 12 casos, N=10, mismo corpus, consultas, modelo y razonamiento.

| Hipótesis | Resultado |
|---|---|
| Planes sin citas: menos de 10 | **3 de 120** (30 antes; propuestas con citas +14,2 a +31,1 pp, más allá del ruido) |
| C8 sin citas: 0 o 1, y la mayoría cita OBE | 0 de 10, y los 10 citan OBE |
| C4, C6 y C12 sin citas: 2 o menos cada uno | 0, 1 y 1. C9 queda en 1 |
| C1, C2, C3, C10 y C11 sin citas: 0 | Se cumple |
| Ninguna cita sin respaldo en su fragmento | **No se cumple a la letra:** 2 de 304 (ver la lectura) |
| Nada más cambia más allá del ruido | Se cumple. Válidas 120 de 120. Sin bloqueantes 119 de 120 (−4,6 a +2,3 pp): un ítem de texto libre en C9. Sin ningún hallazgo, de 94,2 % a 90,8 % (−10,5 a +3,6 pp). Lo único que pasa la marca es a favor: condimentos en almuerzo y cena de C3, de 12,5 % a 45 % |
| P95 menor a 15 s | 12,8 s |
| "La guía" puede subir | 20 de 120 (19 antes). El lenguaje de sistema sigue igual: 57 (54 antes) |

**Lectura de las 304 citas,** y de las 228 de la corrida anterior con el mismo criterio. La hizo
el asistente, y los conteos de citas de más son aproximados:
- **Dos citas con un respaldo que no alcanza:**
  - C5 #10: "para tu objetivo de mejorar la digestión, priorizá verduras frescas". El fragmento
    (MAN p. 22) recomienda las verduras, pero no las relaciona con la digestión.
  - C10 #10: cita Nutrición y embarazo p. 6, una lista para la embarazada que gana peso en
    exceso. El contexto no dice que sea el caso (regla 20).
- **Citas de más,** las que el texto no recoge: unas 28 de 304 (9 %), contra unas 71 de 228
  (31 %) antes. En dos planes, C4 #3 y C6 #3, los textos casi no dan consejos de alimentación, y
  las citas no corresponden a lo que dicen.
- **Recomendación de alimentación sin cita:** C6 #9.
- **Las condiciones se respetan.** C4 cambia el huevo del fragmento por pescado, C7 no recibe
  legumbres como sugerencia, y nadie cita el alcohol en C7 ni en C12. No hay cantidades copiadas.
- **"Obesidad" en C8,** que solo tiene el objetivo de bajar de peso: 3 de 10 planes (2 antes).
- **Códigos de fragmento en el texto:** "F1.2 y F1.3" en C9 #6, y "(F1.3–F1.5)" en un plan de la
  corrida anterior. La limpieza de marcas (DA-59) no reconoce ninguna de las dos formas.

**Veredicto: la v15 se adopta,** con las dos citas como excepción (Cristian, 17/12/2026). Cumple el objetivo con margen, cita con más precisión que la v13 y nada empeora más allá
del ruido. Reescribir la regla por 2 de 304 citas sería otra corrida, con pocas chances de llegar
a cero, y los textos los revisa la persona nutricionista antes de aprobar.

## Plantilla `plan_proposal_v16`: lenguaje de los textos

Es la v15 con dos reglas cambiadas:
- **Regla 8:** los textos no nombran el contexto, el catálogo, el registro ni la bibliografía, y no
  dicen de dónde sale la información. Lleva cuatro ejemplos de cómo sí y cómo no, uno de ellos
  contra "la guía recomienda…".
- **Regla 9:** "es el objetivo del paciente", sin "registró".

**Hipótesis (antes de medir),** frente a `t83-v15-bibliografia`, en los dos textos que guarda la
medición:

| Indicador | v15 | Esperado |
|---|---|---|
| Planes con lenguaje de sistema | 57 de 120 | 6 o menos |
| Planes que nombran "la guía" | 20 de 120 | 6 o menos |
| Planes sin citas | 3 de 120 | Menos de 10 |
| Citas sin respaldo en su fragmento | 2 de 304 | Ninguna nueva de otro tipo, y no más que en la v15 |
| Validez, sin bloqueantes, hallazgos y pautas | — | Sin cambios más allá del ruido |
| P95 | 12,8 s | Menos de 15 s |

### Resultado de la v16 (17/12/2026)

Corrida `t83-v16-lenguaje`: 12 casos, N=10, sin otros cambios.

| Hipótesis | Resultado |
|---|---|
| Lenguaje de sistema: 6 planes o menos | **0 de 120** (57 antes) |
| "La guía": 6 planes o menos | **0 de 120** (20 antes) |
| Planes sin citas: menos de 10 | 2 de 120 (C7 #9 y #10) |
| Citas sin respaldo: no más que en la v15, ni de otro tipo | 1 de 326, del mismo tipo (C10 #5) |
| Nada más cambia más allá del ruido | **Se cumple frente a la v13.** Frente a la v15 hay una marca en contra, en C3 (ver abajo). Válidas 120 de 120, 119 sin bloqueantes (un "Arroz sin TACC" de texto libre en C1), 93,3 % sin ningún hallazgo |
| P95 menor a 15 s | 11,3 s |

La medición guarda dos textos por plan. En la base están los seis, más las descripciones de las
opciones y las indicaciones de cada comida: el lenguaje de sistema pasa de 64 a 0 de 120 planes, y
"la guía", de 20 a 0.

**Condimentos en almuerzo y cena de C3** (PA-HTA-02): 45 % con la v15 y 8 % con la v16, más allá
del ruido. Es variación entre planes, no un efecto de la v16:
- Los condimentos llegan solo como ingrediente de una receta, y C3 compra la comida hecha. El
  indicador depende de cuántos planes usan recetas en esas comidas: 3 de 10 con la v13, 8 de 10
  con la v15 y 2 de 10 con la v16. Las opciones de un mismo plan no son independientes, así que
  el intervalo por opción es optimista.
- C3 se repitió con las dos plantillas, N=10 cada una (`t83-c3-v15` y `t83-c3-v16`): **31 % con la
  v15 y 29 % con la v16.**
- Frente a la v13 (12,5 %), el 8 % está dentro del ruido.

**Lectura de las 326 citas** (la hizo el asistente; los conteos de citas de más son aproximados):
- **Una con un respaldo que no alcanza:** C10 #5 repite el caso de la v15, la lista para la
  embarazada que gana peso en exceso (Nutrición y embarazo p. 6).
- **Citas de más:** unas 23 de 326 (7 %).
- **Las condiciones se respetan.** En C4, dos textos nombran el huevo para decir que se evite.
- **C8 cita OBE en 8 de 10 planes** (10 con la v15, 6 con la v13). Los otros dos citan las
  generales. "Obesidad" no aparece en ninguno (3 antes).
- **Recomendación de alimentación sin cita:** C7 #9.

**Defectos que quedan:**
- **Restos en el texto del paciente,** 3 de 120 planes (3 con la v13, 1 con la v15): "[sic]",
  "(F4.4-5; F1.3-5; F2.3)" y "Citations pertinentes.". La limpieza de marcas (DA-59) no los
  reconoce.
- **"Tratà"** en lugar de "Tratá" en 5 planes de C2 (2 con la v15).

**Veredicto: la v16 se adopta** y queda como plantilla vigente.

## Decisión

La plantilla vigente pasa a ser `plan_proposal_v16`: usa la bibliografía pertinente en las
recomendaciones contextuales, con cita, y habla al paciente sin nombrar el sistema ni la fuente.

## Consecuencias

- **Planes sin citas:** de 30 a 2 de 120. Citar sigue siendo opcional en el contrato.
- **El paciente no lee de dónde sale una recomendación.** La fuente queda en la traza
  (`ai_generation`), como define T50.
- **La corrida `t83-v16-lenguaje`** es la anterior contra la que se mide el próximo cambio, y la
  referencia de T77.
- **La v15 queda publicada,** para comparar con `AI_PLAN_TEMPLATE`.
- **Cobertura del corpus:** C4, C5, C7 y C12 citan casi solo el Manual de las GAPA, con consejos
  generales. Faltan guías de masa muscular, deporte, adolescencia y subir de peso (ya anotadas en
  `corpus-rag.md`), y de intolerancia a la lactosa y digestión. Son candidatas para el corpus v4.
