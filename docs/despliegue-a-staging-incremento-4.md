# Despliegue a staging del Incremento 4

**Aplica:** una sola vez, en el pase a `staging` que trae T47 (base del corpus del RAG y
rol propio del backend, DA-55 punto 8 y DA-57), sobre la VM que corre la versión del
16/11/2026 (backend `47b21f4`, ia `d74295f`, frontend `a4026be`). Los despliegues siguientes
son los de siempre (README de `nutria-backend`, sección "Staging").

**Estado:** desplegado el 24/12/2026 (pasos 1 a 18). Detalle en [Resultado](#resultado).

`dcs` es el alias del README. `<vm>` es el acceso SSH personal a la VM, no la clave del CD,
que solo puede correr `deploy-staging.sh`. `<dominio>` es `APP_HOST`.

## Por qué hace falta un orden

El CD de cada repo corre `nutria-backend/scripts/deploy-staging.sh` en la VM. El script
actualiza el repo con `git reset` desde adentro de su función `main`, que bash ya leyó
entera. Así, el despliegue que trae la versión nueva del script corre todavía la
anterior.

- **La versión anterior no corre `postgres-setup`.** El backend nuevo arranca con su rol
  propio (`BACKEND_DB_USER`), que todavía no existe en Postgres, y no se puede conectar.
- **El esquema de `nutria_rag` y la ingesta salen del código de `nutria-ia` que haya en la
  VM.** Por eso `nutria-ia` llega antes que el backend.
- **El CD falla si el RAG no está disponible.** La ingesta va antes de repetir el CD del
  backend. El primer CD de `nutria-ia` falla ahí aunque todo esté bien: lee el estado a
  través del backend viejo, que no lo informa.

El código llega por PR de `development` a `staging`, con "Create a merge commit". Mergear es
desplegar: los PR se pueden abrir juntos, pero se mergean de a uno, según los pasos.

## Antes de tocar nada

1. **Estado de la VM:**
   ```bash
   dcs ps; df -h /; docker system df
   ```
2. **El modelo de embeddings en ARM.** La imagen de `nutria-ia` trae
   `intfloat/multilingual-e5-small` en ONNX Runtime, y la VM es ARM. En local no se pudo
   correr: bajo QEMU, importar `onnxruntime` termina en un segmentation fault del
   emulador. Se compila en la VM, en una carpeta aparte, sin tocar el stack. La caché del
   build sirve después para el despliegue:
   ```bash
   git clone --quiet --depth 1 -b development https://github.com/CristianAndresHerrmann/nutria-ia.git ~/prueba-arm
   docker build --progress=plain --target runtime -t nutria-ia:prueba-arm ~/prueba-arm
   docker run --rm --network none nutria-ia:prueba-arm python -c '
   import platform, numpy as np
   from app.rag.embeddings import E5Embeddings, MODELO_EMBEDDINGS
   v = E5Embeddings().embed_documents(["Comer verduras todos los días."])[0]
   print(platform.machine(), MODELO_EMBEDDINGS, len(v), round(float(np.linalg.norm(v)), 4))'
   ```
   Tiene que imprimir `aarch64 intfloat/multilingual-e5-small@614241f 384 1.0`. **Un
   segmentation fault o un error de `onnxruntime` frena el pase.** Después:
   `docker image rm nutria-ia:prueba-arm; rm -rf ~/prueba-arm`.
3. **Respaldo**, verificado y copiado fuera de la VM:
   ```bash
   mkdir -p ~/backups
   dcs exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > ~/backups/nutria-antes-inc4.dump
   ls -lh ~/backups/nutria-antes-inc4.dump
   dcs exec -T postgres pg_restore --list < ~/backups/nutria-antes-inc4.dump | grep -c 'TABLE DATA'
   ```
   En la máquina local: `scp <vm>:backups/nutria-antes-inc4.dump .`
4. **Foto de lo cargado,** para comparar después del pase:
   ```bash
   dcs exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
   select n.email, n.role, n.active, n.created_at::date as alta,
     (select count(*) from patient p where p.nutritionist_id = n.id) as pacientes,
     (select max(p.created_at)::date from patient p where p.nutritionist_id = n.id) as ultimo_paciente,
     (select count(*) from plan p where p.nutritionist_id = n.id) as planes,
     (select count(*) from recipe r where r.nutritionist_id = n.id) as recetas,
     (select count(*) from food f where f.nutritionist_id = n.id) as alimentos
   from nutritionist n order by n.created_at;
   SQL
   ```
   El seed borra y recrea los pacientes, los planes y las recetas de
   `nutricionista@nutria.com` y `nutricionista2@nutria.com`. **Si alguien cargó algo ahí,
   se decide qué conservar antes de seguir.**

## Preparar

5. **Variables nuevas** en `~/nutria/nutria-backend/.env`, con contraseñas propias de
   staging. Van dentro de URLs: solo letras, dígitos, `-` y `_`.
   ```bash
   cp ~/nutria/nutria-backend/.env ~/backups/backend.env.antes-inc4
   cat >> ~/nutria/nutria-backend/.env <<EOT

   BACKEND_DB_USER=nutria_app
   BACKEND_DB_PASSWORD=$(openssl rand -hex 24)
   RAG_DB_PASSWORD=$(openssl rand -hex 24)
   RAG_DB_LECTURA_PASSWORD=$(openssl rand -hex 24)
   EOT
   grep -cE '^(BACKEND_DB_USER|BACKEND_DB_PASSWORD|RAG_DB_PASSWORD|RAG_DB_LECTURA_PASSWORD)=.+' ~/nutria/nutria-backend/.env   # 4
   ```
   El compose arma con ellas `RAG_DATABASE_URL` y `RAG_INGEST_DATABASE_URL`: no se cargan a
   mano. Si falta alguna, el compose corta con "definir … en .env".
6. **`nutria-ia/.env`:** proveedor real, y sin `RAG_ENABLED=false` ni una plantilla fijada.
   ```bash
   grep -E '^(AI_PROVIDER|AI_MODEL|AI_REASONING_LEVEL|AI_PROVIDER_TIMEOUT_SECONDS|AI_PLAN_TEMPLATE|RAG_ENABLED)=' ~/nutria/nutria-ia/.env
   ```
   Se espera `openai`, `gpt-6-luna`, `low` y `25`. `AI_PLAN_TEMPLATE` y `RAG_ENABLED`,
   vacías o ausentes.
7. **Documentos del corpus,** desde `nutria/` en la máquina local. Solo el texto procesado de
   las 21 guías (1,5 MB), no los PDF:
   ```bash
   ssh <vm> 'mkdir -p ~/nutria/datos-rag/corpus-v4'
   scp -r datos-rag/corpus-v4/procesado <vm>:nutria/datos-rag/corpus-v4/
   ssh <vm> 'ls ~/nutria/datos-rag/corpus-v4/procesado/documentos | wc -l'   # 21
   ```

## Desplegar

8. **Mergear el PR de `nutria-ia` a `staging`.** El CD despliega y queda en rojo en "RAG
   disponible", con "sin informar". Es lo esperado. Un rojo en otro step no lo es.
9. **Mergear el PR de `nutria-backend` a `staging`.** Su CD queda en rojo en "Smoke test",
   porque el backend no encuentra su rol. Es lo esperado. Staging queda sin backend hasta
   el paso 11.
10. **Roles, esquema e ingesta** (en la VM):
    ```bash
    dcs run --rm postgres-setup
    dcs run --build --rm ia-rag python -m app.rag.esquema
    dcs run --rm -v ~/nutria/datos-rag:/datos-rag:ro ia-rag python -m app.rag.ingesta
    ```
    La última tiene que terminar con `Ingesta de corpus-v4: 21 documentos y 1773 fragmentos`.
    Tarda unos 11 minutos en la VM y no muestra avance mientras vectoriza. Escribe todo en una
    transacción al final: si se corta, se repite.
    `postgres-setup` pasa la base operativa al rol del backend, sin borrar datos.
11. **Repetir los CD:** Actions → CD staging → Run workflow, en la rama `staging`. Primero
    el de `nutria-backend` y después el de `nutria-ia`. Los dos tienen que quedar en verde.
12. **Mergear el PR de `nutria-frontend` a `staging`.** CD en verde.

## Comprobar

13. **En la VM:**
    ```bash
    dcs ps    # todos arriba
    curl -s https://api.<dominio>/health/ia    # openai, corpus-v4, 1773 fragmentos
    dcs exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
    select migration_name, finished_at is not null as aplicada from _prisma_migrations where migration_name >= '202612' order by 1;
    select datname, pg_get_userbyid(datdba) as duenio from pg_database where datname not like 'template%';
    SQL
    dcs exec -T backend node -e 'const p=require("./src/lib/prisma");p.$queryRawUnsafe("select current_user::text as rol").then(console.log).finally(()=>p.$disconnect())'
    ```
    Se esperan 7 migraciones aplicadas; la base operativa, de `nutria_app`; `nutria_rag`, de
    `nutria_rag`; y el rol del backend, `nutria_app`. La consulta del paso 4 tiene que
    dar lo mismo que antes.
14. **Seed,** con lo del paso 4 resuelto: `dcs run --rm backend npm run seed`. Trae el
    catálogo, las reglas y las recetas del incremento.
15. **Recorrido por HTTPS desde las pantallas,** con una cuenta de prueba: crearla como
    administrador, cargar un paciente ficticio, generar, editar, proponer una receta, aprobar,
    exportar y crear un plan desde el aprobado. Después:
    ```bash
    dcs exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
    select g.type, g.provider, g.model, g.template_version, g.retrieval_status, g.duration_ms, count(c.id) as citas
    from ai_generation g left join plan_citation c on c.ai_generation_id = g.id
    group by g.id order by g.generated_at desc limit 5;
    SQL
    ```
    La del plan tiene que tener `openai`, `ok` y al menos una cita. Desactivar la cuenta de
    prueba al terminar.

## Medir

Después del paso 14 y antes de avisar a la nutricionista. Las dos mediciones van por separado,
con staging sin uso.

16. **Generación** (T77): C1 a C12, N=10, unos 25 minutos y US$ 0,40. Sube el límite de
    generaciones mientras dura. `nohup` la mantiene si se corta el SSH:
    ```bash
    cp ~/nutria/nutria-backend/.env ~/backups/backend.env.antes-medir
    sed -i '/^PLAN_GENERATION_RATE_LIMIT_MAX=/d' ~/nutria/nutria-backend/.env
    echo 'PLAN_GENERATION_RATE_LIMIT_MAX=200' >> ~/nutria/nutria-backend/.env
    dcs up -d --no-deps backend
    until dcs exec -T backend node -e 'fetch("http://localhost:3000/health").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))'; do sleep 2; done
    mkdir -p ~/mediciones && chmod 777 ~/mediciones
    nohup docker compose -f ~/nutria/nutria-backend/docker-compose.yml -f ~/nutria/nutria-backend/docker-compose.staging.yml \
      run --rm --no-deps -T -v ~/mediciones:/app/mediciones backend \
      node scripts/measure-generation.js --n 10 --label t78-staging --out /app/mediciones > ~/mediciones/t78.log 2>&1 < /dev/null &
    tail -f ~/mediciones/t78.log
    ```
    Al terminar, volver el límite y borrar los planes de la medición con el seed:
    ```bash
    cp ~/backups/backend.env.antes-medir ~/nutria/nutria-backend/.env
    dcs up -d --no-deps backend && dcs run --rm backend npm run seed
    ```
17. **Carga** (T76): el stack aislado de `carga/`, con la IA simulada y su propia base. No toca
    los datos de staging. Desde `nutria/` en la máquina local y después en la VM:
    ```bash
    scp -r carga <vm>:nutria/ && ssh <vm> 'mkdir -p ~/nutria/e2e ~/nutria/docs/mediciones-de-carga && chmod 777 ~/nutria/docs/mediciones-de-carga' && scp e2e/docker-compose.yml <vm>:nutria/e2e/
    ```
    ```bash
    chmod -R a+rX ~/nutria/carga    # scp desde Windows los deja sin lectura para el usuario de k6
    cd ~/nutria && docker compose -f carga/docker-compose.yml up --build --attach k6 --abort-on-container-exit --exit-code-from k6
    docker compose -f carga/docker-compose.yml down --volumes
    ```
18. **Traer los JSON** (en la máquina local): `scp '<vm>:mediciones/*.json' docs/mediciones-de-generacion/`,
    y el de `~/nutria/docs/mediciones-de-carga/` como `AAAA-MM-DD-staging.json`, para no pisar el local.

Variables opcionales del incremento, en el `.env` del backend: `PLAN_GENERATION_RATE_LIMIT_MAX`
y `RECIPE_GENERATION_RATE_LIMIT_MAX` (20 por hora si faltan).

## Si algo sale mal

**Hasta el paso 7** no cambió nada de lo que corre.

**Entre los pasos 8 y 12,** lo más simple es corregir y repetir el paso: los comandos del 10 y
los CD se pueden correr las veces que haga falta.

**Volver a la versión anterior exige restaurar el respaldo.** La migración
`agrega_objetivos_multiples_y_estado_fisiologico` copia `patient.goal_category` a la columna
nueva y elimina la vieja, que el backend anterior lee. Se pierde lo cargado después del
respaldo.

1. PR de revert del merge a `staging` en los repos que se hayan mergeado (el ruleset bloquea
   el force push). Los CD pueden quedar en rojo hasta el paso 3.
2. En la VM, recrear la base operativa y restaurar:
   ```bash
   dcs stop backend
   dcs exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d postgres -c "drop database \"$POSTGRES_DB\" with (force)" -c "create database \"$POSTGRES_DB\""'
   dcs exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --exit-on-error' < ~/backups/nutria-antes-inc4.dump
   ```
3. Correr el CD del backend hasta que quede en verde. La primera corrida puede fallar: usa el
   script nuevo, y el compose viejo no tiene `postgres-setup`.

La base `nutria_rag` puede quedar: la versión anterior no la usa.

## Resultado

**24/12/2026.** Pasos 1 a 18 hechos, con los tres CD en verde.

| Qué | Resultado |
|---|---|
| Commits en `staging` | backend `035bac9`, ia `875dd43`, frontend `94f8e24` |
| Modelo de embeddings en ARM | `aarch64 intfloat/multilingual-e5-small@614241f 384 1.0` |
| Respaldo | 163 KB y 22 tablas. Copiado fuera de la VM y leído con `pg_restore --list` |
| Ingesta | 21 documentos y 1.773 fragmentos de `corpus-v4`, en 636 s |
| `/health/ia` | `openai`, `gpt-6-luna`, `corpus-v4`, 1.773 fragmentos, base y modelo `ok` |
| Migraciones | las 7 aplicadas |
| Dueños de las bases | `nutria` de `nutria_app`, `nutria_rag` de `nutria_rag` |
| Rol del backend | `nutria_app` |
| Datos | iguales antes y después: 11 pacientes, 2 planes, 46 recetas y 1 alimento en la primera cuenta de demo; 2 pacientes y 1 receta en la segunda |
| Seed | 233 alimentos, 50 reglas y 79 recetas comunes; 15 y 2 pacientes en las cuentas de demo |
| Recorrido por pantallas | hecho por el responsable del proyecto con una paciente ficticia del seed, sin fallas. La generación: `plan_proposal_v17`, recuperación `ok`, 3 citas, 11,8 s |
| Generación | 120 de 120 válidas y sin bloqueantes, P95 de 12,4 s ([detalle](mediciones-de-generacion/README.md#24122026--t78-medición-en-staging)) |
| Carga | todos los umbrales, sin fallas ([detalle](mediciones-de-carga/README.md#en-staging-t78)) |

- **Los rojos esperados aparecieron donde decía la guía:** el primer CD de `nutria-ia` en "RAG
  disponible" y el primero del backend en "Smoke test". Al repetirlos pasaron completos.
- **Las cuentas de demo no tenían nada que conservar.** Desde el seed del 17/11 solo se habían
  agregado 2 planes, de prueba. Las nutricionistas no tienen cuenta propia en staging.

- **k6 no pudo leer los scripts** en el primer intento: `scp` desde Windows los deja sin lectura para
  otros usuarios. El paso 17 ya incluye el `chmod`.
- **Seed repetido después de medir,** para borrar los planes de la medición y del recorrido.
