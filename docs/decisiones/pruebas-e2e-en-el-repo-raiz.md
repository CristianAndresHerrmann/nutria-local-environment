# Pruebas E2E en el repo raíz, con su propio stack

**Fecha:** 22/12/2026
**Tarea relacionada:** T75

## Contexto

DA-24 definió las pruebas de extremo a extremo con Playwright, pero no se habían
implementado. T75 las necesita para cubrir los flujos esenciales: entrar, cargar la ficha
de un paciente, crear una receta, y generar, corregir, aprobar y exportar un plan. DA-24 las ubicaba en `nutria-frontend/e2e/`, con servicios
bajo un *profile* del compose del backend y una base `nutria_e2e` en el Postgres de
desarrollo.

Dos cosas complican ese diseño. La prueba necesita los tres repos juntos y cada uno
tiene su propia CI. Y el compose del backend no se puede evaluar sin los `.env`, que no
se versionan y en la CI no existen.

## Alternativas consideradas

**Dónde viven y dónde corren**

- **En `nutria-frontend`, con su CI.** No suma workflows compartidos. En contra: la suite
  no es solo del frontend, y un cambio del backend que la rompe se ve recién en el
  próximo PR del frontend.
- **En el repo raíz, corriendo solo en su CI.** Es el lugar que ya reúne los comandos y la
  documentación de los tres repos. En contra: un PR del frontend o del backend no la
  dispara, así que una rotura se vería después del merge.
- **En el repo raíz, con un workflow reutilizable** que los repos llaman en sus PR. Una sola
  definición, y corre antes de mergear. En contra: los repos dependen de un archivo de
  otro repo.

**Stack**

- **Un *profile* en el compose del backend y una base en el mismo Postgres** (DA-24). Reusa
  lo que hay. En contra: exige los `.env`, y suma una base y permisos que mantener en el
  Postgres de desarrollo.
- **Un compose propio, con su Postgres en memoria.** No comparte nada con desarrollo y es
  idéntico en local y en la CI. En contra: es otro archivo que hay que actualizar si
  cambia cómo arranca un servicio.

## Decisión

Las pruebas viven en `e2e/`, en el repo raíz, con `e2e/docker-compose.yml`. El workflow
`.github/workflows/e2e.yml` del repo raíz es reutilizable, y lo llaman `nutria-frontend` y
`nutria-backend` en sus PR.

- **Aislamiento.** Proyecto `nutria-e2e`, sin puertos del host y sin leer ningún `.env`.
  Postgres en memoria: cada corrida migra desde cero y carga el seed. La red es interna:
  ningún contenedor sale a internet, así que ninguna prueba puede llamar a un proveedor
  real. El servicio de IA corre siempre con el simulado y sin RAG.
- **Frontend.** Se prueba la imagen `prod`, el build estático con nginx de staging.
- **Datos.** Los catálogos y la cuenta salen del seed. Cada prueba crea su paciente
  ficticio por la API, así corren en paralelo y sin depender del orden. Lo que se prueba
  va siempre por la pantalla.
- **Versiones en la CI.** El repo que dispara se prueba en el commit del PR. Los otros, en
  la rama con el mismo nombre si existe, y si no en `development`. Una tarea que toca
  varios repos se prueba junta antes de mergear.
- **Disparadores.** Los PR de `nutria-frontend`, `nutria-backend` y la raíz, y a mano. Un
  push a `master` de la raíz no: correría contra `development` de los otros repos, donde la
  tarea todavía no está.
- **Una corrida por tarea.** Si la tarea toca backend y frontend, corre solo en el PR del
  frontend, con las dos ramas: es el que depende del otro. El del backend la saltea si
  la rama del frontend tiene commits sin integrar.
- **Sin reintentos.** Una prueba inestable tiene que verse.

## Consecuencias

- Es la segunda excepción a "un solo compose", junto con `docker-compose.staging.yml`. Si
  cambia una variable obligatoria o el arranque de un servicio, hay que actualizar también
  `e2e/docker-compose.yml`.
- Los repos siguen a `master` del repo raíz, sin SHA fijo: un cambio en la suite rige para
  todos en su próximo PR. Es la única excepción a fijar por SHA, y vale porque es un repo
  propio y el workflow no usa secrets.
- Un commit del backend posterior a la corrida del frontend no se prueba solo: hay que
  repetirla desde el PR del frontend. Es el costo de correr una vez, porque un repo no puede
  disparar el workflow de otro sin un secret.
- El check obligatorio sigue siendo `ci`. El E2E corre en un workflow aparte, así el
  despliegue a staging, que reutiliza `ci.yml`, no lo espera.
- `nutria-ia` no lo llama: su contrato con el backend ya tiene pruebas en los dos repos.
- El bloqueo del escenario de generación sale del ítem de texto libre que agrega siempre el
  proveedor simulado. La prueba lo ubica por su etiqueta, no por su texto. Si el simulado
  deja de agregarlo, la prueba falla y hay que provocar el bloqueo de otra forma.
- No prueba Traefik ni HTTPS, que son infraestructura.
