import { comparar } from './version.js';

const V = String.raw`v?(\d+\.\d+\.\d+)(?![\d.]*\d)`;

// Formas con la palabra "regression". El orden importa: gana la primera que coincide.
const CON_PALABRA = [
  ['regression in X', new RegExp(String.raw`\bregression\s+(?:first\s+)?(?:introduced\s+)?(?:in|since|from)\s+${V}`, 'i')],
  ['regressed in X', new RegExp(String.raw`\bregressed\s+(?:in|since)\s+${V}`, 'i')],
  ['X regression', new RegExp(String.raw`\b${V}\s+regression\b`, 'i')],
  ['introduced in X', new RegExp(String.raw`\bintroduced\s+in\s+${V}`, 'i')],
];

// Formas sin la palabra: el texto dice desde qué versión fallaba.
const SIN_PALABRA = [
  ['since X', new RegExp(String.raw`\bsince\s+${V}`, 'i')],
  ['introduced in X', new RegExp(String.raw`\b(?:introduced|broken)\s+in\s+${V}`, 'i')],
  ['again in X', new RegExp(String.raw`\bagain\s+in\s+${V}`, 'i')],
  ['bug in X', new RegExp(String.raw`\bbug\s+in\s+${V}`, 'i')],
  ['after the X', new RegExp(String.raw`\bafter\s+the\s+${V}`, 'i')],
  ['X+', new RegExp(String.raw`\b${V}\+`, 'i')],
  ['as before X', new RegExp(String.raw`\bas\s+before\s+${V}`, 'i')],
];

export const ARREGLO = /\bfix(?:e[sd])?\b/i;
// "requires 2.1.300+" habla de un requisito, no de cuándo empezó el fallo.
const REQUISITO = /\b(?:requires?|needs?)\s+(?:claude code\s+)?(?:version\s+)?$/i;
// "por ejemplo, en WSL" es un ejemplo, no el único sistema afectado.
const EJEMPLO = /\b(?:notably|for example|such as|e\.g\.)[^(),;]*/gi;

const AREAS = [
  ['nube', /\bcloud sessions?\b|\bremote control\b|--teleport|\bcowork\b|\bself-hosted runner\b|claude\.ai\/code/i],
  ['editor', /\bVS ?Code\b/i],
  ['proveedores', /\bbedrock\b|\bvertex\b|\bfoundry\b|agent platform|\bgateways?\b|ANTHROPIC_BASE_URL|\bthird-party (?:provider|anthropic-compatible)/i],
  ['permisos', /\bpermissions?\b|\bauto mode\b|\bdeny\b|\bsandbox(?:ed)?\b|\basking (?:every|for)\b|--allowedTools/i],
  ['extensiones', /\bMCP\b|\bplugins?\b|\bskills?\b|\bhooks?\b|\bclaude in chrome\b/i],
  ['agentes', /\b(?:sub|background |custom )agents?\b|\bagent (?:panel|sessions?)\b|\bclaude agents\b|\bworkflow agents\b|\bbackground sessions?\b/i],
  ['comandos', /\bbash\b|\bgit\b|\bshell\b|\bsubprocess\b/i],
  ['conversaciones', /--resume\b|--continue\b|\bresum(?:e|ed|ing)\b|\bsession-title\b|\bmessages of a session\b|\brenaming a running session\b/i],
  ['terminal', /\bterminals?\b|\bscroll|\bpaste\b|\bpressing\b|\bEsc\b|\bkeystroke\b|\bclipboard\b|\btranscript blank\b|\bmarkdown tables?\b|\bUI frame\b|\brendering\b|\bpicker\b/i],
  ['rendimiento', /\bslow\b|\bperformance\b|\bCPU\b|\bcache\b|\bprompt-caching\b|\bfreeze\b|\bstalling\b|\bstartup\b|\blate\b|\btaking minutes\b|\bframe drops\b/i],
  ['instalacion', /\bthrough npm\b|\bnpm install\b|\blaunch(?:es)?\b|\bby an update\b/i],
  ['cuenta', /\blogin\b|\bsign(?:ed|ing)?[- ](?:in|out)\b|\bauth\b|\bOAuth\b|\/cost\b/i],
];
export const NOMBRES_AREAS = [...AREAS.map(([n]) => n), 'otra'];
export const SISTEMAS = ['linux', 'macos', 'windows', 'wsl'];

export function areasDe(texto) {
  const r = AREAS.filter(([, re]) => re.test(texto)).map(([n]) => n);
  return r.length ? r : ['otra'];
}

/** Solo los sistemas que el texto nombra. Lista vacía = el changelog no lo dice. */
export function sistemasDe(original) {
  const texto = original.replace(EJEMPLO, '');
  const r = [];
  const wsl = /\bWSL\d?\b/.test(texto);
  if (/\blinux\b/i.test(texto)) r.push('linux');
  if (/\bmacOS\b|\bMacs?\b/.test(texto)) r.push('macos');
  // En WSL el sistema es Linux: "Windows" describe entonces el anfitrión.
  if (/\bwindows\b/i.test(texto.replace(/\bWindows Terminal\b/gi, '')) && !wsl) r.push('windows');
  if (wsl) r.push('wsl');
  return r;
}

/** Interpreta una línea del changelog. Devuelve null si no declara una regresión arreglada. */
export function leerLinea(texto, arreglo) {
  const palabra = /\bregress(?:ion|ed)/i.test(texto);
  if (!palabra && !ARREGLO.test(texto)) return null;
  if (/\bregression (?:tests?|testing|suite)\b/i.test(texto)) return null;

  let origen = null;
  let forma = null;
  for (const [nombre, re] of palabra ? CON_PALABRA : SIN_PALABRA) {
    const m = re.exec(texto);
    if (!m || (!palabra && REQUISITO.test(texto.slice(0, m.index)))) continue;
    // Un origen igual o posterior al arreglo no tiene sentido: no se adivina otro.
    if (comparar(m[1], arreglo) >= 0) continue;
    [origen, forma] = [m[1], nombre];
    break;
  }
  if (!palabra && !origen) return null;
  if (palabra && !origen && !ARREGLO.test(texto)) return null;

  return {
    origen,
    arreglo,
    tipo: palabra ? 'declarada' : 'fechada',
    forma,
    parcial: /\bfixed (?:most|some) (?:cases|of)\b/i.test(texto),
    sistemas: sistemasDe(texto),
    areas: areasDe(texto),
    texto,
  };
}

/** Separa el changelog en { version, lineas }, de la más nueva a la más antigua. */
export function leerChangelog(md) {
  const r = [];
  let actual = null;
  for (const l of md.split(/\r?\n/)) {
    const v = /^## v?(\d+\.\d+\.\d+)\s*$/.exec(l);
    if (v) { actual = { version: v[1], lineas: [] }; r.push(actual); continue; }
    if (/^## /.test(l)) { actual = null; continue; }
    const punto = /^\s*[-*] (.+)$/.exec(l);
    if (actual && punto) actual.lineas.push(punto[1].trim());
  }
  return r;
}

export function extraer(md) {
  return leerChangelog(md).flatMap(({ version, lineas }) => lineas.map((t) => leerLinea(t, version)).filter(Boolean));
}
