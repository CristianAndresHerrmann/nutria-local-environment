# Casos para medir el tiempo y probar la usabilidad

Siete pacientes ficticios (RNF-08; T95). Los usan el [protocolo de tiempos](medicion-del-tiempo.md) y la
[guía de usabilidad](guia-de-usabilidad.md).

| Casos | Para qué | Quién los ve, y cuándo |
|---|---|---|
| A1, A2 y A3 | Tiempo a mano | Los nutricionistas, antes de recibir la cuenta |
| B1, B2 y B3 | Tiempo con NutrIA | **Nadie hasta la validación final (T109)** |
| P | Primer uso | Los nutricionistas, en la sesión |

Los casos B no se cargan en staging ni se muestran antes de T109: si alguien ya los conoce, la comparación deja
de valer.

## Por qué son equivalentes

En cada par **coinciden** las condiciones, el objetivo, la cantidad de datos, los minutos y el equipamiento para
cocinar, y las comidas fuera de casa. **Cambian** la persona, los horarios, la ocupación, la actividad física y los
antecedentes. La edad y el índice de masa corporal son parecidos.

- **Par 3:** cambia el alérgeno, de frutos secos a maní. Los dos son grupos chicos del catálogo, aportan lo mismo
  (grasas saludables) y se reemplazan igual.
- **Quedaron afuera** la diabetes (T80), el embarazo (T108) y la lactosa (P-16), porque sus reglas pueden cambiar
  antes de T109.
- **No repiten pacientes** del seed ni de la demostración.

## Par 1: bajar de peso, sin condiciones

| Dato | A1 · Gabriela Sosa | B1 · Silvina Duarte |
|---|---|---|
| Edad | 45 años (nació el 12/09/1981) | 43 años (nació el 14/08/1983) |
| Con quién vive | Pareja y dos hijos | Pareja e hija |
| Motivo de consulta | Subió de peso en los últimos dos años | Le cuesta sostener los cambios |
| Objetivo | Bajar de peso | Bajar de peso |
| Peso y talla | 79 kg y 163 cm | 82 kg y 166 cm |
| Condiciones | Ninguna | Ninguna |
| Antecedentes | Padre con diabetes tipo 2. | Madre con colesterol alto. |
| Medicación | Ninguna | Ninguna |
| Actividad física | Camina 30 minutos, dos veces por semana | Bicicleta 30 minutos, dos veces por semana |
| Tabaco y alcohol | No fuma. Toma alcohol de vez en cuando | No fuma. Toma alcohol de vez en cuando |
| Horarios de comida | Desayuno 7, almuerzo 13, merienda 17, cena 21 | Desayuno 7:30, almuerzo 13:30, merienda 17:30, cena 21 |
| Cocina | Sí, hasta 30 minutos por día. Le gusta | Sí, hasta 30 minutos por día. Le gusta |
| Equipamiento | Horno, anafe y microondas | Horno, anafe y microondas |
| Dónde compra | Supermercado y verdulería | Almacén y verdulería |
| Comidas fuera de casa | Ninguna | Ninguna |
| Ocupación | Recepcionista. Consultorio cerca de la casa, de 14 a 19 h | Modista. Taller en la casa, horario flexible |

## Par 2: celiaquía, almuerza en el trabajo (el que se cronometra)

| Dato | A2 · Andrés Molina | B2 · Martín Ledesma |
|---|---|---|
| Edad | 34 años (nació el 03/10/1992) | 37 años (nació el 21/07/1989) |
| Con quién vive | Solo | Un hermano |
| Motivo de consulta | Come siempre lo mismo por miedo al gluten | Le faltan ideas para llevar al trabajo |
| Objetivo | Ordenar las comidas de la semana | Ordenar las comidas de la semana |
| Peso y talla | 71 kg y 174 cm | 74 kg y 177 cm |
| Condiciones | Celiaquía | Celiaquía |
| Antecedentes | Celiaquía diagnosticada en 2022. | Celiaquía diagnosticada en 2020. |
| Medicación | Ninguna | Ninguna |
| Actividad física | Corre dos veces por semana | Básquet dos veces por semana |
| Tabaco y alcohol | No fuma. Toma alcohol de vez en cuando | No fuma. Toma alcohol de vez en cuando |
| Horarios de comida | Desayuno 6:30, almuerzo 12:30, merienda 17, cena 21 | Desayuno 7, almuerzo 13, merienda 17:30, cena 21:30 |
| Cocina | Sí, hasta 30 minutos por día. No le gusta | Sí, hasta 30 minutos por día. No le gusta |
| Equipamiento | Horno, anafe y microondas | Horno, anafe y microondas |
| Dónde compra | Supermercado y dietética | Supermercado y dietética |
| Comidas fuera de casa | Almuerzo de lunes a viernes, en el trabajo. Tiene heladera y microondas | Almuerzo de lunes a viernes, en el trabajo. Tiene heladera y microondas |
| Ocupación | Mecánico. Taller, de 7:30 a 16:30 h | Empleado bancario. Sucursal, de 8 a 16 h |

## Par 3: hipertensión y una alergia

| Dato | A3 · Graciela Ponce | B3 · Susana Ferreyra |
|---|---|---|
| Edad | 59 años (nació el 05/11/1967) | 61 años (nació el 28/09/1965) |
| Con quién vive | Esposo | Esposo |
| Motivo de consulta | Se lo indicó el médico clínico | Se lo indicó la cardióloga |
| Objetivo | Mejorar la alimentación | Mejorar la alimentación |
| Peso y talla | 68 kg y 160 cm | 70 kg y 162 cm |
| Condiciones | Hipertensión. Alergia a los frutos secos | Hipertensión. Alergia al maní |
| Antecedentes | Hipertensión arterial desde 2018. Alergia a los frutos secos. | Hipertensión arterial desde 2016. Alergia al maní. |
| Medicación | Enalapril | Losartán |
| Actividad física | Gimnasia suave dos veces por semana | Yoga dos veces por semana |
| Tabaco y alcohol | No fuma. No toma alcohol | No fuma. No toma alcohol |
| Horarios de comida | Desayuno 8, almuerzo 12:30, merienda 17, cena 20:30 | Desayuno 8:30, almuerzo 13, merienda 17:30, cena 21 |
| Cocina | Sí, hasta 40 minutos por día. Le gusta | Sí, hasta 40 minutos por día. Le gusta |
| Equipamiento | Horno, anafe y microondas | Horno, anafe y microondas |
| Dónde compra | Verdulería y carnicería del barrio | Supermercado y verdulería |
| Comidas fuera de casa | Ninguna | Ninguna |
| Ocupación | Jubilada. En la casa | Jubilada. En la casa |

## Caso P: primer uso

| Dato | P · Daniela Ortiz |
|---|---|
| Edad | 33 años (nació el 30/08/1993) |
| Con quién vive | Pareja |
| Motivo de consulta | Saltea comidas y pica a la tarde |
| Objetivo | Ordenar las comidas |
| Peso y talla | 63 kg y 165 cm |
| Condiciones | Alergia al huevo |
| Antecedentes | Alergia al huevo desde la infancia. |
| Medicación | Ninguna |
| Actividad física | Camina 40 minutos, tres veces por semana |
| Tabaco y alcohol | No fuma. Toma alcohol de vez en cuando |
| Horarios de comida | Desayuno 8, almuerzo 13, merienda 17, cena 21 |
| Cocina | Sí, hasta 30 minutos por día. Le gusta |
| Equipamiento | Horno, anafe y microondas |
| Dónde compra | Supermercado y verdulería |
| Comidas fuera de casa | Ninguna |
| Ocupación | Traductora. Trabaja en la casa, horario flexible |

La alergia permite probar un bloqueo: al agregar huevo a una comida, el sistema no deja aprobar el plan.

## Cómo se cargan

- **Objetivo:** el texto de la tabla y su categoría. "Bajar de peso" en el par 1; "Mejorar hábitos u ordenar las
  comidas" en los demás.
- **Alergias:** sobre el grupo de alimentos. Frutos secos (A3), Maní y derivados (B3) y Huevos (P).
- **Peso, talla y motivo:** en la primera consulta, con la fecha del día.

## Comprobación

El 25/12/2026 se cargaron los siete en el stack local, con GPT-6 Luna y `plan_proposal_v17`. Los siete planes se
generaron en 8 a 14 segundos, con 3 opciones por comida y sin bloqueos ni advertencias. Con P se probó además que el
huevo bloquea la aprobación y que, al sacarlo, el plan se aprueba y se exporta. Los pacientes de esa prueba se
borraron. Si cambian las reglas o la generación, se repite antes de T109.
