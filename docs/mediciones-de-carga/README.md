# Mediciones de carga

Resultados de `npm run test:load` (k6, `carga/`): los tiempos de la ficha y de los planes con
varios usuarios a la vez. Se corre a mano, cuando se quiere comprobar la carga. Cada corrida
deja un JSON `AAAA-MM-DD-local.json`; otra del mismo día lo reemplaza. Qué cubre y por qué
está en la [estrategia de pruebas](../decisiones/estrategia-de-pruebas.md#carga-y-estrés).

## Cómo se corre

```bash
npm run test:load
```

Tarda unos 4 minutos y medio: levantar el stack, cargar los datos (unos 2 minutos) y medir 90
segundos. Conviene no correr nada pesado a la vez. Termina con error si no se cumple un umbral.

- **Datos** (ficticios, RNF-08): 100 pacientes con 1 a 20 consultas (1050) y 1 a 5 planes (300)
  en una cuenta, y 20 pacientes con 210 consultas y 60 planes en otra.
- **Primera fase (45 s):** cinco usuarios recorren el listado de pacientes, una ficha y un plan.
- **Segunda fase (45 s):** lo mismo, mientras otros tres generan planes sin parar.
- **Ficha completa:** paciente, condiciones, consultas, mediciones y planes, pedidos juntos.
  Se mide hasta que llega el último.
- **Generación:** con la IA simulada y sin RAG. Mide lo que agrega NutrIA (contexto,
  validación, escritura y el paso por `nutria-ia`), no el tiempo del proveedor.

También se comprueba que cada respuesta traiga solo datos de la cuenta y del paciente pedidos
(RNF-05), y que cada plan generado tenga su traza (RNF-11).

## Corridas

P95 de cada una. Todas cumplen los umbrales, sin requests ni verificaciones fallidas. El n, el
P50 y el máximo están en los JSON.

| Medición | 22/12/2026 | 23/12/2026 | 23/12/2026, 2 núcleos | 24/12/2026 (T78) | Umbral |
|---|---|---|---|---|---|
| Ficha completa, solo lecturas | 94 ms | 64 ms | 92 ms | 80 ms | 5 s (RNF-01) |
| Ficha completa, con generaciones a la vez | 123 ms | 66 ms | 156 ms | 68 ms | 5 s (RNF-01) |
| Listado de planes | 99 ms | 61 ms | 132 ms | 68 ms | 5 s |
| Detalle de un plan | 320 ms | 178 ms | 209 ms | 198 ms | 5 s |
| Generación con la IA simulada | 704 ms | 337 ms | 545 ms | 407 ms | 1 s |

- **RNF-01 se cumple con mucho margen,** también con planes en la ficha y mientras se generan
  otros (la parte del backend de RNF-02).
- **La generación es la que menos margen tiene,** y aun así queda por debajo de 1 s.
- **Los tiempos cambian hasta el doble entre corridas iguales.** La del 22 y la del 23 usan la
  misma configuración; lo más probable es que el 22 la máquina estuviera más ocupada. Sirven
  para ver si se cumple el umbral, no para comparar diferencias chicas.

### Con 2 núcleos, como la VM de staging

Se corrió enseguida de la del 23 sin límites, así que esas dos son las comparables. Durante la
medición, el backend, `nutria-ia` y Postgres compartieron 2 núcleos, con 5 conexiones a la base,
las que Prisma abre con 2 CPU. k6 corrió en otros núcleos. Los datos se cargaron casi todos
antes de aplicar el límite. Otra corrida igual, el 22, dio 441 ms en la generación.

El límite se puso a mano: `npm run test:load` corre siempre sin él.

## Límites

- Es la máquina de desarrollo (12 CPU y 8 GB para Docker), con el stack de desarrollo levantado
  y sin uso.
- La corrida con 2 núcleos no reemplaza la de staging (T78). La VM es ARM, con otro disco, y ahí
  además corre el staging en uso, con RAG.
- No incluye el navegador, HTTPS ni la red.
- El tiempo de la generación con el proveedor real lo mide T77.
