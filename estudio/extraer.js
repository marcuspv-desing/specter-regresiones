// Regenera datos/regresiones.json.
//   node estudio/extraer.js                          descarga el changelog y las fechas de npm
//   node estudio/extraer.js CHANGELOG.md npm.json    usa copias locales
//   Añade --hasta 2.1.358 para repetir el estudio con el mismo corte.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { construir, descargar } from '../src/datos.js';
import { comparar, normalizar } from '../src/version.js';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { hasta: { type: 'string' } } });
let md, npm;
if (positionals.length === 2) {
  md = readFileSync(positionals[0], 'utf8');
  npm = JSON.parse(readFileSync(positionals[1], 'utf8'));
} else ({ md, npm } = await descargar());

const datos = construir(md, npm, new Date().toISOString());
if (values.hasta) {
  const tope = normalizar(values.hasta);
  if (!tope) throw new Error('--hasta necesita una versión como 2.1.358');
  datos.versiones = datos.versiones.filter((v) => comparar(v.version, tope) <= 0);
  datos.regresiones = datos.regresiones.filter((r) => comparar(r.arreglo, tope) <= 0);
}
datos.sha256Changelog = createHash('sha256').update(md).digest('hex');
writeFileSync(new URL('../datos/regresiones.json', import.meta.url), `${JSON.stringify(datos, null, 1)}\n`);
console.log(`${datos.versiones.length} versiones, ${datos.regresiones.length} regresiones, ${datos.regresiones.filter((r) => r.origen).length} con versión de origen.`);
