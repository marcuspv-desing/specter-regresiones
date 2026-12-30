import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs, promisify } from 'node:util';
import { consultar } from './consulta.js';
import { cargar, descargar, ErrorHerramienta } from './datos.js';
import { NOMBRES_AREAS, SISTEMAS } from './extraer.js';
import { informe } from './informe.js';
import { normalizar } from './version.js';

const AYUDA = `Uso:
  specter-regresiones <versión> [opciones]
  specter-regresiones --instalada [opciones]

Muestra las regresiones declaradas que afectan a una versión de Claude Code y en cuál se arreglaron.
Nunca actualiza ni cambia nada.

Opciones:
  --instalada          usa la versión que responde "claude --version"
  --sistema <nombre>   ${SISTEMAS.join(', ')} o auto (el de este equipo)
  --area <nombre>      ${NOMBRES_AREAS.slice(0, 7).join(', ')},
                       ${NOMBRES_AREAS.slice(7).join(', ')}
  --en-linea           descarga el changelog y las fechas de npm; no guarda nada
  --json               salida para programas
  -h, --help           esta ayuda

Códigos de salida: 0 sin regresiones declaradas, 1 hay regresiones declaradas, 2 error.
Por Specter Control. Proyecto independiente, no afiliado a Anthropic.`;

function sistemaActual() {
  if (process.platform === 'darwin') return 'macos';
  if (process.platform === 'win32') return 'windows';
  if (process.platform !== 'linux') throw new ErrorHerramienta(`No reconozco este sistema (${process.platform}). Indica --sistema.`);
  try { return /microsoft/i.test(readFileSync('/proc/version', 'utf8')) ? 'wsl' : 'linux'; } catch { return 'linux'; }
}

async function versionInstalada() {
  let salida;
  try {
    // En Windows, npm instala claude como .cmd y hace falta la shell. El comando es fijo.
    ({ stdout: salida } = await promisify(execFile)('claude', ['--version'], { timeout: 20_000, shell: process.platform === 'win32' }));
  } catch (e) {
    throw new ErrorHerramienta(`No se pudo ejecutar "claude --version" (${e.code ?? e.message}). Indica la versión a mano.`);
  }
  const v = normalizar(salida);
  if (!v) throw new ErrorHerramienta('No entiendo la respuesta de "claude --version". Indica la versión a mano.');
  return v;
}

const elegir = (valor, lista, opcion) => {
  if (valor !== undefined && !lista.includes(valor)) throw new ErrorHerramienta(`--${opcion} "${valor}" no existe. Valores: ${lista.join(', ')}.`);
  return valor;
};

export async function principal(argv, { log = console.log, error = console.error, ahora = new Date() } = {}) {
  let json = argv.includes('--json');
  try {
    let a;
    try {
      a = parseArgs({ args: argv, allowPositionals: true, options: { instalada: { type: 'boolean' }, sistema: { type: 'string' }, area: { type: 'string' }, 'en-linea': { type: 'boolean' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
    } catch (e) { throw new ErrorHerramienta(`${e.message}\n\n${AYUDA}`); }
    const o = a.values;
    json = !!o.json;
    if (o.help) { log(AYUDA); return 0; }
    if (a.positionals.length !== (o.instalada ? 0 : 1)) throw new ErrorHerramienta(AYUDA);

    let sistema = elegir(o.sistema, [...SISTEMAS, 'auto'], 'sistema');
    if (sistema === 'auto') sistema = sistemaActual();
    const area = elegir(o.area, NOMBRES_AREAS, 'area');
    const version = o.instalada ? await versionInstalada() : normalizar(a.positionals[0]);
    if (!version) throw new ErrorHerramienta(`"${a.positionals[0]}" no es una versión completa. Ejemplo: 2.1.347.`);

    const datos = o['en-linea'] ? (await descargar(ahora)).datos : cargar();
    const c = consultar(datos, version, { sistema, area });
    log(json ? JSON.stringify(c, null, 2) : informe(c, { ahora, enLinea: !!o['en-linea'] }));
    return c.regresiones.length ? 1 : 0;
  } catch (e) {
    const texto = e instanceof ErrorHerramienta ? e.message : `Error interno: ${e.stack}`;
    if (json) log(JSON.stringify({ error: texto }, null, 2)); else error(texto);
    return 2;
  }
}
