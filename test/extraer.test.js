import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extraer, leerLinea } from '../src/extraer.js';
import { comparar, normalizar } from '../src/version.js';

const origen = (texto, arreglo = '2.1.300') => leerLinea(texto, arreglo)?.origen;

test('reconoce las formas de decir el origen', () => {
  for (const [texto, esperado] of [
    ['Fixed a thing (regression in 2.1.290)', '2.1.290'],
    ['Fixed a thing (regression in v2.1.290)', '2.1.290'],
    ['Fixed a thing (regression since v2.1.181)', '2.1.181'],
    ['Fixed a crash, a regression introduced in 2.1.255', '2.1.255'],
    ['Fixed a thing (a 2.1.232 regression)', '2.1.232'],
    ['Resuming now starts a replacement (regressed in v2.1.227)', '2.1.227'],
    ['Fixed a startup regression (~120ms per launch, introduced in 2.1.169): faster', '2.1.169'],
    ['Fixed scripts failing with "Permission denied" since v2.1.83', '2.1.83'],
    ['Fixed clipboard copy breaking (2.1.229+)', '2.1.229'],
    ['Fixed a bug in v1.0.45 where the app would freeze', '1.0.45'],
    ['Fixed resumed sessions failing when a model requires its earlier thinking (regression in 2.1.290)', '2.1.290'],
  ]) assert.equal(origen(texto), esperado, texto);
});

test('no adivina el origen', () => {
  assert.equal(origen('Fixed UI frame drops (regression from 2.1.x)'), null);
  assert.equal(origen('Fixed performance regression'), null);
  assert.equal(origen('Fixed a thing (regression in 2.1.300)'), null, 'el origen no puede ser el propio arreglo');
});

test('no confunde otras menciones con regresiones', () => {
  for (const texto of [
    'Fixed a thing in Remote Control; requires Claude Code v2.1.292 or later',
    'Fixed a thing (requires 2.1.292+)',
    'Fixed `--resume` failing on sessions created before v2.1.85',
    'Fixed `npm install` on Node.js 18 installing 2.1.197',
    'Fixed MCP OAuth by using `127.0.0.1`',
    'Reverted a 2.1.268 change that checked deny rules',
    'Changed (breaking, since 2.1.283) managed settings',
    'Added regression tests to `/code-review`',
    'Fixed a typo',
  ]) assert.equal(leerLinea(texto, '2.1.300'), null, texto);
});

test('sistemas y arreglos parciales', () => {
  const s = (t) => leerLinea(`${t} (regression in 2.1.1)`, '2.1.300').sistemas;
  assert.deepEqual(s('Windows: Fixed x'), ['windows']);
  assert.deepEqual(s('Fixed x on Linux and macOS'), ['linux', 'macos']);
  assert.deepEqual(s('Fixed x in WSL2 under Windows Terminal'), ['wsl']);
  assert.deepEqual(s('Fixed x, for example `powershell.exe` on WSL'), []);
  assert.equal(leerLinea('Fixed most cases of x (regression in 2.1.1)', '2.1.300').parcial, true);
});

test('lee el changelog por versiones', () => {
  const r = extraer('# Changelog\r\n\r\n## 2.1.3\r\n\r\n- Fixed a (regression in 2.1.2)\r\n- Added b\r\n\r\n## 2.1.2\r\n- Fixed c\r\n');
  assert.deepEqual(r.map((x) => [x.origen, x.arreglo]), [['2.1.2', '2.1.3']]);
});

test('versiones', () => {
  assert.equal(normalizar('v2.1.90'), '2.1.90');
  assert.equal(normalizar('2.1.358 (Claude Code)\n'), '2.1.358');
  for (const mala of ['2.1', 'latest', '2.1.3-beta', '']) assert.equal(normalizar(mala), null);
  assert.ok(comparar('2.1.99', '2.1.100') < 0);
});
