# Recursos gráficos fijos del plan (RF-33)

**Fecha:** 21/12/2026
**Tarea relacionada:** T70 (DA-67)

## Contexto

RF-33 pide recursos gráficos comunes a todos los pacientes: la ilustración del método del
plato y la carátula. RF-50 los usa en el PDF del plan (T64). No estaban implementados ni
tenían incremento asignado.

Hay tres condiciones:

- **Licencia.** La imagen es propia o tiene condiciones de uso verificadas. La ilustración del
  plato de DM2 p. 248 es un vector de Freepik, y las condiciones de la gráfica de la GAPA no
  están revisadas.
- **Fuente de las proporciones.** DA-29 define los componentes del almuerzo y la cena
  (verdura, proteína e hidrato), pero no en qué proporción.
- **Sin cantidades ni calorías** (RF-35).

Fuentes de las proporciones y de los grupos:

| Clave | Obra | Qué respalda |
|---|---|---|
| DM2 | Ministerio de Salud de la Nación. *GPC nacional sobre prevención, diagnóstico y tratamiento de la diabetes mellitus tipo 2*. 2019. | p. 248: "dividir el plato del almuerzo y cena a la mitad", "Una mitad siempre se ocupa con vegetales", y dos cuartos: uno de proteínas ("carnes, quesos magros o huevo") y otro de hidratos ("legumbres, cereales, papa, batata, mandioca o pastas"). "Se agrega una porción de fruta" y "Se condimenta con grasas saludables en pequeñas cantidades". p. 249: el choclo va con los hidratos, y agua segura para beber |
| OBE | Ministerio de Salud de la Nación. *GPC nacional sobre abordaje integral de la obesidad en personas adultas*, versión breve. 2023. | p. 33: "½ PLATO" de verduras, "¼ PLATO" de proteínas y "¼ PLATO" de hidratos; aceite crudo y fruta "como postre" |
| GAPA | Ministerio de Salud de la Nación. *Guías alimentarias para la población argentina* (documento técnico). 2016. | pp. 26 y 227: medio plato de verduras en el almuerzo y medio en la cena, "de todo tipo y color". No divide la otra mitad |

## Alternativas consideradas

De dónde sale la ilustración:

- **Usar la imagen de una de las guías.** Es la más fiel, pero la de DM2 es de un tercero
  (Freepik) y las condiciones de las otras no están verificadas.
- **Usar una imagen de un banco.** Obliga a conservar la atribución y a controlar la licencia,
  y habría que adaptarla a los grupos de las guías argentinas.
- **Dibujo propio (elegida).** No tiene condiciones de terceros y sigue los grupos y los
  nombres de las fuentes.

Qué se dibuja en el plato:

- **Solo los sectores con el nombre del grupo.** No puede contradecir una alergia ni un
  rechazo, pero explica menos.
- **Sectores con alimentos de ejemplo (elegida).** Se entiende mejor. En contra: puede mostrar
  un alimento que el plan excluye. Se acota con una aclaración impresa y sin dibujar pan,
  lácteos ni frutos secos.

Formato:

- **PNG.** Para verse bien en A4 pesa bastante más, y el texto no se puede buscar ni copiar.
- **SVG (elegida).** Vectorial y liviano; el texto queda como texto del PDF.

Marca de la carátula:

- **El nombre o el logo de NutrIA**, como proponía la card. El plan lo entrega el
  profesional, y lo entregaría igual si NutrIA no existiera: la marca del sistema ocuparía el
  lugar de la suya.
- **Sin marca del sistema, con el nombre de la nutricionista como encabezado opcional
  (elegida).**

## Decisión

Los dos recursos son dibujos propios en SVG, versionados en
`nutria-backend/src/assets/plan/`. No se guardan en la base ni se editan desde la interfaz.

| Recurso | Archivo | Autoría y licencia | Fecha |
|---|---|---|---|
| Ilustración del método del plato | `metodo-del-plato.svg` | Propia, dibujada para el proyecto con asistencia de IA (Claude Code). Sin material de terceros. Las fuentes aportan las proporciones y los grupos, no la imagen | 21/12/2026 |
| Carátula | `caratula.svg` | Propia, ídem | 21/12/2026 |

- **Ilustración.** Plato del almuerzo y la cena: la mitad con verduras, un cuarto con proteínas
  y un cuarto con hidratos de carbono. Aparte, fruta de postre, agua segura y aceite crudo.
  Lleva la aclaración "Los alimentos dibujados son ejemplos: elegí los de tu plan."
- **Pie de la ilustración.** Dice "Basado en guías del Ministerio de Salud de la Nación", sin
  nombrar cada obra: a un paciente sin diabetes ni obesidad, el nombre de esas guías lo
  confundiría. La cita completa está en este documento y en el `<desc>` del SVG.
- **Carátula.** Hoja A4 con el título "Plan alimentario" y el espacio para paciente y fecha. No
  lleva el nombre ni el logo de NutrIA. `index.js` exporta la posición, el tamaño y el color de
  cada campo para que T64 escriba los datos.
- **Nutricionista en la carátula.** El rótulo "Nutricionista" y su nombre encabezan la hoja y son
  opcionales. El rótulo no está en el dibujo: va en el campo, así al omitirlo no queda suelto y
  la franja queda lisa.
- **Origen.** V hasta que una nutricionista revise la ilustración (T65), aunque las
  proporciones tengan fuente.

## Consecuencias

- **T64 puede usar los recursos con cualquiera de las librerías que compara.** Se probaron con
  pdfkit, pdfmake y Chromium: el PDF con los dos recursos pesa 10, 28 y 63 KB. Los SVG no
  traen fuente propia: usan la que registre T64.
- **T64 decide** qué fecha va en la carátula, cómo elige la nutricionista si aparece su nombre
  (y cuál es el valor por defecto) y si la ilustración se muestra también en el
  editor.
- **La impronta del profesional es, por ahora, su nombre.** El sistema no guarda su logo, su
  matrícula ni sus colores. Permitir que personalice la carátula sería un cambio de alcance.
- **Las proporciones se extienden a todos los pacientes.** Los cuartos salen de guías para
  diabetes tipo 2 y obesidad en adultos; para la población general, la GAPA solo respalda el
  medio plato de verduras. Es una pregunta para T65.
- **La ilustración puede no coincidir con el plan.** Muestra pollo y huevo aunque el paciente
  no los consuma, y OBE p. 33 admite repartir proteína e hidrato entre el almuerzo y la cena.
  Por eso se presenta como orientación general.
- **Preguntas para T65** en
  [`pautas-de-adecuacion.md`](../pautas-de-adecuacion.md#pendientes-para-la-entrevista-t65).
- **No agrega ninguna regla clínica.**
- **Trazabilidad.** RF-33, RF-35, RF-50; RNF-12; DA-29.
