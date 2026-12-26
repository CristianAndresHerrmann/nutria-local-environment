# Registro de decisiones del Incremento 5

Insumo del informe de avance del Incremento 5. Continúa la numeración DA de
[`registro-de-decisiones-incremento-4.md`](registro-de-decisiones-incremento-4.md)
(DA-39 a DA-72). Cada decisión tiene su fundamento completo en
[`decisiones/`](decisiones/_indice.md).

## Decisiones adoptadas en el Incremento 5

| ID | Decisión | Alternativas consideradas | Motivo y consecuencias |
|---|---|---|---|
| DA-73 | Las recetas del seed son comunes a todas las cuentas (T90). Las 45 privadas de `nutricionista@nutria.com` pasan a comunes sin cambiar su contenido: 124 para toda cuenta, también las que se creen después. *Galletas de arroz integral* pasa al catálogo común, y el seed borra el privado en las bases ya cargadas. Siguen privadas las 5 de control, el ejemplo suelto de cada cuenta del seed y el Kéfir. | Copiar las 45 a cada cuenta nueva. Dar a los nutricionistas las cuentas del seed. | Con 79 recetas, los nutricionistas evaluarían planes distintos de los que midió T77. La cuenta de las mediciones conserva las mismas 130, así que T77 sigue siendo representativa. La copia no llega a las cuentas futuras, y el seed borra los pacientes de sus propias cuentas. En `measure-generation`, la cantidad de recetas propias no se compara con las corridas anteriores. |

## Actualización de decisiones anteriores

| ID | Estado |
|---|---|
| DA-34 | Modificada por DA-73: las recetas elaboradas o con ingredientes menos habituales del seed también van como comunes. El resto no cambia: las comunes son de solo lectura y las de cada nutricionista, privadas. |
| DA-60 | Actualizada por DA-73: *Galletas de arroz integral* y las recetas propias que sumó T51 pasan a comunes. |
