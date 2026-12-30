import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cargar, construir, ErrorHerramienta } from '../src/datos.js';
import { leerLinea } from '../src/extraer.js';
import { ESPERA } from '../src/regla.js';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const leer = (f) => JSON.parse(readFileSync(join(raiz, f), 'utf8'));
const datos = cargar();

test('los datos incluidos coinciden con el extractor actual', () => {
  for (const r of datos.regresiones) assert.deepEqual(leerLinea(r.texto, r.arreglo), r);
});

test('la extracción acierta al menos el 95 % de la revisión', () => {
  const revision = leer('estudio/revision.json');
  let bien = 0;
  for (const c of revision) {
    if (datos.regresiones.some((r) => r.arreglo === c.arreglo && r.origen === c.origen && r.texto.startsWith(c.inicio))) bien++;
  }
  assert.ok(bien / revision.length >= 0.95, `${bien} de ${revision.length}`);
});

test('los resultados publicados salen de los datos incluidos', () => {
  const copia = mkdtempSync(join(tmpdir(), 'specter-regresiones-'));
  try {
    for (const d of ['src', 'datos', 'estudio', 'package.json']) cpSync(join(raiz, d), join(copia, d), { recursive: true });
    for (const g of ['medir.js', 'regla.js']) execFileSync(process.execPath, [join(copia, 'estudio', g)], { stdio: 'pipe' });
    assert.deepEqual(JSON.parse(readFileSync(join(copia, 'estudio/resultados.json'), 'utf8')), leer('estudio/resultados.json'));
  } finally { rmSync(copia, { recursive: true, force: true }); }
});

test('la CLI usa la regla que eligió el estudio', () => {
  assert.equal(leer('estudio/resultados.json').regla.elegida, `madura-${ESPERA}`);
});

test('las cifras principales de los README son las del estudio', () => {
  const { duracion: d, regla: r } = leer('estudio/resultados.json');
  const es = (n) => n.toFixed(2).replace('.', ',').replace('-', '−');
  const estudio = readFileSync(join(raiz, 'estudio/README.md'), 'utf8');
  for (const g of [d.todas, d.soloDeclaradas, d.origenHace60DiasOMas]) assert.ok(estudio.includes(`${g.casos} | ${es(g.enDias.mediana)} (${es(g.enDias.intervalo95Mediana[0])} a ${es(g.enDias.intervalo95Mediana[1])}) | ${es(g.enDias.p25)} a ${es(g.enDias.p75)} | ${es(g.enDias.p90)}`));
  assert.ok(estudio.includes(`${es(r.comprobacion.actualizaSiempre.exposicion)} | ${es(r.comprobacion.reglaElegida.exposicion)}`));
  for (const m of r.posterior.porMes) assert.ok(estudio.includes(`| ${es(m.actualizaSiempre)} | ${es(m.regla)} | ${es(m.soloEsperar)} |`), m.mes);
  const c = d.corpus;
  assert.ok(readFileSync(join(raiz, 'README.md'), 'utf8').includes(`${c.regresiones}, de ${c.lineasDeArreglo} líneas`));
});

test('rechaza descargas con formato inesperado', () => {
  assert.throws(() => construir('<html>', { time: {} }, ''), ErrorHerramienta);
  assert.throws(() => construir('## 2.1.1\n- Fixed a', {}, ''), ErrorHerramienta);
});
