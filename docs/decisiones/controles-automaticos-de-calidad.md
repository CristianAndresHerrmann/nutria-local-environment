# Controles automáticos de calidad del código

**Fecha:** 27/12/2026
**Tarea relacionada:** T103

## Contexto

DA-24 dejó al backend sin lint hasta que hiciera falta. Desde entonces creció, y la mayor
parte del código se escribe con asistentes de IA, que tienden a dejar código, opciones y
comentarios de más (riesgo 14). La revisión de una sola persona no alcanza para verlo todo.

El frontend sí tenía lint en la CI, pero casi no podía fallar: oxlint informa sus reglas por
defecto como avisos y termina bien. Solo `react/rules-of-hooks` cortaba la CI.

## Alternativas consideradas

- **ESLint en el backend.** Tiene más reglas. En contra: otra herramienta y otra
  configuración para lo mismo que ya hace oxlint en el frontend.
- **Fallar ante cualquier aviso (`--deny-warnings`).** Más estricto. En contra: el frontend
  tiene tres avisos de `only-export-components`, que solo afectan a la recarga en desarrollo,
  y corregirlos sería un refactor.
- **Sumar las reglas de Vitest al backend.** Daban 118 avisos sobre pruebas que andan bien.
- **Knip también para los exports sin uso, y en el backend.** Queda para cuando haga falta: el
  frontend casi no tiene código muerto, y el backend no se midió.

## Decisión

- **oxlint en el backend**, con la misma versión que el frontend y como paso de la CI.
- **En los dos repos, la categoría `correctness` es error.** En el backend se suma
  `no-undef`, que detecta nombres mal escritos en caminos sin prueba. Se apaga
  `no-invalid-fetch-options`, que solo daba falsos positivos.
- **knip en la CI del frontend**, solo para archivos y dependencias sin uso o sin declarar.
- **`nutria-ia` no cambia:** `ruff check` ya cortaba la CI.
- **Plantilla de PR** en los tres repos, que pide decir qué se quitó o simplificó.
- **Reglas de código simple** en `AGENTS.md`, con lo propio de cada repo en su skill.

## Consecuencias

- Los tres repos se revisan igual en local y en la CI: `npm run lint:backend`,
  `lint:frontend` y `lint:ia`.
- Una excepción a una regla se escribe en la línea o en la configuración, con su motivo.
- Los comentarios viejos se limpian solo en los archivos que toca cada tarea. Los bloques
  `@openapi` no cuentan: son la fuente de Swagger.
- Las reglas de código simple y la plantilla dependen de quien revisa: ninguna herramienta las
  controla.
- GitHub toma la plantilla de la rama por defecto (`development`): aparece en los PR que se
  abran después de integrar T103.
