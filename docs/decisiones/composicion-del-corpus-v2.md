# Composición del corpus v2: guías oficiales por alcance, con páginas y condiciones de uso

**Fecha:** 07/12/2026
**Tarea relacionada:** T46

## Contexto

DA-55 (T45) definió cómo usa el RAG el corpus y dejó para T46 su composición: qué
documentos entran, con qué alcance para el filtro, qué páginas y con qué condiciones de uso.

El punto de partida es el paquete del 27/10/2026 (`datos-rag/corpus-v1/`): 30 referencias
inventariadas y un corpus inicial de 8 documentos (05, 06, 07, 08, 12, 23, 25 y 26), con
1.266 fragmentos. Tenía tres problemas:

- **Faltaban las fuentes que ya usa el proyecto.** La GAPA y su Manual estaban en
  `02_fuentes_por_revisar`, igual que HTA, CEL y ALG. La GAPA es la fuente de DA-29, DA-32,
  DA-52 y DA-54. Las cinco son las fuentes de las pautas de T57 y de la matriz de T55.
  Entonces el RAG no podía recuperar ninguna de ellas, y DA-55 dejó HTA y CEL bajo el
  umbral.
- **Había tres documentos que no son guías oficiales:** el consenso ADA/EASD 2026 (23) y dos
  revisiones sistemáticas, sobre DASH (25) y sobre la dieta mediterránea (26). Están en
  inglés y son de otra jurisdicción, que es lo que DA-41 ya había descartado para las
  pautas.
- **Las condiciones de uso de las fuentes argentinas estaban "por comprobar",** y no había
  páginas ni alcance definidos por documento.

La card pide además evaluar la versión extensa de la GPC de Obesidad (T57) y revisar si
alguna fuente de `02_fuentes_por_revisar` hace falta para T55 o T57.

En la revisión de la composición, Cristian pidió no limitar el corpus a las tres patologías
del catálogo: la nutricionista va a atender a pacientes con problemas cardiovasculares,
renales o respiratorios, y también a personas mayores y a embarazadas. Después pidió
cubrir la diabetes tipo 1, el hígado graso y la dislipemia sin esperar a la entrevista con
la nutricionista.

## Alternativas consideradas

- **Mantener el corpus inicial y sumar las fuentes argentinas.**
  - A favor: no se pierde nada.
  - En contra: el corpus mezcla guías oficiales con artículos de otra jurisdicción, y la
    card pide "solo bibliografía general y guías oficiales". Las revisiones sistemáticas
    traen tamaños de efecto, no pautas, y un consenso europeo-estadounidense compite con la
    GPC nacional en las consultas de diabetes.
- **Mantener solo el consenso ADA/EASD,** que es una guía de sociedades científicas, y sacar
  los dos artículos.
  - A favor: conserva una referencia de diabetes reciente.
  - En contra: sigue siendo de otra jurisdicción, y la GPC DM2 2019 del Ministerio está
    vigente (verificado el 07/12/2026).
- **Incorporar la GPC de Obesidad extensa entera.**
  - A favor: es la guía completa.
  - En contra:
    - sus recomendaciones de alimentación (R8 a R10) son las mismas que trae la breve;
    - su capítulo de planes de alimentación es un anexo de evidencia (GRADE), que DA-55
      excluye;
    - no tiene el plato ni los grupos de la GAPA;
    - 42 páginas no tienen texto, y el resto tiene la fuente desplazada, así que exigiría OCR
      revisado a mano sin sumar pautas.
- **Incorporarla solo con las páginas de alimentación.**
  - Las únicas páginas propias son las del Anexo 4, y su contenido es evidencia narrativa,
    no pautas, así que la alternativa queda vacía.
- **Sumar guías de otros países** (Uruguay 2022, Brasil).
  - La GAPA cubre lo mismo para la población argentina, y la de Brasil no se pudo obtener.
- **Limitar el corpus a las patologías del catálogo** (celiaquía, diabetes, hipertensión).
  - A favor: es lo que piden la card y los casos del Plan, y es lo único que T49 puede
    medir.
  - En contra: un paciente con otra patología no recibe nada específico. El administrador
    puede crear patologías nuevas, y DA-55 ya prevé que una patología desconocida busque en
    todo el corpus.
- **Sumar guías de otras patologías con su propio alcance** (cardiovascular, renal,
  respiratoria).
  - A favor: el filtro por alcance hace que no compitan con las guías de las demás
    patologías, y quedan disponibles cuando el administrador cree la patología.
  - En contra: el motor no tiene reglas para ellas, ni hay pautas para medir su
    recuperación.
- **Sumar las guías de poblaciones** (personas mayores, embarazo y lactancia) ahora.
  - A favor: quedan listas.
  - En contra: ningún dato del paciente dispara su consulta. No hay campo de embarazo ni de
    lactancia, y la edad no se usa para consultar. Cargadas así, solo aparecerían en las
    búsquedas en todo el corpus y competirían sin que nadie las pida.
- **Sumar todo `02_fuentes_por_revisar`.**
  - Entrarían también embarazo y personas mayores (con el problema anterior), las guías de
    otra jurisdicción y los recetarios, que alimentan el catálogo y no son pautas.
- **Admitir guías de sociedades científicas cuando no hay guía oficial:** la de la Sociedad
  Argentina de Hepatología para el hígado graso, o los posicionamientos de ISSN y de ACSM,
  AND y DC para deportistas.
  - A favor: cubren patologías y objetivos frecuentes que el Ministerio no trata.
  - En contra: rompen el criterio de guías oficiales de la card. En nutrición deportiva,
    además, el criterio depende mucho del perfil de cada nutricionista.
- **Admitir la guía oficial de otro país cuando no hay guía argentina sobre el tema:** la
  de dislipemias del MSP de Uruguay (2024).
  - A favor: es oficial, reciente, de la región, con alimentos rioplatenses, y tiene un
    capítulo de alimentación graduado. Ninguna guía argentina trae pautas de alimentación
    para la dislipemia.
  - En contra: es de otra jurisdicción, que DA-41 había descartado para las pautas, y su
    portal declara la información como pública, sin una licencia abierta.
- **Para la diabetes tipo 1, usar la guía oficial más cercana:** la Res. MSAL 58/2003 (su
  capítulo de tipo 1 es de infancia y adolescencia) o la del MINSAL de Chile (2013,
  derechos reservados).
  - En contra: ninguna está vigente para adultos ni tiene condiciones que cubran el uso.
- **Condiciones de uso de las fuentes argentinas que no declaran nada** (GAPA, MAN, HTA, CEL
  y ALG):
  - dejarlas fuera hasta conseguir una autorización expresa;
  - registrar el régimen del sitio que las publica. Los términos de argentina.gob.ar
    licencian todos sus contenidos bajo CC BY 4.0 "excepto cuando se declare lo contrario".

## Decisión

**El corpus v2 son 13 documentos, todos de organismos oficiales, con 469 de sus 1.675
páginas.**

| Alcance | Documentos |
|---|---|
| `general` | GAPA 2016 y su Manual 2018 (Res. 693/2019), FAO/OMS *Dietas saludables sostenibles* 2020, OMS hidratos 2023, OMS grasas 2023 |
| `diabetes` | GPC DM2 2019 |
| `hipertension` | GPC HTA, versión breve 2026 |
| `celiaquia` | GPC de enfermedad celíaca 2016 y guía ANMAT de menú libre de gluten, 2.ª ed. 2023 |
| `lose_weight` | GPC de Obesidad, versión breve 2023 |
| `cardiovascular` | GPC nacional de prevención cardiovascular 2021 y guía nacional de dislipemias del MSP de Uruguay 2024 |
| `renal` | Guía nacional de manejo de la ERC en adultos en el primer nivel, versión 2022 |

- **Alcances.** Una tabla del servicio de IA traduce las patologías del catálogo y
  `goal_category` a estos alcances. Las patologías cardiovascular y renal todavía no están
  en el catálogo. Cuando el administrador las cree, la tabla suma su nombre, y mientras
  tanto la búsqueda en todo el corpus de DA-55 ya las alcanza.
- **`diabetes` es solo tipo 2.**
  - La GPC DM2 excluye de forma expresa la diabetes tipo 1, la LADA y la gestacional
    (p. 11), y no se encontró una GPC nacional de diabetes tipo 1 para adultos.
  - La prediabetes sí está cubierta (R5, p. 21) y se mapea a `diabetes` cuando el
    administrador la cree.
  - La tipo 1 no tiene fuente que cumpla los criterios. Se mapea solo a `general`, para
    que no recupere la GPC DM2. Separar `Diabetes` en tipo 1 y tipo 2 en el catálogo, y
    decidir a cuál se le aplican las reglas de diabetes, es un cambio de `nutria-backend`
    en T80.
- **Dislipemia: entra la guía de Uruguay,** con alcance `cardiovascular` y solo su capítulo
  de alimentación (5 páginas). El criterio 5 suma una excepción: si ninguna guía oficial
  argentina trae pautas de alimentación para una patología, entra la guía oficial del
  ministerio de salud de un país de la región. Cristian aprobó la excepción, y el registro
  de las condiciones como información pública, el 07/12/2026.
- **Hígado graso: no entra ningún documento,** pero se cubre. La única guía argentina es
  la de la Sociedad Argentina de Hepatología, y su pauta de alimentación (dieta saludable,
  descenso de peso, sin alcohol) ya está en la GAPA y en OBE. La patología se mapea a
  `general`, y OBE llega por `goal_category` cuando el objetivo es bajar de peso.
- **Objetivos sin guía oficial** (deportista, aumentar de peso): no se suman
  posicionamientos de sociedades científicas (Cristian, 07/12/2026). Los objetivos nuevos van
  en la misma tarea que las poblaciones.
- **Respiratorias: no entran.** Se evaluaron la GPC de EPOC (MSAL, 2017) y la de asma leve
  (MSAL, 2022), y ninguna tiene pautas de alimentación. Un paciente con esas patologías
  recibe las pautas generales.
- **Personas mayores, embarazo y lactancia: no entran todavía.**
  - Primero el paciente tiene que registrar el dato al darse de alta y al editarse: el
    estado de embarazo o lactancia con su período, y la franja de edad, calculada con
    `birthDate`.
  - Además, la consulta del RAG tiene que usar ese dato.
  - Es T79, con cambios en los tres repos. Las fuentes candidatas quedan
    listadas en el inventario.

- **Salen** las fuentes 23, 25 y 26. Quedan en el inventario con su motivo y como pregunta
  para T65.
- **La GPC de Obesidad extensa** se evaluó con el PDF oficial descargado y no entra.
- **Las páginas que entran** son las de pautas y recomendaciones. Quedan fuera portadas,
  índices, bibliografía, anexos de metodología y de evidencia, y los capítulos de
  diagnóstico y de desarrollo de la guía.
- **Condiciones de uso.**
  - Las fuentes que no declaran condiciones se tratan como CC BY 4.0, por los términos de
    argentina.gob.ar, y se citan con obra, organismo, año y página.
  - DM2 y OBE declaran "acceso y uso libre, citando adecuadamente".
  - Las de la OMS y la FAO son CC BY-NC-SA 3.0 IGO.
  - La guía de ERC es la excepción. Es un documento del Ministerio, pero solo se encontró
    publicado en el sitio del Ministerio de Salud de Neuquén, y ni el documento ni ese sitio
    declaran condiciones. Entra con 10 páginas, citada, y queda pendiente confirmar sus
    condiciones.
- **Los PDF no se versionan.** El inventario guarda URL y SHA-256, y la ingesta (T48) toma
  cada archivo de `datos-rag/` o lo baja y verifica el hash.

El inventario completo, con URL, páginas, alcance, hash y las fuentes excluidas, está en
[`corpus-rag.md`](../corpus-rag.md).

## Consecuencias

- **Las pautas de T57 pasan a tener su fuente en el corpus.**
  - Las de GAPA, MAN, HTA, CEL y ALG se pueden recuperar, y HTA y Celiaquía dejan de quedar
    bajo el umbral (DA-55, punto 4).
  - Las 58 páginas distintas que citan las pautas, las reglas, el catálogo y las decisiones
    caen dentro de los rangos incluidos.
- **Más OCR que revisar.** El Manual de la GAPA es escaneado: sus 107 páginas incluidas son
  OCR, y ninguna entra sin revisión a mano (DA-55, punto 9). Es la mayor parte del costo de
  curaduría de esta versión. También hay páginas imagen en la gráfica de la GAPA (pp. 28 a
  30) y en OBE (pp. 29 a 31 y 33).
- **El corpus queda mayormente en español:** solo 06 y 07 están en inglés (39 páginas). Las
  consultas son en español, y la mezcla de idiomas pesa menos en la recuperación.
- **La calibración de T49** se hace sobre esta versión. La medición del 05/12/2026 era
  sobre el corpus inicial y no se puede comparar directamente.
- **Riesgo 15:** sin cambios. Ningún documento crea reglas, y la selección de fuentes es la
  barrera mientras la nutricionista no la revise.
  - Para las patologías cardiovascular, de dislipemia y renal, el RAG lleva orientación citada sin reglas
    en el motor: la revisión profesional es la única barrera.
  - Si se quieren controles, van como reglas con su ficha, no al RAG.
- **Pendiente para T79:** el dato de personas mayores, embarazo y lactancia en el
  paciente y en la consulta del RAG, junto con los objetivos nuevos. Embarazo y lactancia son estados con período, y el plan
  tiene que tomar el vigente en la fecha de la generación.
- **Diabetes tipo 1:** mientras el catálogo tenga una sola `Diabetes`, un paciente con tipo
  1 recibe orientación de la GPC DM2 y las reglas de diabetes. El plan lo revisa el
  profesional. Separar las dos queda para T80 (`nutria-backend`), y la tipo 1 queda
  sin fuente propia hasta que el MSAL publique una guía o la nutricionista indique una.
- **Riesgo 18:** baja. Lo que se cita sale de guías oficiales vigentes, con condiciones de
  uso registradas, salvo la de ERC (pendiente de confirmar). La de Uruguay se registra como
  información pública, según los términos de su portal.
- **Licencias NC:** tres fuentes (05, 06 y 07, de la OMS y la FAO) son NC. Se registran así, y el uso es
  académico no comercial. Una evolución comercial requiere revisarlas.
- **Revisión de la nutricionista:** pendiente para T65, con la composición y las preguntas
  en `corpus-rag.md`. Si agrega o descarta algo, se arma `corpus-v3` con su decisión.
- **Actualiza decisiones anteriores:**
  - DA-13 queda completa en la composición;
  - DA-41: las fuentes de sus pautas son recuperables y tienen condiciones de uso
    registradas. La guía de Uruguay entra al corpus por la excepción del criterio 5, pero no
    es fuente de ninguna pauta de T57;
  - DA-55: se fijan los alcances del filtro por documento, incluidos dos que todavía no
    tienen patología en el catálogo (`cardiovascular`, `renal`).
- **Trazabilidad:** Plan 5.6; riesgos 15 y 18; IA2 DA-13; DA-41, DA-55; T55, T57.
