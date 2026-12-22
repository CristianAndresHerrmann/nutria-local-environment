# Generación de recetas con IA (RF-39)

**Fecha:** 22/12/2026
**Tarea relacionada:** T69 (DA-70)

## Contexto

DA-38 pasó RF-39 al Incremento 4. Hasta acá, el profesional solo podía sumar al borrador
recetas que ya existían en el catálogo. RF-39 pide proponer una receta, editarla,
incorporarla al plan actual y, si se quiere, guardarla en el catálogo.

T37 y T41 dejaron resueltos el catálogo permitido, los códigos cortos, el motor de reglas y
la traza. Había que decidir si la receta usa el RAG, desde dónde se pide, qué contexto viaja,
de qué cuelga la generación (T32 lo dejó pendiente) y cuándo se guarda la receta.

## Alternativas consideradas

- **RAG.** Recuperar fragmentos también para la receta. Una receta no tiene textos con
  afirmaciones clínicas ni citas (DA-55), así que los fragmentos no tendrían dónde citarse.
- **Dónde se pide.** También desde la ficha del paciente o desde Recetas. RF-39 habla del plan
  actual, y sin plan no hay comida ni borrador donde incorporarla.
- **Contexto.** Solo el paciente, sin nada del plan. La IA podría repetir una receta que el
  borrador ya tiene.
- **Cuándo se crea la receta.** Al generarla. Cada propuesta descartada dejaría una receta que
  nadie eligió.
- **Método que el paciente no puede usar.** Aceptarlo con una advertencia. El backend ya filtra
  por equipamiento las recetas que ofrece (DA-48), así que se lo trata igual que un código
  inventado.

## Decisión

**La receta se pide desde el borrador, sin RAG, y se guarda recién cuando el profesional la
incorpora.**

- **Contexto que viaja a la IA**, con el filtro de datos identificatorios de siempre (RNF-07):

| De | Qué |
|---|---|
| Paciente | Alimentos permitidos, condiciones (tipo y nombre), cocina, comidas fuera de casa y categorías del objetivo |
| Plan | La comida pedida y los nombres de las recetas del último borrador guardado |

- **Métodos de cocción.** El backend calcula los permitidos: solo "sin cocción" si el paciente
  no cocina, y si no, los que admite su equipamiento.
- **Salida.** Nombre, preparación, método, tiempo de referencia (DA-50), tipos de comida e
  ingredientes con cantidades en medidas caseras. Un código que no se envió, un ingrediente
  repetido o un método no permitido invalidan la propuesta.
- **Validación.** Condiciones directas, reglas por patología y tipo de comida (R-06). La
  composición no se evalúa, porque es de la opción completa. No agrega ninguna regla clínica.
- **La generación cuelga del plan** (`plan_id`), también si falla, porque el borrador ya existe.
- **Dos pasos.** `POST /patients/:id/plans/:planId/recipes/generate` propone y guarda solo la
  traza. `POST /patients/:id/plans/:planId/recipes` revalida lo editado y crea la receta. Con un
  bloqueo responde 409 y no guarda nada.
- **Dónde entra.** Se pide por comida, y la receta incorporada es una opción nueva de esa comida.
  El profesional puede sumarle ítems, como a cualquier otra.
- **Cómo queda guardada.** Privada del nutricionista del token, con `origin = ai_generated` y
  fuera del catálogo. "Guardar también en mi catálogo" la deja disponible.
- **Límite propio.** 20 por hora por nutricionista, aparte del de los planes (DA-53).

## Consecuencias

- Un plan puede tener varias generaciones. Las consultas de "la generación del plan" filtran
  por `type = plan`. Sin ese filtro, una receta reemplazaría la traza y la línea base de las
  modificaciones (DA-62).
- El borrador acepta una receta fuera del catálogo solo si se generó para ese plan.
- Si el profesional incorpora la receta y después cancela la edición del plan, la receta queda
  guardada, privada y no disponible. No se ofrece en el selector ni en otras generaciones.
- La IA conoce las recetas del último borrador guardado, no los cambios sin guardar.
- `nutria-ia` se despliega antes que el backend: con el servicio anterior, proponer una receta
  falla, y el resto sigue igual.

## Verificación

El 22/12/2026, con GPT-6 Luna, sobre un borrador nuevo del caso C1 de T41 (celiaquía, ficticio)
y por la pantalla:

- Propuso "Guiso de arroz con abadejo y zapallito", sin gluten, en hornalla y 30 minutos. No
  repite ninguna de las seis recetas del borrador.
- Se cambió una cantidad, se incorporó y se guardó el borrador, sin hallazgos. La receta quedó
  privada, `ai_generated` y fuera del catálogo.
- La llamada al proveedor tardó 2,9 s, con 8.281 tokens de entrada y 238 de salida.
- **A revisar por el profesional:** el paciente no tiene heladera en la oficina. La receta indica
  refrigerar hasta salir y recalentar, pero no avisa del tiempo sin frío.

Es un solo caso: comprueba el flujo, no mide la calidad de las recetas.
