# specter-regresiones

Una regresión es algo que funcionaba y una versión nueva rompió.
`specter-regresiones` te dice cuáles afectan a tu versión de Claude Code, en cuál se arreglaron y cuánto suelen tardar.
Por Specter Control.

> **In English.** Lists the regressions declared in the official Claude Code changelog that affect a given version, and the version that fixed each one. Includes a study: the median declared regression was fixed in 3.0 days (3 releases). Works offline with bundled data; `--en-linea` refreshes it. Ships as a CLI and a Claude Code plugin skill that never updates anything. Only declared and already fixed regressions are visible, so real durations may be longer. Node.js 20+, no dependencies. Messages are in Spanish; use `--json` for scripts. Independent project, not affiliated with Anthropic.

Proyecto independiente de Specter Control. **No está afiliado a Anthropic ni cuenta con su respaldo.**

## Lo que medimos

Con el changelog completo hasta la 2.1.358 (24 de diciembre de 2026):

| Dato | Resultado |
| --- | --- |
| Regresiones declaradas y arregladas | 109, de 7883 líneas de arreglo |
| Con versión de origen | 91; en las otras 18 el changelog no la dice |
| Duración mediana | **3,0 días** o 3 versiones (90 medidas) |
| La mitad central | entre 1,0 y 6,1 días |
| Arregladas en 7 días o menos | 72 de 90 (80 %) |
| La más larga | 30,2 días |

**Esperar 10 días y saltarse las versiones con fallos conocidos** redujo un 66 % la exposición a regresiones declaradas en el periodo de comprobación. Pero no es un resultado redondo: en noviembre salió peor que actualizar siempre, buena parte de la mejora viene solo de llegar más tarde a una mala racha, y esperar deja pendientes unos 558 arreglos de media. El detalle está en [`estudio/`](estudio/README.md).

## Instalación

Necesitas Node.js 20 o superior. No está en npm:

```sh
npx github:marcuspv-desing/specter-regresiones 2.1.340
```

O desde una copia del repositorio:

```sh
git clone https://github.com/marcuspv-desing/specter-regresiones
node specter-regresiones/bin/specter-regresiones.js 2.1.340
```

## Ejemplo

Salida real con los datos incluidos:

```console
$ specter-regresiones 2.1.340
Claude Code 2.1.340, publicada el 8 de diciembre de 2026
Datos consultados el 30 de diciembre de 2026 (incluidos, sin usar la red).

3 regresiones declaradas afectan a esta versión:

  desde 2.1.337, arreglada en 2.1.353  [editor; sistema no indicado]
    [VSCode] Fixed Claude on models before Opus 4.8 sometimes repeating an edit because of an editor error that the edit had already fixed (regression in 2.1.337)
  desde 2.1.333, arreglada en 2.1.352  [permisos, comandos; sistema no indicado]
    Fixed Bash commands that set a shell variable, such as `X=1; ls`, briefly asking for permission (or being refused with `-p`) early in a session (regression in 2.1.333)
  desde 2.1.340, arreglada en 2.1.341  [proveedores; sistema no indicado]
    Fixed Vertex requests being refused since 2.1.340 when your credential file names your own token service; if they still are, set `CLAUDE_CODE_GOOGLE_CREDENTIAL_HOSTS` to its host in the environment

Desde la 2.1.353 están todas arregladas.

¿Actualizar o esperar?
  Última versión: 2.1.358. Sin regresiones declaradas hasta hoy. Salió hace 5 días, y el 32 % de las regresiones medidas tardó más que eso en arreglarse.
  Regla de esperar 10 días: pasar a la 2.1.345, publicada hace 19 días, con 2 regresiones conocidas.
  Esperar también retrasa cientos de arreglos, incluidos los de seguridad. La prueba de la regla está en estudio/README.md.

Solo se ven regresiones que Anthropic declaró y ya arregló. Las que siguen abiertas no aparecen.
```

Cuando no hay nada declarado, no dice que la versión sea segura:

```console
$ specter-regresiones 2.1.358
Claude Code 2.1.358, publicada el 24 de diciembre de 2026
Datos consultados el 30 de diciembre de 2026 (incluidos, sin usar la red).

Sin regresiones declaradas hasta hoy. Salió hace 5 días, y el 32 % de las regresiones medidas tardó más que eso en arreglarse.
Eso no quiere decir que no tenga fallos.

¿Actualizar o esperar?
  Ya tienes la última versión que conocen los datos.

Solo se ven regresiones que Anthropic declaró y ya arregló. Las que siguen abiertas no aparecen.
```

Una prueba automática comprueba que estas salidas siguen siendo las reales. Si los datos incluidos tienen más de 7 días, verás además un aviso.

## Opciones

| Opción | Qué hace |
| --- | --- |
| `--instalada` | Usa la versión que responde `claude --version` |
| `--sistema` | `linux`, `macos`, `windows`, `wsl` o `auto`. Mantiene las que no indican sistema, porque pueden afectar a cualquiera |
| `--area` | `nube`, `editor`, `proveedores`, `permisos`, `extensiones`, `agentes`, `comandos`, `conversaciones`, `terminal`, `rendimiento`, `instalacion`, `cuenta` u `otra` |
| `--en-linea` | Descarga el changelog y las fechas de npm. No guarda nada |
| `--json` | Salida para programas |

Detrás de un proxy, `--en-linea` necesita `NODE_USE_ENV_PROXY=1` (Node.js 22.21 o superior, o 24).

| Código de salida | Significado |
| --- | --- |
| 0 | Sin regresiones declaradas hasta la fecha de los datos |
| 1 | Hay regresiones declaradas |
| 2 | Error: versión desconocida, opción incorrecta o fallo de red |

## Skill para Claude Code

```sh
claude plugin marketplace add marcuspv-desing/specter-regresiones
claude plugin install specter-regresiones@specter-regresiones
```

Después pregunta «¿me conviene actualizar Claude Code?» o escribe `/specter-regresiones:revisar-version`. Lee tu versión, te lo explica en español y no actualiza ni cambia nada.

## Límites

- Solo se ven las regresiones que Anthropic declara **y ya arregló**. Las abiertas no aparecen, así que la duración real puede ser mayor.
- La última versión siempre aparece con 0, porque una regresión solo se conoce cuando sale su arreglo. No prueba que esté mejor.
- La mayoría de los arreglos del changelog no dice si el fallo era una regresión ni desde cuándo existía. Aquí no se cuentan.
- Si hay más regresiones en versiones recientes puede ser porque ahora se etiquetan más. Estos datos no demuestran que Claude Code mejore ni empeore.
- Los cambios revertidos («Reverted…») no se cuentan, aunque alguno causara problemas.
- El área se asigna por palabras clave y es orientativa.
- Las fechas son las de publicación en npm. Tu instalador o canal puede recibir la versión otro día.

## Alternativas

Leídas el 30 de diciembre de 2026. Ninguna de las dos mide cuánto dura una regresión:

| Proyecto | Qué ofrece |
| --- | --- |
| [claude-code-breaking-changes](https://github.com/whereisdw/claude-code-breaking-changes) | Cambios importantes, valores por defecto y elementos retirados, con una skill que revisa tu versión. Úsalo para saber qué cambió a propósito |
| [ctaio-changelog-digest](https://github.com/Rustix69/ctaio-changelog-digest) | Página que resume el changelog por temas |

Claude Code también tiene un canal `stable`, que va por detrás de `latest`. No lo comparamos porque npm no guarda qué versión era la estable cada día.

## Licencia

[MIT](LICENSE) para el código. Las líneas citadas del [changelog de Claude Code](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) son de Anthropic. Para colaborar, lee [CONTRIBUTING.md](CONTRIBUTING.md).
