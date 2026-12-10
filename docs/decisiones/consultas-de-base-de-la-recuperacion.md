# Consultas de base y de restricciones en la recuperación del RAG (`consulta_v2`)

**Fecha:** 09/12/2026
**Tarea relacionada:** T79

## Contexto

La prueba manual del 09/12/2026 con una paciente ficticia de la base local (65 años, bajo peso,
objetivo con categoría `other`, un rechazo y una intolerancia) terminó con `consulta_v1`, ninguna
consulta y `retrieval_status = empty`. `consulta_v1` solo consultaba con las patologías del
catálogo y con `lose_weight` (DA-55, punto 4). Un paciente sin ninguna de las dos quedaba sin
bibliografía: en la medición de T51 eran C4 a C7, la mitad de los casos. Además:

- las alergias, intolerancias y rechazos no consultaban nada;
- con patología, cada consulta traía un solo fragmento general (`k_general = 1`), y la GAPA
  p. 27 (lácteos, legumbres e integrales, pescado, aceite) no llegó en ninguna de 74 propuestas.

## Alternativas consideradas

- **Consultas generales solo para quien no tiene patología ni objetivo con guía**, como
  proponía la card. Deja a los pacientes con patología sin las pautas generales, que la GAPA
  pone para toda la población.
- **Sumar las consultas generales al intercalado común.** Con patología, las consultas de su
  guía y las generales compiten por los 10 lugares, y las generales quedan afuera o desplazan a
  la guía propia.
- **Un tope global de consultas.** No hace falta con topes por tipo: la recuperación P95 pasa de
  80 a 142 ms con las consultas nuevas, lejos de los 3 s de `RAG_TIMEOUT_SECONDS`.
- **Consultar las restricciones con las observaciones** ("tolera sin lactosa"). Son texto libre
  del profesional (RNF-07): no entran.

## Decisión

- `consulta_v2` arma, en este orden:
  1. las patologías (3 consultas cada una, como `consulta_v1`);
  2. el objetivo con guía (`lose_weight`);
  3. una consulta por cada alergia, intolerancia o rechazo, con el nombre de catálogo del
     alimento o grupo, solo en los documentos generales (a lo sumo 3, `MAX_RESTRICCIONES`);
  4. las 4 **consultas de base**, para todo paciente y solo en los generales: qué priorizar, los
     grupos de la p. 27 de la GAPA, qué limitar y cómo distribuir las comidas.
  Las preferencias no consultan. La lista nunca está vacía.
- El recuperador une aparte las consultas de base, con un cupo propio
  (`Parametros.cupo_base = 5`): primero intercala por puesto las del paciente hasta
  `total − cupo_base`, y después completa con las de base. Sin consultas del paciente, las de
  base ocupan los 10 lugares. `k_general` pasa de 1 a 0: lo general llega por el cupo.
- La calibración suma el grupo `GEN` (un paciente sin datos, contra PA-GEN-01 a 11) y el
  barrido del cupo (`None`, 0, 3, 4, 5).

No agrega ninguna regla clínica.

## Consecuencias

- **Calibración** (10/12/2026, `mediciones-de-recuperacion/2026-12-10-t79-consulta-v2.json`):
  el recall DM2 y OBE sigue en 13 de 13, y las pautas GEN quedan cubiertas en DM2 (10 de 11),
  OBE (10 de 11) y GEN (11 de 11). Los fragmentos útiles de DM2 y OBE bajan de 13 a 10: es el
  costo de cubrir la GAPA p. 27.
- **Corrida** `t79-consulta-v2` (09/12/2026, N=10, 8 casos, frente a la v13): recuperación `ok`
  en 80 de 80 (40 antes) y propuestas con citas de 34 a 64 de 80. C5, C6 y C7 pasan de 0 a 8, 6
  y 9 de 10, más allá del ruido. C4 llega a 3 de 10. Ningún indicador de validez cambia más
  allá del ruido.
- Una patología del catálogo que no está en `ALCANCES_POR_PATOLOGIA` sigue buscando en todo el
  corpus, y las que pasan de la quinta se descartan sin aviso. Queda como card propuesta.
- Las observaciones de las condiciones siguen sin viajar: "Lácteos" excluye todo el grupo
  aunque la persona tolere los sin lactosa. Queda como card propuesta (alimentos o grupos más
  finos en el catálogo).
