import { readFileSync } from 'node:fs';
import { ARREGLO, extraer, leerChangelog } from './extraer.js';
import { comparar } from './version.js';

export const URL_CHANGELOG = 'https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md';
export const URL_NPM = 'https://registry.npmjs.org/@anthropic-ai/claude-code';

export class ErrorHerramienta extends Error {}

export function cargar() {
  return JSON.parse(readFileSync(new URL('../datos/regresiones.json', import.meta.url), 'utf8'));
}

/** Une el changelog con las fechas de publicación de npm. */
export function construir(md, npm, consultado) {
  const regresiones = extraer(md);
  const lineas = new Map(leerChangelog(md).map((v) => [v.version, v.lineas]));
  if (!lineas.size) throw new ErrorHerramienta('El changelog descargado no tiene el formato esperado.');
  const fechas = Object.entries(npm?.time ?? {}).filter(([v]) => /^\d+\.\d+\.\d+$/.test(v));
  if (!fechas.length) throw new ErrorHerramienta('La respuesta de npm no trae fechas de publicación.');
  const mapa = new Map(fechas);
  const todas = [...new Set([...lineas.keys(), ...mapa.keys()])].sort(comparar);
  return {
    consultado,
    fuentes: { changelog: URL_CHANGELOG, fechas: `${URL_NPM} (campo "time")` },
    versiones: todas.map((version) => ({ version, fecha: mapa.get(version) ?? null, enChangelog: lineas.has(version), arreglos: (lineas.get(version) ?? []).filter((l) => ARREGLO.test(l)).length })),
    regresiones,
  };
}

async function bajar(url) {
  let r;
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  } catch (e) {
    throw new ErrorHerramienta(`No se pudo descargar ${url}: ${e.cause?.message ?? e.message}`);
  }
  if (!r.ok) throw new ErrorHerramienta(`No se pudo descargar ${url}: respuesta ${r.status}`);
  return r.text();
}

export async function descargar(fecha = new Date()) {
  const [md, npm] = await Promise.all([bajar(URL_CHANGELOG), bajar(URL_NPM)]);
  let json;
  try { json = JSON.parse(npm); } catch { throw new ErrorHerramienta('npm devolvió una respuesta que no es JSON.'); }
  return { md, npm: json, datos: construir(md, json, fecha.toISOString()) };
}
