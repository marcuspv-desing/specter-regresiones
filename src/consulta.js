import { ErrorHerramienta } from './datos.js';
import { afecta, DIA, madura } from './regla.js';
import { comparar } from './version.js';

// WSL es Linux: también le tocan los fallos que solo nombran Linux.
const INCLUYE = { linux: ['linux'], macos: ['macos'], windows: ['windows'], wsl: ['wsl', 'linux'] };

/** Si el changelog no nombra ningún sistema, la regresión puede tocarle a cualquiera. */
export const pasaFiltro = (r, { sistema, area }) =>
  (!sistema || !r.sistemas.length || r.sistemas.some((s) => INCLUYE[sistema].includes(s))) && (!area || r.areas.includes(area));

/** De las regresiones medidas, qué porcentaje tardó más de `dias` en arreglarse. */
export function porcentajeMasLentas(datos, dias) {
  const fecha = new Map(datos.versiones.map((v) => [v.version, v.fecha && Date.parse(v.fecha)]));
  const d = datos.regresiones.filter((r) => r.origen && fecha.get(r.origen) && fecha.get(r.arreglo))
    .map((r) => (fecha.get(r.arreglo) - fecha.get(r.origen)) / DIA);
  return d.length ? Math.round((d.filter((x) => x > dias).length / d.length) * 100) : null;
}

export function consultar(datos, version, filtro = {}) {
  const ficha = datos.versiones.find((v) => v.version === version);
  const ultima = datos.versiones.filter((v) => v.fecha).at(-1);
  if (!ficha) {
    const nueva = comparar(version, ultima.version) > 0;
    throw new ErrorHerramienta(nueva
      ? `La versión ${version} es posterior a los datos, que llegan hasta la ${ultima.version}. Prueba con --en-linea.`
      : `La versión ${version} no figura en el changelog ni en npm. No se puede decir nada de ella.`);
  }
  const t = Date.parse(datos.consultado);
  const edad = (f) => (f ? Math.max(0, Math.floor((t - Date.parse(f)) / DIA)) : null);
  const describir = (v) => {
    const dias = edad(v.fecha);
    return { version: v.version, fecha: v.fecha, dias, regresiones: datos.regresiones.filter((r) => afecta(r, v.version) && pasaFiltro(r, filtro)).length, masLentas: dias === null ? null : porcentajeMasLentas(datos, dias) };
  };
  const regresiones = datos.regresiones.filter((r) => afecta(r, version) && pasaFiltro(r, filtro));
  // La regla se comprobó sin filtros, así que aquí tampoco los usa.
  const elegida = madura(datos, version, t);
  return {
    ...describir(ficha),
    regresiones,
    sinOrigen: datos.regresiones.filter((r) => !r.origen && comparar(r.arreglo, version) > 0 && pasaFiltro(r, filtro)),
    ultima: describir(ultima),
    regla: { ...describir(datos.versiones.find((v) => v.version === elegida.version)), regresiones: elegida.conocidas },
    consultado: datos.consultado,
    filtro,
  };
}
