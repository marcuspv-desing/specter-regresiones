import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { principal } from '../src/cli.js';
import { consultar } from '../src/consulta.js';
import { cargar, URL_NPM } from '../src/datos.js';
import { limpio } from '../src/informe.js';
import { madura } from '../src/regla.js';

const consultado = new Date(cargar().consultado);
async function cli(...args) {
  const [out, err] = [[], []];
  const codigo = await principal(args, { log: (x) => out.push(x), error: (x) => err.push(x), ahora: consultado });
  return { codigo, out: out.join('\n'), err: err.join('\n') };
}

const V = (version, dia, arreglos = 0) => ({ version, fecha: `2026-01-${String(dia).padStart(2, '0')}T00:00:00Z`, enChangelog: true, arreglos });
const R = (origen, arreglo, extra = {}) => ({ origen, arreglo, tipo: 'declarada', parcial: false, sistemas: [], areas: ['otra'], texto: 'x', ...extra });
const mini = {
  consultado: '2026-01-31T00:00:00Z',
  versiones: [V('1.0.1', 1), V('1.0.2', 5), V('1.0.3', 10), V('1.0.4', 30)],
  regresiones: [R('1.0.2', '1.0.4', { sistemas: ['macos'] }), R('1.0.3', '1.0.4', { sistemas: ['linux'] }), R(null, '1.0.2')],
};

test('afecta desde el origen hasta justo antes del arreglo', () => {
  assert.deepEqual(mini.versiones.map((v) => consultar(mini, v.version).regresiones.length), [0, 1, 2, 0]);
  assert.deepEqual(mini.versiones.map((v) => consultar(mini, v.version).sinOrigen.length), [1, 0, 0, 0]);
});

test('el filtro de sistema conserva las que no indican ninguno, y WSL incluye Linux', () => {
  const n = (sistema) => consultar(mini, '1.0.3', { sistema }).regresiones.length;
  assert.deepEqual([n('macos'), n('linux'), n('wsl'), n('windows')], [1, 1, 1, 0]);
  const general = { ...mini, regresiones: [R('1.0.2', '1.0.4')] };
  assert.equal(consultar(general, '1.0.3', { sistema: 'windows' }).regresiones.length, 1);
});

test('la regla espera, evita las conocidas y nunca baja de versión', () => {
  const t = Date.parse(mini.consultado);
  assert.equal(madura(mini, '1.0.1', t).version, '1.0.1', 'es la única sin regresiones conocidas');
  assert.equal(madura(mini, '1.0.2', t).version, '1.0.2');
  assert.equal(madura(mini, '1.0.3', t).version, '1.0.3');
  assert.equal(madura(mini, '1.0.1', t, 0).version, '1.0.4');
  assert.equal(madura(mini, '1.0.1', Date.parse('2026-01-29T00:00:00Z')).version, '1.0.3', 'antes del arreglo nadie conocía las regresiones');
});

test('códigos de salida', async () => {
  assert.equal((await cli('2.1.358')).codigo, 0);
  assert.equal((await cli('v2.1.347')).codigo, 1);
  for (const args of [[], ['2.1'], ['9.9.9'], ['2.1.255'], ['2.1.347', '--sistema', 'beos'], ['2.1.347', '--area', 'x'], ['--nada'], ['2.1.347', '--instalada']]) {
    const r = await cli(...args);
    assert.equal(r.codigo, 2, args.join(' '));
    assert.ok(r.err);
  }
});

test('nunca dice que una versión es segura', async () => {
  const { out } = await cli('2.1.358');
  assert.match(out, /Sin regresiones declaradas hasta hoy/);
  assert.match(out, /no quiere decir que no tenga fallos/);
  assert.doesNotMatch(out, /es segura/i);
});

test('avisa si los datos son viejos', async () => {
  const out = [];
  await principal(['2.1.358'], { log: (x) => out.push(x), ahora: new Date(+consultado + 30 * 86_400_000) });
  assert.match(out.join(), /AVISO: los datos tienen 30 días/);
});

test('--json es JSON válido, también en los errores', async () => {
  assert.equal(JSON.parse((await cli('2.1.347', '--json')).out).version, '2.1.347');
  assert.ok(JSON.parse((await cli('9.9.9', '--json')).out).error);
});

test('--en-linea usa lo descargado, y un fallo de red es un error', async (t) => {
  const md = '## 2.1.11\n- Fixed a (regression in 2.1.10)\n## 2.1.10\n- Added b\n';
  const time = { created: 'x', '2.1.10': '2026-12-01T00:00:00Z', '2.1.11': '2026-12-02T00:00:00Z' };
  t.mock.method(globalThis, 'fetch', async (url) => new Response(url === URL_NPM ? JSON.stringify({ time }) : md));
  assert.equal((await cli('2.1.10', '--en-linea')).codigo, 1);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('fetch failed'); });
  assert.equal((await cli('2.1.10', '--en-linea')).codigo, 2);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('sin --en-linea no se usa la red'); });
  assert.equal((await cli('2.1.347')).codigo, 1);
});

test('quita los caracteres de control del texto ajeno', () => {
  assert.equal(limpio('a\u001b[31mb\u202ec'), 'a [31mb c');
});

test('los ejemplos del README son salidas reales', async () => {
  const bloques = [...readFileSync(new URL('../README.md', import.meta.url), 'utf8').matchAll(/```console\r?\n\$ specter-regresiones (.+)\r?\n([\s\S]*?)```/g)];
  assert.equal(bloques.length, 2);
  for (const [, args, salida] of bloques) assert.equal((await cli(...args.split(' '))).out, salida.replace(/\r/g, '').trimEnd());
});
