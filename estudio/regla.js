// Comprueba si alguna forma de esperar mejora a "actualiza siempre". Sigue estudio/metodo-regla.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { cargar } from '../src/datos.js';
import { comparar } from '../src/version.js';
import { agrupar, intervalo, redondo } from './estadistica.js';

const DIA = 86_400_000;
const ESPERAS = [0, 1, 2, 3, 5, 7, 10, 14];
const datos = cargar();
const versiones = datos.versiones.filter((v) => v.fecha).map((v, i) => ({ ...v, i, t: Date.parse(v.fecha) }));
const porNombre = new Map(versiones.map((v) => [v.version, v]));
const regresiones = datos.regresiones.filter((r) => r.origen)
  .map((r) => ({ ...r, // Si el origen no llegó a publicarse, afecta desde la siguiente publicada.
    desde: versiones.find((v) => comparar(v.version, r.origen) >= 0).i, hasta: porNombre.get(r.arreglo).i, conocida: porNombre.get(r.arreglo).t }));

const afecta = (r, v) => r.desde <= v.i && v.i < r.hasta;
const conocidas = (v, t) => regresiones.reduce((n, r) => n + (r.conocida <= t && afecta(r, v) ? 1 : 0), 0);

function madura(actual, t, espera) {
  let mejor = null;
  let menos = Infinity;
  for (const v of versiones) {
    if (v.i < actual.i || (v.i !== actual.i && v.t > t - espera * DIA)) continue;
    const n = conocidas(v, t);
    if (n <= menos) [mejor, menos] = [v, n];
  }
  return mejor;
}

const candidatas = [
  ...ESPERAS.map((n) => ({ nombre: `madura-${n}`, elegir: (a, t) => madura(a, t, n) })),
  ...ESPERAS.map((n) => ({ nombre: `reactiva-${n}`, elegir: (a, t) => (conocidas(a, t) ? madura(a, t, n) : a) })),
];

const dia = (texto) => Date.parse(`${texto}T12:00:00Z`);
const INICIO = dia('2026-02-01');
const ENTRENA = [INICIO, dia('2026-10-31')];
const PRUEBA = [dia('2026-11-01'), dia('2026-12-24')];
const CONTRASTE = [dia('2026-11-01'), dia('2026-11-24')];

/** Qué versión tendría instalada cada día quien sigue la regla desde el 1 de febrero. */
function recorrido(regla) {
  let actual = versiones.filter((v) => v.t <= INICIO).at(-1);
  const r = [];
  for (let t = INICIO; t <= PRUEBA[1]; t += DIA) {
    actual = regla.elegir(actual, t);
    r.push({ t, v: actual, ultima: versiones.filter((v) => v.t <= t).at(-1) });
  }
  return r;
}

function evaluar(camino, [a, b], lista) {
  const dias = camino.filter((d) => d.t >= a && d.t <= b);
  const media = (f) => dias.reduce((s, d) => s + f(d), 0) / dias.length;
  return {
    dias: dias.length,
    exposicion: media((d) => lista.filter((r) => afecta(r, d.v)).length),
    diasConAlguna: dias.filter((d) => lista.some((r) => afecta(r, d.v))).length,
    retrasoDias: media((d) => (d.ultima.t - d.v.t) / DIA),
    arreglosPendientes: media((d) => versiones.slice(d.v.i + 1, d.ultima.i + 1).reduce((s, v) => s + v.arreglos, 0)),
    actualizaciones: dias.filter((d, i) => i && d.v.i !== dias[i - 1].v.i).length,
  };
}
const corto = (e) => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, redondo(v)]));

const caminos = new Map(candidatas.map((c) => [c.nombre, recorrido(c)]));
const visiblesEntrena = regresiones.filter((r) => r.conocida < Date.parse('2026-11-01T00:00:00Z'));
const entrena = candidatas.map((c) => ({ regla: c.nombre, ...evaluar(caminos.get(c.nombre), ENTRENA, visiblesEntrena) }));
const elegida = entrena.filter((e) => e.retrasoDias <= 14).sort((x, y) => x.exposicion - y.exposicion || x.retrasoDias - y.retrasoDias)[0].regla;

function comparacion(periodo) {
  const [siempre, regla] = ['madura-0', elegida].map((n) => evaluar(caminos.get(n), periodo, regresiones));
  const dias = (n) => caminos.get(n).filter((d) => d.t >= periodo[0] && d.t <= periodo[1]);
  const [ds, dr] = [dias('madura-0'), dias(elegida)];
  const aporte = regresiones.map((r) => ({ origen: r.origen, d: (dr.filter((x) => afecta(r, x.v)).length - ds.filter((x) => afecta(r, x.v)).length) / ds.length, toca: [...dr, ...ds].some((x) => afecta(r, x.v)) })).filter((x) => x.toca);
  const grupos = [...agrupar(aporte, (x) => x.origen).values()];
  return {
    actualizaSiempre: corto(siempre), reglaElegida: corto(regla),
    regresionesQueCuentan: aporte.length,
    diferencia: redondo(regla.exposicion - siempre.exposicion),
    cambioPorcentual: redondo((regla.exposicion / siempre.exposicion - 1) * 100, 1),
    intervalo95Diferencia: intervalo(grupos, (m) => m.reduce((s, x) => s + x.d, 0)).map((n) => redondo(n)),
  };
}

const prueba = comparacion(PRUEBA);
const regla = {
  elegida,
  eleccion: entrena.map((e) => ({ ...corto({ ...e, regla: 0 }), regla: e.regla })),
  comprobacion: prueba,
  contrasteHasta24Noviembre: comparacion(CONTRASTE),
  todasEnComprobacion: candidatas.map((c) => ({ ...corto(evaluar(caminos.get(c.nombre), PRUEBA, regresiones)), regla: c.nombre })),
  mejora: prueba.cambioPorcentual <= -20 && prueba.intervalo95Diferencia[1] < 0,
};
const destino = new URL('./resultados.json', import.meta.url);
const previo = JSON.parse(readFileSync(destino, 'utf8'));
writeFileSync(destino, `${JSON.stringify({ ...previo, regla }, null, 1)}\n`);
console.table(entrena.map((e) => ({ ...corto({ ...e, regla: 0 }), regla: e.regla })));
console.table(regla.todasEnComprobacion);
console.log(JSON.stringify({ elegida, prueba, contraste: regla.contrasteHasta24Noviembre, mejora: regla.mejora }, null, 1));
