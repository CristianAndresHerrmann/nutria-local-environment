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

## Generación de recetas (T69)

- **Orden.** El mismo de los pasos: `nutria-ia` antes que el backend, y el frontend al final.
  Con el servicio de IA anterior, proponer una receta falla; el resto sigue igual.
- **Variables opcionales** en el `.env` del backend, por defecto 20 por hora:
  `RECIPE_GENERATION_RATE_LIMIT_MAX` y `RECIPE_GENERATION_RATE_LIMIT_WINDOW_MS`.
- **Migración.** `agrega_generacion_de_recetas` se aplica sola al arrancar el backend.

## Si algo sale mal

Ningún paso borra datos. Mientras se resuelve, se puede volver a la versión anterior:

1. Volver `staging` del backend al commit anterior.
2. Correr su CD dos veces. La primera falla, porque corre el script nuevo y el compose
   viejo no tiene `postgres-setup`. La segunda corre el script viejo y levanta el stack.

La versión anterior se conecta con el administrador. Como es superusuario, puede usar la
base aunque haya cambiado de dueño. Si hiciera falta, el respaldo del paso 1 se restaura
con `pg_restore --clean`.

## Antes del pase que trae T48: el modelo de embeddings en ARM

**Pendiente.** Desde T48, la imagen de `nutria-ia` trae el modelo de embeddings
(`intfloat/multilingual-e5-small` en ONNX Runtime). La VM es ARM. El build para
`linux/arm64` anda (`docker buildx`, 942 MB), pero en local no se pudo correr el modelo:
bajo la emulación QEMU de Docker Desktop, importar `onnxruntime` termina en un
segmentation fault del emulador. Falta comprobarlo en ARM real antes del despliegue de
T78.

La prueba no toca el stack: copia la imagen a la VM y la corre en un contenedor suelto,
sin base, sin red hacia otros servicios y sin reemplazar nada de lo que corre. Se puede
hacer mientras staging sigue congelado.

1. **Construir la imagen arm64** (en local, desde `nutria/`, con la rama de T48 o con
   `development` después del merge). Si ya está `nutria-ia:t48-arm64`, saltear:
   ```bash
   docker buildx build --platform linux/arm64 --target runtime -t nutria-ia:t48-arm64 --load nutria-ia
   ```
2. **Lugar en la VM.** La imagen ocupa unos 940 MB:
   ```bash
   ssh <vm> 'df -h / && docker system df'
   ```
   `<vm>` es el acceso SSH personal a la VM, no la clave del CD, que solo puede correr
   `deploy-staging.sh`.
3. **Copiar la imagen** (en local; con gzip viaja bastante menos que 940 MB):
   ```bash
   docker save nutria-ia:t48-arm64 | gzip | ssh <vm> 'gunzip | docker load'
   ```
4. **Vectorizar un texto en la VM:**
   ```bash
   ssh <vm> 'docker run --rm --network none nutria-ia:t48-arm64 python -c "
   import platform, numpy as np
   from app.rag.embeddings import E5Embeddings, MODELO_EMBEDDINGS
   v = E5Embeddings().embed_documents([\"Comer verduras todos los días.\"])[0]
   print(platform.machine(), MODELO_EMBEDDINGS, len(v), round(float(np.linalg.norm(v)), 4))"'
   ```
   Tiene que imprimir
   `aarch64 intfloat/multilingual-e5-small@614241f 384 1.0`, en segundos. Un
   segmentation fault o un error de `onnxruntime` es el problema que esta prueba busca, y
   frena T78 hasta resolverlo.
5. **Borrar la imagen de la VM:**
   ```bash
   ssh <vm> 'docker image rm nutria-ia:t48-arm64'
   ```

Con el resultado anotado (en la card de T78 o acá), esta sección se puede reemplazar por
el resultado.
