// Mide la duración de las regresiones y escribe estudio/resultados.json (parte "duracion").
import { readFileSync, writeFileSync } from 'node:fs';
import { cargar } from '../src/datos.js';
import { comparar } from '../src/version.js';
import { agrupar, intervalo, percentil, redondo } from './estadistica.js';

const DIA = 86_400_000;
const datos = cargar();
const fecha = new Map(datos.versiones.map((v) => [v.version, v.fecha && Date.parse(v.fecha)]));
// Solo cuentan como paso las versiones que se publicaron en npm.
const orden = new Map(datos.versiones.filter((v) => v.fecha).map((v, i) => [v.version, i]));

const conOrigen = datos.regresiones.filter((r) => r.origen);
// Sin fecha de publicación no hay duración: se cuentan aparte, no se estima.
const medidas = conOrigen.filter((r) => fecha.get(r.origen) && fecha.get(r.arreglo)).map((r) => ({
  ...r,
  versiones: orden.get(r.arreglo) - orden.get(r.origen),
  dias: (fecha.get(r.arreglo) - fecha.get(r.origen)) / DIA,
}));
if (medidas.some((r) => !(r.versiones > 0 && r.dias > 0))) throw new Error('Hay una regresión sin fechas válidas.');

function resumen(lista) {
  const grupos = [...agrupar(lista, (r) => r.origen).values()];
  const una = (campo) => {
    const x = lista.map((r) => r[campo]);
    return {
      mediana: redondo(percentil(x, 0.5)),
      intervalo95Mediana: intervalo(grupos, (m) => percentil(m.map((r) => r[campo]), 0.5)).map((n) => redondo(n)),
      p25: redondo(percentil(x, 0.25)), p75: redondo(percentil(x, 0.75)), p90: redondo(percentil(x, 0.9)),
      minimo: redondo(Math.min(...x)), maximo: redondo(Math.max(...x)),
    };
  };
  return {
    casos: lista.length, versionesDeOrigen: grupos.length,
    enVersiones: una('versiones'), enDias: una('dias'),
    arregladasEnLaSiguienteVersion: lista.filter((r) => r.versiones === 1).length,
    arregladasEn7Dias: lista.filter((r) => r.dias <= 7).length,
    arregladasEn14Dias: lista.filter((r) => r.dias <= 14).length,
  };
}

const ultima = Math.max(...[...fecha.values()].filter(Boolean));
const contar = (campo, vacio) => {
  const c = {};
  for (const r of datos.regresiones) for (const k of (r[campo].length ? r[campo] : [vacio])) {
    c[k] ??= { regresiones: 0, medidas: 0, dias: [] };
    c[k].regresiones++;
  }
  for (const r of medidas) for (const k of (r[campo].length ? r[campo] : [vacio])) { c[k].medidas++; c[k].dias.push(r.dias); }
  return Object.fromEntries(Object.entries(c).sort((a, b) => b[1].regresiones - a[1].regresiones)
    .map(([k, v]) => [k, { regresiones: v.regresiones, medidas: v.medidas, medianaDias: v.medidas >= 5 ? redondo(percentil(v.dias, 0.5)) : null }]));
};

const versionesChangelog = datos.versiones.filter((v) => v.enChangelog).length;
const duracion = {
  corte: { ultimaVersion: datos.versiones.at(-1).version, publicada: datos.versiones.at(-1).fecha, consultado: datos.consultado, sha256Changelog: datos.sha256Changelog },
  corpus: {
    versionesEnChangelog: versionesChangelog,
    lineasDeArreglo: datos.versiones.reduce((s, v) => s + v.arreglos, 0),
    regresiones: datos.regresiones.length,
    declaradas: datos.regresiones.filter((r) => r.tipo === 'declarada').length,
    fechadas: datos.regresiones.filter((r) => r.tipo === 'fechada').length,
    conOrigen: conOrigen.length,
    sinOrigen: datos.regresiones.length - conOrigen.length,
    medidas: medidas.length,
    origenNoPublicado: conOrigen.filter((r) => !fecha.get(r.origen)).map((r) => r.origen),
  },
  todas: resumen(medidas),
  soloDeclaradas: resumen(medidas.filter((r) => r.tipo === 'declarada')),
  // Las de origen reciente solo se ven si se arreglaron pronto: acortan la mediana.
  origenHace60DiasOMas: resumen(medidas.filter((r) => ultima - fecha.get(r.origen) >= 60 * DIA)),
  porArea: contar('areas', 'otra'),
  porSistema: contar('sistemas', 'no indicado'),
  versionesQueMasRompieron: [...agrupar(medidas, (r) => r.origen)].map(([version, l]) => ({ version, regresiones: l.length }))
    .sort((a, b) => b.regresiones - a.regresiones || comparar(b.version, a.version)).slice(0, 5),
  masLargas: [...medidas].sort((a, b) => b.dias - a.dias).slice(0, 5).map((r) => ({ origen: r.origen, arreglo: r.arreglo, dias: redondo(r.dias, 1), versiones: r.versiones })),
};

const destino = new URL('./resultados.json', import.meta.url);
let previo = {};
try { previo = JSON.parse(readFileSync(destino, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
writeFileSync(destino, `${JSON.stringify({ ...previo, duracion }, null, 1)}\n`);
writeFileSync(new URL('./duraciones.csv', import.meta.url), ['origen,arreglo,versiones,dias,tipo,parcial,sistemas,areas',
  ...medidas.map((r) => [r.origen, r.arreglo, r.versiones, r.dias.toFixed(2), r.tipo, r.parcial ? 'si' : 'no', r.sistemas.join('+'), r.areas.join('+')].join(','))].join('\n') + '\n');
console.log(JSON.stringify(duracion, null, 1));
