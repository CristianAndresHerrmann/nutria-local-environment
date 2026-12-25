# Guía de las pruebas de usabilidad

Para quien conduce la prueba (T95). Se usa dos veces con cada nutricionista: en el **primer uso**, al recibir la
cuenta (T90), y en la **validación final** (T109).

Trazabilidad: Plan de Proyecto 2.2 y 5.6; RNF-04; riesgos 12 y 20.

## Antes de la sesión

- [ ] Anotar la versión etiquetada de staging y ensayar en ella todas las tareas.
- [ ] Tener creada la cuenta de esa persona. No usar las del seed, que borra sus pacientes cada vez que corre.
- [ ] Imprimir [`hoja-de-la-sesion.docx`](hoja-de-la-sesion.docx) y una [planilla](#planilla-de-la-sesión) por
      persona.
- [ ] Confirmar que haya internet y una computadora. Mejor si es la que usa para trabajar.

## Orden de la sesión

Presencial, de a una persona.

1. **Tiempos a mano.** Recibir la hoja y revisarla. Si falta el tiempo cronometrado, la cuenta no se entrega
   hasta tenerlo o anotar el motivo en [`medicion-del-tiempo.md`](medicion-del-tiempo.md#tiempos-a-mano).
2. **Presentación.** Qué es NutrIA y para qué sirve, sin recorrer las pantallas.
3. **Primer uso.** Las seis tareas, sin ayuda.
4. **Preguntas finales.**
5. **Video y demostración del sistema.** Acá se responden las dudas que quedaron.
6. **Entrega de la cuenta,** con el recordatorio de cargar solo pacientes ficticios (RNF-08).

El video va después del uso a propósito. Si la persona ve antes los pasos, la prueba mide si los recuerda y no si
las pantallas se entienden. Si por algún motivo se muestra antes, se anota en la planilla.

**Para abrir la prueba, decir:**

> "Estamos probando el sistema, no a vos. Si algo no se entiende, es un problema de la pantalla. Contame en voz alta
> qué estás buscando y qué esperás que pase. Voy a tomar notas y a tratar de no ayudarte, pero podés pedirme ayuda o
> parar cuando quieras."

Se graba solo si acepta, y la grabación no va al repo.

## Tareas

Van escritas como objetivos, sin nombrar botones: decir el nombre del botón es dar la respuesta. En el primer uso
se hacen con el caso P de [`casos.md`](casos.md#caso-p-primer-uso).

| N.º | Tarea | Está completa cuando | Tema del Plan 5.6 |
|---|---|---|---|
| 1 | Entrar al sistema | Ve su pantalla de inicio | Claridad |
| 2 | Cargar a la paciente, con su alergia y su primera consulta | Están guardados la ficha, la alergia al huevo, el peso y la talla | Carga de información |
| 3 | Pedir una propuesta de plan | Ve la propuesta, y puede decir que la hizo la IA y que falta su revisión | Generación |
| 4 | Revisarla y cambiar algo a su criterio | El cambio quedó guardado | Generación |
| 5 | Agregar huevo a una comida, contar qué pasó y resolverlo | Explica con sus palabras que hay un bloqueo por la alergia, y lo saca | Validación |
| 6 | Dejar el plan listo para la paciente | El plan está aprobado y el PDF, abierto | Generación y claridad |

## Qué se observa

**En cada tarea:**

- **Resultado:** *sola*, *con ayuda* o *no la terminó*.
- **Tiempo,** desde que termina de leer la tarea.
- **Dudas y errores:** dónde se detuvo, qué tocó primero y qué esperaba encontrar.
- **Frases textuales.** Sirven más que una interpretación.

**Cuándo ayudar:** si lo pide o si lleva unos dos minutos sin avanzar. Primero, preguntar "¿qué estás buscando?".
Si sigue sin avanzar, dar la pista más chica posible y anotarla: la tarea pasa a *con ayuda*.

**Atención especial, sin preguntarlo antes:**

- ¿Distingue un bloqueo de una advertencia?
- ¿Revisa la propuesta o la aprueba tal como viene?
- ¿Entiende que un plan aprobado ya no se edita?
- ¿Qué datos de la ficha saltea, y cuáles busca y no encuentra?

**Gravedad de cada problema** (la misma de T98):

| Gravedad | Cuándo |
|---|---|
| **Impide** | No puede terminar la tarea sin ayuda |
| **Confunde** | La termina, pero se equivoca, duda o entiende otra cosa |
| **Estético** | Le molesta, pero no la frena |

## Preguntas finales

Se le da la página 3 de la hoja recién ahora, porque la pregunta 6 anticipa el bloqueo. La completa sin que nadie
mire. Del 1 (nada de acuerdo) al 5 (muy de acuerdo):

| N.º | Afirmación | Tema |
|---|---|---|
| 1 | Entendí qué hacer en cada pantalla | Claridad |
| 2 | Los textos y los avisos usan palabras claras para mí | Claridad |
| 3 | Cargar los datos de la paciente fue fácil | Carga de información |
| 4 | Los datos que pide la ficha son los que uso en mi consulta | Carga de información |
| 5 | Entendí qué parte propuso la IA y qué parte decido yo | Generación |
| 6 | Entendí por qué el sistema no dejaba aprobar el plan y cómo resolverlo | Validación |
| 7 | NutrIA me ahorraría tiempo | Utilidad |
| 8 | Lo usaría con mis pacientes | Utilidad |

Después, conversando:

1. ¿Qué fue lo más difícil o confuso?
2. ¿Qué te faltó para usarlo en tu consulta? ¿Qué sacarías?
3. ¿Le entregarías este plan a un paciente? ¿Qué le cambiarías antes?
4. ¿En qué parte de tu trabajo te ayudaría más? ¿Y en cuál no lo usarías?

Las dudas clínicas o de criterio nutricional que surjan van a
[`preguntas-para-la-nutricionista.md`](../preguntas-para-la-nutricionista.md).

## Cuándo se cumple RNF-04

RNF-04 pide usabilidad "validada con al menos 3 nutricionistas", sin decir qué alcanza. Se cumple si, **en la
validación final**:

1. las tres personas completan las tareas 2 a 6 *solas*; y
2. no queda abierto ningún problema que *impida* terminar una tarea.

El primer uso no decide: sirve para encontrar qué corregir en T98. Los puntajes del 1 al 5 se informan uno por uno,
pero tampoco deciden, porque con tres personas un promedio dice poco. Si participan menos de tres, queda como
limitación (riesgo 6).

## En la validación final (T109)

- Las tareas son las mismas, con los casos B1, B2 y B3, que también miden el
  [tiempo](medicion-del-tiempo.md). Hay que armar la hoja con esos casos.
- La tarea 5 y las preguntas van **fuera del reloj**, después de exportar el último plan. Como ese plan ya está
  aprobado, la tarea 5 se hace sobre un plan nuevo creado a partir de él, con el alérgeno de B3 (maní).
- Mientras corre el reloj no se le pide que piense en voz alta, porque la demora.
- Comparar con el primer uso: qué problemas se resolvieron, cuáles siguen y cuáles son nuevos.

## Planilla de la sesión

Una por persona y por sesión. Se completa en el momento, y después se copia en [Registro](#registro).

| Dato | |
|---|---|
| Quién (N1, N2 o N3) y fecha | |
| Primer uso o validación final | |
| Versión de staging | |
| Computadora o celular, y navegador | |
| Qué vio antes de NutrIA (reunión, video, versión anterior) | |
| ¿Usa otro programa para armar planes? ¿Cuál? | |

| Tarea | Resultado | Minutos | Dudas, errores y ayuda dada | Frases textuales |
|---|---|---|---|---|
| 1. Entrar | | | | |
| 2. Cargar a la paciente | | | | |
| 3. Pedir la propuesta | | | | |
| 4. Revisar y cambiar | | | | |
| 5. Agregar huevo y resolver | | | | |
| 6. Dejarlo listo | | | | |

## Registro

Sin nombres: N1, N2 y N3 son los mismos que en la medición del tiempo. Las hojas en papel y las grabaciones quedan
fuera del repo.

**Sesiones**

| Quién | Sesión | Fecha | Versión | Dispositivo | Qué vio antes | Tareas *solas* | *Con ayuda* | *Sin terminar* | Puntajes (1 a 8) |
|---|---|---|---|---|---|---|---|---|---|
| N1 | Primer uso | _pendiente_ | | | | | | | |
| N2 | Primer uso | _pendiente_ | | | | | | | |
| N3 | Primer uso | _pendiente_ | | | | | | | |

**Observaciones**

Cada una con su destino: una card que ya existe, una nueva, una mejora futura o descartada con el motivo. Las de
usabilidad se corrigen en T98; las clínicas o de criterio van a T65.

| N.º | Quién y fecha | Versión | Tarea o pantalla | Qué pasó | Gravedad | Destino |
|---|---|---|---|---|---|---|
| | | | | | | |

**Lo que hagan después por su cuenta** también se anota acá, con la fecha y la versión en que lo contaron.
