# Límite de generaciones con IA por nutricionista

**Fecha:** 05/12/2026
**Tarea relacionada:** T73

## Contexto

Solo el login tenía límite (DA-25). En staging, la generación del plan usa la clave real
del proveedor de IA, y cada generación tiene costo. Un uso abusivo, o un error del
frontend que repita la solicitud, solo lo frenaba el tope de gasto de la clave de OpenAI.
Alcanzado ese tope, la generación se corta para todos los nutricionistas a la vez. Es el
riesgo 5 y el 13 del plan de riesgos, y hace a RNF-02.

## Alternativas consideradas

- **Límite por IP, como el login.** No necesita autenticación, pero varias nutricionistas
  detrás de la misma red comparten el cupo, y una persona sola lo esquiva cambiando de red.
- **Límite por nutricionista con el mismo `express-rate-limit` del login, en memoria.** Sin
  dependencias nuevas ni tablas. El contador se pierde al reiniciar el contenedor.
- **Contador persistido en Postgres (por ejemplo, contando las trazas `ai_generation` del
  período).** Sobrevive a los reinicios y serviría con varias instancias, pero suma una
  consulta por generación y no deja contar las solicitudes que fallan antes de dejar traza.
- **Un solo cupo para toda generación con IA.** Más simple, pero muchas generaciones de un
  tipo dejarían sin cupo a las del otro, con costos distintos.

## Decisión

- **Límite por nutricionista y por período**, con el mismo mecanismo que el login
  (`express-rate-limit`, memory store). La clave es el nutricionista del token
  (`req.nutricionistaId`), nunca un dato del cliente.
- **Generación del plan:** 20 por hora por defecto, configurable con
  `PLAN_GENERATION_RATE_LIMIT_MAX` y `PLAN_GENERATION_RATE_LIMIT_WINDOW_MS`. Una consulta
  rara vez necesita más de dos o tres propuestas, así que el valor no molesta al uso real y
  corta una ráfaga.
- **Superado el límite:** `429` con el código propio `GENERATION_RATE_LIMITED` y
  `details.retryAfterSeconds`, sin llegar al servicio de IA. El frontend avisa en cuántos
  minutos se puede volver a generar y no ofrece "Reintentar".
- El limitador va después de `validate`: un body inválido no consume cupo. Una generación
  que falla sí lo consume, porque la llamada al proveedor pudo haberse cobrado igual.
- **Un contador por tipo de generación.** La factory `createGenerationRateLimiter`
  (`nutria-backend/src/middlewares/rateLimit.js`) se reutiliza en la generación de recetas
  (T69) con sus propias variables, `RECIPE_GENERATION_RATE_LIMIT_MAX` y
  `RECIPE_GENERATION_RATE_LIMIT_WINDOW_MS`, que se agregan con esa ruta.
- **Medición:** `measure-generation` genera todo con una sola cuenta. Antes de medir se sube
  `PLAN_GENERATION_RATE_LIMIT_MAX` en el `.env` local y se reinicia el stack. No hay cuenta
  exenta. Si el script recibe el 429 igual, aborta la corrida con un mensaje que nombra la
  variable.

## Consecuencias

- El contador vive en memoria del proceso: se reinicia cada vez que se reinicia o se vuelve a
  crear el contenedor del backend, incluido cada deploy. Alcanza con la única instancia de
  staging. Con más de una instancia haría falta un store compartido (por ejemplo, Redis),
  igual que para el login (DA-25).
- No reemplaza el tope de gasto de la clave del proveedor, que sigue como último resguardo.
- Staging está congelado en la versión del 16/11 mientras lo prueban las nutricionistas
  (02/12/2026). El límite se activa en el próximo despliegue (T78), con sus variables en el
  `.env` de la VM. Sin definirlas rige el valor por defecto.
- Los tests del backend leen el mismo `.env`: con un máximo muy alto, la prueba de punta a
  punta hace esa cantidad de solicitudes.
- Trazabilidad: riesgos 5 y 13 del plan de riesgos; RNF-02; cierre del Incremento 3.
