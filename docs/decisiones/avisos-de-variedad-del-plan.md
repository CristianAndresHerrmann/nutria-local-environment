# Avisos de variedad del plan: repeticiones y mínimo de opciones

**Fecha:** 23/12/2026
**Tarea relacionada:** T84

## Contexto

El plan ofrece opciones intercambiables por comida (RF-34). La plantilla de la IA pide no repetir
recetas (DA-45), pero no lo garantiza, y el motor no lo detectaba. En `t79-poblaciones-corpus-v3`
(120 planes) llegaron sin aviso 3 planes con la misma receta en el desayuno y en la merienda, 2 con
alguna comida de una sola opción y 1 con dos opciones idénticas, una en el almuerzo y otra en la cena.

La entrevista no se hizo: si repetir entre desayuno y merienda es aceptable (P-09) y cuántas opciones
se esperan como mínimo (P-10) siguen sin respuesta. Como antecedente, la nutricionista arma variantes
de un mismo plato, por ejemplo una milanesa de carne magra o de pollo con el mismo acompañamiento, y
no limita la cantidad.

## Alternativas consideradas

- **Rechazar la propuesta o bloquear la aprobación.** Descartado en DA-45: es un costo alto por algo
  que no es un riesgo clínico.
- **Avisar solo entre desayuno y merienda,** lo que pregunta P-09. No cubre la opción idéntica entre
  almuerzo y cena, ni una receta repetida entre esas dos comidas (1 plan en T83).
- **Mínimo de 2 opciones.** Avisa muy poco (0 de 120 planes en T86), pero 2 no alcanzan para alternar
  durante la semana.
- **Mínimo de 4.** Habría avisado en 116 de los 120 planes de T86.
- **Mínimo de 3 sin cambiar la plantilla.** Habría avisado en 73 de 120: un aviso tan frecuente deja
  de leerse.
- **Un hallazgo general, sin columna nueva.** Se vería arriba de todo y no en la comida que lo causa.

## Decisión

1. **Tres advertencias en el motor,** con origen V: receta repetida (R-07), opción idéntica (R-08) y
   comida con menos de 3 opciones (R-09). Las fichas están en
   [`reglas-clinicas.md`](../reglas-clinicas.md). No bloquean, y valen igual para la IA y para la
   edición manual.
2. **La repetición se avisa entre cualquier par de opciones del plan,** en la segunda aparición y con
   la ubicación de la primera. Una opción con recetas no pasa por R-08, para no avisar dos veces lo mismo.
3. **Una variante no es una opción idéntica:** alcanza con que cambie un ítem.
4. **`finding.meal_id`:** una comida sin opciones no tiene opción a la que apuntar.
5. **Plantilla `plan_proposal_v17`:** la v16 con al menos 3 opciones por comida, que pueden ser
   variantes de un plato, y sin opciones iguales. El contrato no cambia. El 3 está en dos lugares, la
   plantilla y `MIN_OPTIONS_PER_MEAL`: si cambia uno, cambia el otro.

## Medición de la v17

Corrida `t84-v17-minimo-de-opciones`: 12 casos, N=10, frente a `t86-consulta-v5`, sin otros cambios en
la generación. Los criterios se fijaron antes de medir.

| Criterio | T86 (v16) | T84 (v17) | |
|---|---|---|---|
| Al menos 95 % de las comidas con 3 opciones | 233 de 480 (48,5 %) | **480 de 480** | Cumple |
| Recetas repetidas no empeoran | 6 de 120 planes | 2 de 120 (los dos de C5) | Cumple |
| Armadas incompletas no empeoran | 5,7 % | 5,3 % | Cumple |
| Bloqueantes no empeoran | 0 | 0 | Cumple |
| P95 menor a 15 s | 11,6 s | 12,3 s | Cumple |

- 476 comidas tienen 3 opciones y 4 tienen 4: la IA propone el mínimo.
- **En contra, por caso:** en C7, los desayunos con lácteos bajan de 92,3 % a 60 %, más allá del ruido.
  En el total, de 66 % a 62 %, dentro del ruido. Se repitió C7 para separar la plantilla de la variación
  entre planes (abajo): la baja es de la v17.
- Opciones con receta: de 86,9 % a 92,1 %. En C3, de 47 % a 75 %, y con eso los condimentos en almuerzo
  y cena suben de 16 % a 50 %. Es el indicador que ya variaba entre corridas en T83 (DA-66).
- El costo por generación casi no cambia: US$ 0,0033.

### C7, repetido

30 planes nuevos con cada plantilla, generados a la vez. Las 10 generaciones de C7 que mostraron la baja no
se suman. La diferencia se prueba por plan, porque las opciones de un mismo desayuno no son independientes.

| Desayuno de C7 | v16 | v17 | Diferencia (IC 95 %) |
|---|---|---|---|
| Opciones con lácteos | 72 de 76 (94,7 %) | 67 de 90 (74,4 %) | −12 a −28 puntos (p < 0,001) |
| Opciones con lácteos por plan | 2,40 | 2,23 | −0,47 a +0,13 (p = 0,39) |
| Planes sin ninguna opción con lácteos | 0 de 30 | 0 de 30 | — |

- **No es variación entre planes:** la proporción baja con la v17. El 60 % de la primera corrida la exageraba.
- **La cantidad de opciones con lácteos por plan no cambia de forma clara.** La v16 daba 2,5 opciones por
  desayuno y la v17 da 3, y parte de las que tiene ahora llevan huevo en lugar de lácteo: "Pan de salvado con
  huevo revuelto y tomate" pasa de 1 a 14 de 30 planes.
- **No incumple ninguna regla:** la composición del desayuno acepta un lácteo u otra proteína (DA-29), y
  PA-GEN-11 es descriptivo. Ninguno de los 60 planes tuvo bloqueantes.
- Por eso no cambia el veredicto. Si la nutricionista pide un lácteo en cada opción, se corrige la composición
  esperada y la plantilla.

**Veredicto:** se adopta.

## Consecuencias

- **"Sin ningún hallazgo" no es comparable con las corridas anteriores,** que no contaban estos avisos.
  La v17 da 110 de 120. T86 había dado 109, y recalculado con las reglas nuevas da 36.
- Un borrador anterior suma los avisos al abrirlo. Un plan aprobado conserva los suyos.
- Si un acompañamiento se carga como receta aparte ("Puré"), usarlo en dos opciones avisa. Hoy no hay
  ninguna en el catálogo común, y la aclaración está en P-09.
- El proveedor simulado arma el almuerzo y la cena con las mismas opciones, así que en desarrollo y en
  el E2E sus borradores muestran estos avisos. No bloquean.
- Cuando la nutricionista responda P-09 y P-10, las reglas pasan a origen E o se corrigen (T65).
- Completa DA-26, DA-30 y DA-45; actualiza DA-12 (plantilla vigente) y DA-38 (corrida de referencia).
