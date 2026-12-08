# Despliegue a staging del Incremento 4

**Aplica:** una sola vez, en el primer pase a `staging` que trae T47 (base del corpus
del RAG y rol propio del backend, DA-55 punto 8 y DA-57), sobre la VM que ya corre una
versión anterior. Los despliegues siguientes son los de siempre (README de
`nutria-backend`, sección "Staging").

## Por qué hace falta un orden

El CD de cada repo corre `nutria-backend/scripts/deploy-staging.sh` en la VM. El script
actualiza el repo con `git reset` desde adentro de su función `main`, que bash ya leyó
entera. Así, el despliegue que trae la versión nueva del script corre todavía la
anterior.

La versión anterior no corre `postgres-setup`. Si el backend nuevo llega con ella,
arranca con su rol propio (`BACKEND_DB_USER`), que todavía no existe en Postgres, y no
se puede conectar. Desde el despliegue siguiente el script nuevo crea los roles antes
de levantar el stack.

El esquema de `nutria_rag` lo aplica `ia-rag`, que se construye con el código de
`nutria-ia` que haya en la VM. Por eso `nutria-ia` tiene que llegar antes que el
backend.

## Pasos

1. **Respaldo** (en la VM). El pase cambia el dueño de la base operativa y de sus
   objetos:
   ```bash
   mkdir -p ~/backups
   dcs exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > ~/backups/nutria-$(date +%F).dump
   ```
2. **Variables nuevas** en `~/nutria/nutria-backend/.env` de la VM, con contraseñas
   propias de staging. Van dentro de URLs: solo letras, dígitos, `-` y `_`.
   `openssl rand -hex 24` da una que sirve.
   ```
   BACKEND_DB_USER=nutria_app
   BACKEND_DB_PASSWORD=<openssl rand -hex 24>
   RAG_DB_PASSWORD=<openssl rand -hex 24>
   RAG_DB_LECTURA_PASSWORD=<openssl rand -hex 24>
   ```
   Si falta alguna, el compose corta con "definir … en .env" y el despliegue falla sin
   tocar lo que corre.
3. **`nutria-ia` a `staging`.** Esperar su CD en verde.
4. **`nutria-backend` a `staging`.** Su CD queda en rojo porque el backend no encuentra
   su rol. Es lo esperado. El stack queda sin backend hasta el paso siguiente.
5. **Volver a correr el CD del backend:** Actions → CD staging → Run workflow, en la
   rama `staging`. Ahora corre el script nuevo:
   - crea los roles y la base del corpus;
   - pasa la base operativa al rol del backend, sin borrar datos;
   - aplica el esquema y levanta el stack.

   Tiene que quedar en verde.
6. **`nutria-frontend` a `staging`,** si la iteración lo trae. Puede ir en cualquier
   momento después del paso 4.
7. **Comprobar** (en la VM):
   ```bash
   dcs ps    # todos arriba
   # nutria es del rol del backend; nutria_rag existe y es de nutria_rag
   dcs exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\l"'
   # el backend se conecta con su rol, no con el administrador
   dcs exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "select distinct usename, datname from pg_stat_activity where datname is not null"'
   ```
   Después, entrar a `https://<APP_HOST>` con una cuenta existente y ver que los datos
   siguen.

## Si algo sale mal

Ningún paso borra datos. Mientras se resuelve, se puede volver a la versión anterior:

1. Volver `staging` del backend al commit anterior.
2. Correr su CD dos veces. La primera falla, porque corre el script nuevo y el compose
   viejo no tiene `postgres-setup`. La segunda corre el script viejo y levanta el stack.

La versión anterior se conecta con el administrador. Como es superusuario, puede usar la
base aunque haya cambiado de dueño. Si hiciera falta, el respaldo del paso 1 se restaura
con `pg_restore --clean`.
