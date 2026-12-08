# Rol propio del backend en Postgres, sin superusuario

**Fecha:** 08/12/2026
**Tarea relacionada:** T47

## Contexto

DA-55 (punto 8) separó el corpus del RAG en la base `nutria_rag`, en el mismo Postgres que
la base operativa. El backend no se conecta a ella, y la base revoca `CONNECT` a `PUBLIC`.
T47 pide probarlo: el rol del backend no puede conectarse a la base del corpus.

Hasta T47 el backend se conectaba con `POSTGRES_USER`. En la imagen oficial de Postgres ese
rol es el superusuario con el que se inicializa el volumen, y un superusuario se saltea
todos los controles de permisos, `CONNECT` incluido. Con el backend como superusuario, la
separación existía solo en la configuración: nada en Postgres le impedía conectarse a
`nutria_rag`, o leer y reescribir el corpus.

## Alternativas consideradas

- **Rol propio del backend, sin superusuario.** El script de bases y roles crea el rol y le
  pasa la base operativa y sus objetos. Postgres hace cumplir el aislamiento, y además baja
  lo que puede hacer un backend comprometido: no puede crear roles, tocar otras bases ni
  leer archivos del servidor. En contra, suma dos variables al `.env` (también en la VM) y
  un paso que pasa la propiedad de los objetos de los volúmenes existentes.
- **El backend sigue como superusuario, con una regla `reject` en `pg_hba.conf`** para ese
  rol en `nutria_rag`. No cambia credenciales. En contra:
  - `pg_hba.conf` vive en el volumen y hay que editarlo con un script aparte;
  - el script de bases necesita entrar a `nutria_rag` como superusuario para crear la
    extensión, así que tendría que conectarse por socket dentro del contenedor y no desde
    un servicio `tools`;
  - el backend seguiría pudiendo todo lo demás.
- **Dejarlo como está,** con la separación solo por configuración, y una card aparte. No
  cumple la prueba de T47.

## Decisión

El backend se conecta con un rol propio, `BACKEND_DB_USER` (por ejemplo `nutria_app`):

- sin `SUPERUSER` ni `CREATEROLE`, y con `CREATEDB`, que necesitan la base sombra de
  `prisma migrate dev` y `nutria_test`;
- dueño de la base operativa, de su esquema `public` y de sus objetos.

`POSTGRES_USER` queda como administrador: solo lo usan `postgres-setup` (el script
`nutria-backend/postgres/bases-y-roles.sql`), `psql` y pgAdmin. El script es idempotente.
En un volumen existente pasa a ese rol la base, el esquema `public` y las tablas,
secuencias, tipos y funciones del backend, sin borrar datos. `REASSIGN OWNED` no sirve,
porque el administrador también es dueño de los objetos del sistema. Los objetos de una
extensión (`citext`) quedan del administrador. La CI corre el mismo script y usa el mismo
rol.

## Consecuencias

- `scripts/database-isolation.int.test.js` prueba que el rol de `DATABASE_URL` no es
  superusuario y que Postgres le niega la conexión a `nutria_rag`. Si alguien vuelve a
  apuntar el backend al administrador, la prueba falla.
- **`.env` de cada entorno:** suma `BACKEND_DB_USER` y `BACKEND_DB_PASSWORD`. En staging
  hay que agregarlas antes del despliegue que trae este cambio. El compose corta si
  faltan.
- **Comandos de la raíz:** `npm run up` y los `db:*` corren antes `postgres-setup`, así el
  rol existe antes de que el backend se conecte. El despliegue a staging lo corre antes de
  cada `up`.
- **`prisma migrate reset`** recrea solo el esquema `public`, no la base: el `REVOKE
  CONNECT` y el dueño de la base se conservan.
- **Actualiza DA-03:** el superusuario del contenedor deja de ser el rol de la aplicación.
- **Trazabilidad:** IA2 DA-03 y DA-13; DA-55 (punto 8); RNF-05, RNF-07; riesgos 15 y 18
  del Plan.
