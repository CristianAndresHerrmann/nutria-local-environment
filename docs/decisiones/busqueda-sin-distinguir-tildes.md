# Búsqueda y nombres de alimentos sin distinguir tildes, resueltos en el servicio

**Fecha:** 25/12/2026
**Tarea relacionada:** T105

## Contexto

Al cargar una alergia, buscar "mani" no encontraba "Maní". El profesional podía creer que el
alérgeno no estaba en el catálogo y no registrarlo. La búsqueda de alimentos se hacía en la base
con `mode: 'insensitive'` de Prisma, que ignora mayúsculas pero no tildes. El control de nombre
repetido tenía el mismo límite, así que "Kefir" podía convivir con "Kéfir".

## Alternativas consideradas

- **Extensión `unaccent` de PostgreSQL.** La base filtra y devuelve solo lo que coincide. Prisma no
  puede usarla en un `where`: hace falta SQL crudo, que duplica a mano el filtro de aislamiento
  por nutricionista.
- **Columna con el nombre normalizado.** Se consulta con Prisma y admite un índice único, pero suma
  una migración y un dato derivado que hay que mantener en cada escritura, incluido el seed.
- **Comparar en el servicio.** El repositorio trae los alimentos visibles y el servicio filtra por
  nombre normalizado. Sin migración, con el aislamiento en la misma consulta de siempre y probable
  sin base. Lee el catálogo completo en cada búsqueda.

## Decisión

Comparar en el servicio, con `src/utils/searchText.js` en `nutria-backend`. Se aplica a la búsqueda
del nutricionista y del administrador, y al nombre repetido en el alta, la edición y el pase al
común. El frontend usa el mismo criterio en Recetas y Pacientes (`src/utils/search.js`).

El catálogo tiene 233 alimentos comunes más los propios, y el listado sin filtro ya lo lee entero.

## Consecuencias

- **La ñ se compara como n:** "lasana" encuentra "lasaña", y dos alimentos que solo difieran en eso
  cuentan como repetidos. En el catálogo actual no hay ningún caso.
- **La base no respalda la parte de las tildes:** dos altas simultáneas de "Kefir" y "Kéfir" del
  mismo nutricionista pueden pasar las dos. `citext` sigue impidiendo las que solo cambian en
  mayúsculas.
- **Los repetidos que ya existían no cambian.** El administrador los puede corregir desde su panel.
- **Grupos y patologías siguen distinguiendo tildes:** son listas cortas que solo carga el
  administrador.
- Si el catálogo creciera a varios miles de alimentos, conviene pasar a la columna normalizada.
