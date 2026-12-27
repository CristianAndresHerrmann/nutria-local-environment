---
name: ci-github-actions
description: Estructura de los workflows de CI y CD a staging de NutrIA, cómo agregar un paso nuevo y qué hacer cuando un check o un despliegue falla. Usar al tocar archivos dentro de .github/workflows.
---

# CI/CD con GitHub Actions — NutrIA

Cada uno de los tres repos tiene su propio `.github/workflows/ci.yml` y
`cd-staging.yml`. El único workflow compartido es el de las pruebas E2E (ver "E2E").

- `ci.yml`: `pull_request` hacia `development`/`staging`/`master`, `push` a
  `development`, `workflow_dispatch` y `workflow_call` (lo reutiliza el CD). No
  despliega nada y no usa secrets.
- `cd-staging.yml`: `push` a `staging` y `workflow_dispatch`. Corre el CI y, si pasa,
  despliega en la VM de staging (ver "CD a staging").

- `e2e.yml` (backend y frontend): `pull_request` hacia `development`/`staging`/`master` y
  `workflow_dispatch`. Solo llama al workflow del repo raíz.

`nutria-local-environment` (la raíz `nutria/`) lleva solo `e2e.yml`.

## Estructura por repo

Un solo job por repo, llamado `ci`, en `ubuntu-24.04` con `timeout-minutes: 10`.

**`nutria-backend/ci.yml`** — servicio Postgres `pgvector/pgvector:pg16` con
credenciales efímeras escritas en el workflow y `DATABASE_URL` a nivel job.
1. `npm ci`
2. `npm run lint` (oxlint)
3. `npx prisma validate` y `npx prisma generate`
4. `npx prisma migrate deploy` sobre la base vacía (las migraciones aplican desde cero)
5. `npm run seed` (corre sobre una base recién migrada, DA-24)
6. `npm test`
7. `npm audit --audit-level=high`
8. `docker build` (sin push)
9. Integración contra Postgres dentro de esa imagen (`npm run test:integration`,
   deriva y recrea solo `nutria_test` a partir de `DATABASE_URL`).

**`nutria-frontend/ci.yml`**
1. `npm ci`
2. `npm run lint` (oxlint)
3. `npm run knip` (archivos y dependencias sin uso o sin declarar)
4. `npm test`
5. `npm run build`
6. `npm audit --audit-level=high`
7. `docker build` (sin push) del target por defecto (`dev`) y del `prod` (staging)

**`nutria-ia/ci.yml`**
1. `pip install -r requirements.txt -r requirements-dev.txt`
2. `ruff check`
3. `pytest`
4. `pip-audit -r requirements.txt`
5. `docker build` (target por defecto `runtime`, sin dependencias de desarrollo)

`requirements-dev.txt` no entra en la imagen de runtime: lo instala la etapa `test`
del Dockerfile, que es la que usa el servicio `ia-test` del compose
(`npm run test:ia`).

Versiones: Node 22 y Python 3.12, las mismas que los Dockerfiles. Caché de
`npm`/`pip` vía `setup-node`/`setup-python`. Objetivo: menos de 5 minutos por
workflow. Cómo reproducir cada paso en local: sección "Integración continua" del
README de cada repo.

Oxlint solo corta la CI con las reglas en `error`: un aviso termina con código 0. En
`.oxlintrc.json`, la categoría `correctness` va en `error` (DA-74).

## E2E

`.github/workflows/e2e.yml` del repo raíz (DA-69): descarga los cuatro repos y corre
`npm run test:e2e`, el mismo compose que en local. Lo disparan los PR de backend y
frontend (`workflow_call`), un PR a `master` de la raíz y `workflow_dispatch`. Un push a la
raíz no: probaría contra `development` de los otros repos, sin la tarea en curso.

Una tarea de backend y frontend corre una sola vez, en el PR del frontend. El job `decidir`
saltea el del backend si el frontend tiene una rama con el mismo nombre y commits sin
integrar en `development`. Si el backend cambia después de esa corrida, hay que repetirla
desde el PR del frontend ("Re-run all jobs"), que toma lo último de las dos ramas.

- El repo que dispara se prueba en su commit. Los otros, en la rama con el mismo nombre si
  existe, y si no en `development`: por eso una tarea usa el mismo nombre de rama en todos
  los repos.
- Los repos siguen a `@master` de la raíz: un cambio en el workflow o en la suite tiene
  que estar en `master` de la raíz antes de que lo use un PR.
- Va en un archivo aparte de `ci.yml` porque el CD reutiliza ese, y no espera al E2E.
- El repo del frontend se llama `nutria-frontned` en GitHub: el workflow usa ese nombre.
- Si falla, la captura y la traza quedan en el artifact `resultados-e2e` por 7 días, y los
  logs de los servicios, en el step "Logs del stack".

## Reglas del workflow

- **Acciones fijadas por SHA completo con el tag en un comentario**
  (`actions/checkout@<sha40> # v7.0.1`), nunca `@latest` ni `@v7`. Para subir de
  versión, resolver el SHA del tag en la API de GitHub y actualizar los tres repos.
  Preferir una release con al menos dos semanas de publicada. Única excepción: el
  workflow de E2E del repo raíz, que es propio y se sigue por `@master`.
- Solo acciones oficiales de `actions/*`. Lo demás (docker build) va como
  `run:`.
- `permissions: contents: read` a nivel workflow y `persist-credentials: false` en
  el checkout.
- **No renombrar el job `ci`**: es el check obligatorio del ruleset.
- **No agregar filtros `paths:`/`paths-ignore:`** al trigger: un PR que no dispara
  el workflow queda bloqueado esperando un check que nunca reporta.
- No usar `pull_request_target`: los repos son públicos y ejecutaría código de un
  fork con permisos del repo.

## CD a staging

`cd-staging.yml`, mismo esqueleto en los tres repos; solo cambian el servicio y el
smoke test:

1. Job `ci`: `uses: ./.github/workflows/ci.yml`. Si falla, no se despliega.
2. Job `deploy` (`needs: ci`, `environment: staging`): instala la clave y el
   `known_hosts` desde los secrets y corre
   `ssh $STAGING_SSH_USER@$STAGING_HOST <backend|frontend|ia>`.
3. Smoke test por HTTPS con reintentos (~3 min): `/health` y `/health/ia` del backend,
   la página del frontend. La IA no tiene ruta pública: se verifica por `/health/ia`.
4. Backend e IA: step "Proveedor de IA real". Lee `ia.provider` de `/health/ia` (el
   proveedor configurado, sin llamarlo: costo cero) y falla si es `fake` o no viene
   informado. Los dos lo leen a través del backend: si cambia el contrato de
   `/health`, el CD del repo que llega primero a `staging` queda en rojo con "sin
   informar" hasta que se despliega el otro, y después se vuelve a correr.
5. Backend e IA: step "RAG disponible" (T78). Lee `ia.rag` de `/health/ia` y falla si no
   viene informado, si `enabled` no es `true`, si `database` o `model` no son `ok`, o si
   `fragments` es 0. La versión del corpus se imprime, pero no se controla.

En la VM, la clave de despliegue está en `authorized_keys` con
`restrict,command="bash …/nutria-backend/scripts/deploy-staging.sh"`: pida lo que
pida, solo corre ese script, que valida el servicio, toma un lock, deja el repo igual
a `origin/staging` y rebuildea con
`docker compose -f docker-compose.yml -f docker-compose.staging.yml`. El del backend
levanta todo el stack (el compose y Traefik viven ahí).

- `concurrency: cd-staging` sin cancelar: un despliegue a medias puede dejar la VM
  en un estado intermedio.
- Si un despliegue necesita otro comando en la VM, se agrega al script (con su
  validación), no al workflow: la clave no puede ejecutar nada más.
- Detalle operativo (variables de la VM, primer arranque, comandos): README de
  `nutria-backend`, sección "Staging".

## Protección de ramas

Ruleset por repo sobre `development`, `staging` y `master`, con bypass list vacía: bloquea
borrado y force push, exige PR (0 aprobaciones: un solo desarrollador) y exige el
check `ci` en verde (sin "require branches to be up to date"). El check solo aparece
en el buscador del ruleset después de que el workflow corrió al menos una vez.

## Secrets y variables

La CI no usa ningún secret ni variable de GitHub, y así se mantiene:

- Credenciales de Postgres y `DATABASE_URL`: efímeras, escritas en el workflow.
- `JWT_SECRET` de los tests: lo fija `vitest.config.js`.
- `VITE_API_URL`: el build no la necesita. Si se agrega, como `env:` plano (termina
  en el bundle público, no es secreta).
- Proveedor de IA: ningún test lo llama. Un test que lo necesite usa un doble, nunca
  una API key.
- Los `.env` no se versionan ni se crean en la CI; `docker build` no los lee.

Si un paso parece necesitar un secret, primero confirmar con quien inicia la sesión
si corresponde a esta etapa — no agregar secrets al workflow sin decisión explícita.

El CD usa el Environment `staging` de cada repo (restringido a la rama `staging`),
nunca secrets a nivel repo ni en `ci.yml`:

| Nombre | Tipo |
|---|---|
| `STAGING_SSH_KEY` (clave privada de despliegue) | secret |
| `STAGING_SSH_KNOWN_HOSTS` (`<IP> ssh-ed25519 …`) | secret |
| `STAGING_HOST`, `STAGING_SSH_USER`, `STAGING_DOMAIN` | variables |

En los `run:` se pasan por `env:`, no interpolados en el script. Los secrets de la
aplicación (`JWT_SECRET`, contraseñas) viven en los `.env` de la VM, no en GitHub.

## Cómo agregar un paso

1. Agregarlo en el job `ci` del `ci.yml` de ese repo únicamente.
2. Si el paso necesita una herramienta, fijar la versión explícitamente (no `latest`).
3. Documentarlo en la tabla "Integración continua" del README del repo, con el
   comando para reproducirlo en local dentro del contenedor.
4. Probarlo en un PR real antes de darlo por cerrado; no alcanza con que el YAML
   sea válido (`actionlint` ayuda, pero no lo reemplaza).

La integración contra Postgres (AUD-001) ya corre en el workflow del backend.
La carga (`npm run test:load`, T76) no corre en la CI: se lanza a mano, y sus tiempos
no serían comparables en un runner compartido.

## Cuando un check falla

1. Leer el log del step que rompió, no solo el resumen rojo.
2. Reproducir el mismo comando en local, dentro del contenedor (tabla del README),
   antes de tocar el workflow — la mayoría de las fallas son del código, no de la
   config de CI.
3. Si es una falla de infraestructura del propio workflow (servicio Postgres no
   levanta, dependencia no resuelve), revisar versión fijada y logs del servicio,
   no agregar reintentos como parche.
4. Si falla `npm audit` o `pip-audit`, actualizar la dependencia en su propia tarea
   o PR; no bajar el `--audit-level` ni sacar el paso para destrabar un merge.
5. No mergear con el check en rojo. No usar `[skip ci]` para esquivar una falla.

## Cuando un despliegue falla

1. **Falla el job `ci`:** es el mismo caso de arriba; no se desplegó nada.
2. **Falla el SSH** (`Permission denied`, `Host key verification failed`): revisar
   los secrets del Environment y la línea de `authorized_keys` en la VM. Si la VM se
   recreó, cambió su clave de host y hay que actualizar `STAGING_SSH_KNOWN_HOSTS`;
   nunca desactivar `StrictHostKeyChecking`.
3. **Falla el script o el smoke test:** entrar a la VM con la clave personal y mirar
   `dcs ps` y `dcs logs <servicio>` (alias del README de `nutria-backend`). Un
   certificado que todavía no salió se ve en `dcs logs proxy`.
4. **Falla "Proveedor de IA real":** el despliegue terminó, pero la IA corre con el
   simulado. Completar `AI_PROVIDER` (y `AI_MODEL`, la clave) en `nutria-ia/.env` de la
   VM — los `.env` no se versionan y el deploy no los pisa — y volver a desplegar
   (`workflow_dispatch`). Con "sin informar", el backend o la IA desplegados no
   tienen T74: promover a `staging` el que falte y volver a correr el CD que falló.
5. **Falla "RAG disponible":** el despliegue terminó y la generación anda, pero sin
   bibliografía. El log muestra el estado: `fragments` en 0, falta la ingesta (README de
   `nutria-backend`, "Cargar el corpus del RAG"); `database` en `unavailable`, revisar
   `RAG_DB_LECTURA_PASSWORD` y que haya corrido `postgres-setup`; `model`, `dcs logs ia`;
   `enabled` en `false`, sacar `RAG_ENABLED` del `.env` de la IA; "sin informar", promover
   a `staging` el repo que falte. Después, volver a correr el CD.
6. Corregir con un PR nuevo y volver a desplegar; no editar archivos versionados a
   mano en la VM (el siguiente despliegue los pisa con `git reset --hard`).
