import { comparar } from './version.js';

export const DIA = 86_400_000;
/** Días de espera elegidos en estudio/regla.js con datos anteriores al periodo de comprobación. */
export const ESPERA = 10;

export const afecta = (r, version) => r.origen !== null && comparar(r.origen, version) <= 0 && comparar(version, r.arreglo) < 0;

/**
 * De las versiones con al menos `espera` días, la que tiene menos regresiones conocidas en el momento `t`.
 * En empate, la más nueva. Nunca propone bajar de versión.
 */
export function madura(datos, actual, t, espera = ESPERA) {
  const fecha = new Map(datos.versiones.map((v) => [v.version, v.fecha ? Date.parse(v.fecha) : null]));
  const conocidas = datos.regresiones.filter((r) => fecha.get(r.arreglo) !== null && fecha.get(r.arreglo) <= t);
  let mejor = null;
  let menos = Infinity;
  for (const { version } of datos.versiones) {
    const c = comparar(version, actual);
    const f = fecha.get(version);
    if (c < 0 || (c > 0 && (f === null || f > t - espera * DIA))) continue;
    const n = conocidas.filter((r) => afecta(r, version)).length;
    if (n <= menos) [mejor, menos] = [version, n];
  }
  return mejor === null ? null : { version: mejor, conocidas: menos };
}
