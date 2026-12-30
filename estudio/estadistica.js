/** Percentil con interpolación lineal. */
export function percentil(valores, p) {
  if (!valores.length) return null;
  const x = [...valores].sort((a, b) => a - b);
  const i = (x.length - 1) * p;
  const b = Math.floor(i);
  return x[b] + (x[Math.min(b + 1, x.length - 1)] - x[b]) * (i - b);
}

/** Generador con semilla: el mismo resultado en cada ejecución. */
export function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Intervalo del 95 % remuestreando grupos enteros (las regresiones de una misma versión van juntas). */
export function intervalo(grupos, calculo, veces = 10_000) {
  const r = azar(2026);
  const salidas = [];
  for (let i = 0; i < veces; i++) {
    const muestra = [];
    for (let j = 0; j < grupos.length; j++) muestra.push(...grupos[Math.floor(r() * grupos.length)]);
    salidas.push(calculo(muestra));
  }
  return [percentil(salidas, 0.025), percentil(salidas, 0.975)];
}

export const agrupar = (lista, clave) => {
  const m = new Map();
  for (const x of lista) m.set(clave(x), [...(m.get(clave(x)) ?? []), x]);
  return m;
};

export const redondo = (n, d = 2) => (n === null ? null : Number(n.toFixed(d)));
