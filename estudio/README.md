# Estudio: cuánto tarda en arreglarse una regresión de Claude Code

Corte: versión 2.1.358, publicada el 24 de diciembre de 2026. Consultado el 30 de diciembre de 2026. No se llamó a ninguna IA para extraer ni medir.

## Fuentes

- **Regresiones:** [CHANGELOG.md oficial](https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md), 470 versiones. La huella SHA-256 de la copia usada está en `resultados.json`.
- **Fechas:** campo `time` del [registro de npm](https://registry.npmjs.org/@anthropic-ai/claude-code). El changelog no trae fechas.

## Qué cuenta como regresión

- **Declarada** (97): la línea usa la palabra «regression» o «regressed».
- **Fechada** (12): es un arreglo y dice desde qué versión fallaba, por ejemplo «since 2.1.265», sin usar la palabra.

Total: 109. En 18 el changelog no dice el origen y queda como desconocido. De las 91 restantes se miden 90: una empezó en la 2.1.255, que no figura en npm y no tiene fecha.

La duración va de la publicación de la versión de origen a la del arreglo. «En versiones» cuenta las publicadas en npm entre ambas; 1 significa que se arregló en la siguiente.

## Duración

| Grupo | Casos | Mediana en días (IC 95 %) | Mitad central | Percentil 90 | Mediana en versiones (IC 95 %) |
| --- | --- | --- | --- | --- | --- |
| Todas | 90 | 3,02 (1,93 a 4,31) | 1,02 a 6,08 | 11,11 | 3 (2 a 4) |
| Solo las declaradas | 78 | 3,02 (1,93 a 3,95) | 1,01 a 6,02 | 9,65 | 3 (1 a 4) |
| Origen hace 60 días o más | 54 | 4,31 (2,99 a 6,03) | 1,99 a 7,08 | 12,36 | 3,5 (3 a 5) |

La última fila importa: una regresión reciente solo se ve si se arregló pronto, y eso acorta la mediana general. **4,3 días es probablemente una cifra más justa que 3,0.** Aun así, sigue sin incluir las que nadie ha arreglado.

De las 90, 32 se arreglaron en la versión siguiente, 72 en 7 días y 84 en 14. La más larga duró 30,2 días (de la 2.1.181 a la 2.1.214).

## Áreas y sistemas

Una regresión puede tener varias áreas, así que la suma pasa de 109. Las áreas salen de palabras clave.

| Área | Regresiones | Mediana en días (casos medidos) |
| --- | --- | --- |
| Permisos | 22 | 1,93 (21) |
| Extensiones (MCP, plugins, skills, hooks) | 19 | 5,45 (16) |
| Proveedores (Bedrock, Vertex, gateways) | 18 | 1,01 (16) |
| Rendimiento | 18 | 6,02 (9) |
| Comandos (Bash, git) | 17 | 2,02 (15) |
| Agentes | 15 | 3,02 (14) |
| Terminal | 15 | 5,26 (11) |
| Nube y control remoto | 13 | 3,03 (13) |
| Editor (VS Code) | 10 | 5,40 (10) |
| Cuenta | 10 | 1,01 (7) |
| Conversaciones | 9 | 4,31 (9) |
| Instalación | 6 | 3,03 (5) |
| Otra | 5 | sin calcular: menos de 5 casos |

| Sistema que nombra el texto | Regresiones |
| --- | --- |
| Ninguno | 91 |
| macOS | 11 |
| Windows | 6 |
| Linux | 3 |
| WSL | 1 |

Con tan pocos casos, las diferencias entre áreas o sistemas son orientativas. No se sabe cuánta gente usa cada uno, así que no indican cuál falla más.

## Error de la extracción

Se revisaron las 109, no una muestra. **Las revisó leyendo el texto el mismo asistente (Claude) que escribió el extractor, no una persona independiente**, y las reglas se escribieron tras ver este mismo changelog. Con líneas futuras el error puede ser mayor.

| Qué se comprobó | Primera versión | Tras corregir |
| --- | --- | --- |
| Origen y arreglo correctos | 108 de 109 (99,1 %) | 109 de 109 |
| Sistema correcto | 107 de 109 | 109 de 109 |

- El error de origen: una línea con «requires» se tomó por un requisito de versión. Los de sistema: un ejemplo («notably… under WSL») se tomó como único sistema afectado.
- **Lo que se pudo escapar:** se leyeron las 69 líneas sin la palabra «regression» que citan una versión, y 150 arreglos al azar de los 7760 que no citan ninguna. No apareció otra regresión fechada que hubiera que contar.
- **Casos dudosos que quedaron fuera:** los cambios revertidos y dos líneas ambiguas, en la 2.1.348 («conversations started on 2.1.341 through 2.1.346») y la 2.1.334 («v2.1.321 or later»).
- **Áreas:** al menos 4 de 109 tienen una etiqueta discutible. No se corrigieron a mano.

Las respuestas de la revisión están en `revision.json`.

## ¿Actualizar o esperar?

El método se fijó en [`metodo-regla.md`](metodo-regla.md) y se guardó en git antes de calcular nada. Se probaron 16 reglas con datos hasta el 31 de octubre. Ganó `madura-10`: **de las versiones con al menos 10 días, toma la que tiene menos regresiones conocidas; en empate, la más nueva; nunca bajes de versión.**

Después se comprobó con el periodo reservado, del 1 de noviembre al 24 de diciembre:

| | Actualiza siempre | Regla de 10 días |
| --- | --- | --- |
| Regresiones declaradas activas, media por día | 2,13 | 0,72 |
| Días con alguna activa, de 54 | 31 | 29 |
| Retraso medio respecto a la última | 0 días | 11,1 días |
| Arreglos pendientes de recibir, de media | 0 | 558 |

Diferencia: −1,41 al día (−66,1 %; IC 95 % de −2,41 a −0,41). Cumple el criterio fijado de antemano: **la regla reduce la exposición a regresiones declaradas.**

### Por qué no hay que tomarlo como una victoria clara

- **En noviembre salió peor.** El contraste previsto hasta el 24 de noviembre da 0,79 con la regla y 0,54 actualizando siempre. Solo cuenta 3 regresiones y su intervalo incluye el cero (−0,38 a 1,25).
- **La ventaja se concentra en diciembre**, con muchas regresiones entre la 2.1.346 y la 2.1.353.
- **Parte es solo llegar tarde.** Se calculó después, para entenderlo: esperar 10 días sin saltarse ninguna versión da 1,17. Unos dos tercios de la mejora vienen de no haber llegado aún a la mala racha; el resto, de elegir versión.
- **Esperar sin elegir no sirve.** De febrero a octubre, esperar 10 días sin más dio 1,09, lo mismo que actualizar siempre. La regla dio 0,44, pero ese periodo se usó para elegirla.
- **Casi no quita días malos.** Baja de 31 a 29 los días con alguna regresión activa; lo que reduce es cuántas se juntan.
- **No cuenta los otros fallos.** Los 558 arreglos pendientes incluyen fallos que la versión antigua sigue teniendo, y puede haber arreglos de seguridad. El balance total no se midió.
- **No reacciona a las prisas.** Si tu versión ya te falla y el arreglo salió ayer, la regla te haría esperar. En ese caso, actualiza.

### Por mes

Regresiones declaradas activas, media por día. También se calculó después. Compara las columnas entre sí, no los meses: ahora se etiquetan más regresiones, y un mes con más no demuestra que Claude Code empeore.

| Mes de 2026 | Actualiza siempre | Regla de 10 días | Solo esperar 10 días |
| --- | --- | --- | --- |
| Febrero | 0,11 | 0,00 | 0,07 |
| Marzo | 1,19 | 0,55 | 0,81 |
| Abril | 0,70 | 0,37 | 0,93 |
| Mayo | 1,71 | 0,45 | 1,23 |
| Junio | 1,40 | 1,00 | 1,70 |
| Julio | 0,97 | 0,87 | 1,35 |
| Agosto | 1,42 | 0,00 | 1,16 |
| Septiembre | 0,83 | 0,73 | 0,93 |
| Octubre | 1,94 | 0,03 | 1,71 |
| Noviembre (comprobación) | 0,43 | 0,63 | 0,83 |
| Diciembre, hasta el 24 (comprobación) | 4,25 | 0,83 | 1,58 |

Las reglas `reactiva-N` se quedaban en una versión sin regresiones conocidas y no volvían a actualizar: retraso de más de 100 días. Quedaron fuera por el límite de 14 días.

## Límites

- Solo se ven regresiones declaradas **y ya arregladas**. La duración real puede ser mayor.
- El changelog no explica cuándo usa la palabra «regression». Lo no declarado no se puede contar.
- npm da la fecha de publicación, no el día en que cada persona recibió la versión. Hay despliegues graduales y otros instaladores.
- «Arreglada» es lo que dice el changelog. No se probó ninguna versión.
- Un arreglo parcial cuenta como arreglo; hay 1 entre las 109.
- Las 18 sin origen no entran en la duración ni en la regla.

## Repetirlo

Desde la raíz del repo:

```sh
node estudio/extraer.js --hasta 2.1.358
npm run estudio
```

El primer comando descarga las fuentes y reescribe `datos/regresiones.json`; el segundo reescribe los resultados. Si Anthropic edita entradas antiguas, las cifras pueden variar.

| Archivo | Contenido |
| --- | --- |
| `resultados.json` | Todas las cifras, incluidas las 16 reglas |
| `duraciones.csv` | Las 90 regresiones medidas |
| `revision.json` | La revisión de las 109 |
| `metodo-regla.md` | El método, escrito antes de medir |
