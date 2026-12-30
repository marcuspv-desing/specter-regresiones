const FORMA = /^v?(\d+)\.(\d+)\.(\d+)$/;

/** "v2.1.90" o "2.1.90 (Claude Code)" -> "2.1.90". Devuelve null si no es una versión completa. */
export function normalizar(texto) {
  const primera = String(texto).trim().split(/\s+/)[0];
  const m = FORMA.exec(primera);
  return m ? m.slice(1).map(Number).join('.') : null;
}

/** Compara por números: 2.1.99 va antes que 2.1.100. */
export function comparar(a, b) {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}
