# Las recetas del seed son comunes a todas las cuentas

**Fecha:** 26/12/2026
**Tarea relacionada:** T90
**Decisión:** DA-73. Modifica DA-34 ([recetas-comunes.md](recetas-comunes.md))

## Contexto

Una cuenta creada desde el panel ve solo las 79 recetas comunes. `nutricionista@nutria.com`, la
cuenta donde se mide la generación, ve 130: suma 45 recetas privadas del seed, 5 de control y un
ejemplo suelto. Las 45 eran privadas por ser elaboradas o llevar ingredientes menos habituales, y
para probar el aislamiento.

Los nutricionistas van a evaluar los planes con una cuenta propia. Con menos recetas candidatas,
evaluarían planes distintos de los que midió T77.

## Alternativas consideradas

- **Copiar las 45 a cada cuenta nueva.** Cada nutricionista podría editarlas. Duplica datos y no
  llega a las cuentas que se creen después, el mismo motivo que la descartó en DA-34.
- **Dar a los nutricionistas las cuentas del seed.** Sin cambios de código, pero compartirían los
  pacientes, y el seed los borra cada vez que corre.
- **Pasar las 45 a comunes.**

## Decisión

Las 45 pasan a comunes, sin cambios en su contenido: toda cuenta ve 124, también las que se creen
después. *Galletas de arroz integral*, que usan dos de ellas, pasa al catálogo común, porque una
receta común no admite ingredientes privados.

Siguen privadas las 5 recetas de control, el ejemplo suelto de cada cuenta del seed y el Kéfir. Las
de control llevan a propósito un alimento alcanzado por una regla: no son para uso real, y con ellas
se prueba el aislamiento entre cuentas.

**Bases ya cargadas.** El seed crea el alimento común y borra el privado de sus dos cuentas al final,
cuando ya reemplazó sus pacientes, planes y recetas y nada lo referencia. Se prefirió a promoverlo
con el mismo id porque también resuelve el caso en que el común ya existe. No toca otras cuentas.

## Consecuencias

- **T77 sigue siendo representativa.** `nutricionista@nutria.com` conserva las mismas 130 recetas y
  los mismos alimentos. Una cuenta nueva genera con las 124 comunes, sin las de control.
- **Cambia una columna de la medición.** `measure-generation` cuenta como propias las recetas y los
  alimentos privados de la cuenta, y ahora son 6 recetas en lugar de 51. Esa columna no se compara con
  las corridas anteriores; lo que recibe la IA no cambia.
- **El evaluador de pautas exige el alimento** en el catálogo, como los demás. Antes era una
  excepción, porque otra cuenta no lo veía.
- **Dos de las 45 llegan a una regla `moderate`:** *Pastel de papa con carne magra* (aceitunas, en
  hipertensión) y *Panqueques de avena sin TACC y manzana* (celiaquía). Se ofrecen y advierten, como ya
  hacía una común con avena sin TACC. Ninguna lleva sal, azúcar, dulces, caldo ni fiambres.
- Un nutricionista no puede editar ni ocultar una común. La puede duplicar y adaptar (DA-34).
- Las recetas que cargue cada nutricionista siguen siendo privadas (RNF-05).
- Las 45 siguen con origen V, sin revisión de una nutricionista.
