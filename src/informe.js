import { ESPERA } from './regla.js';
import { comparar } from './version.js';

// El texto viene de fuera: se quitan los caracteres que pueden alterar la terminal.
export const limpio = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ');

const fecha = (iso) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const hace = (d) => (d === 0 ? 'hace menos de un día' : `hace ${d} ${d === 1 ? 'día' : 'días'}`);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

function linea(r) {
  const donde = r.sistemas.length ? r.sistemas.join(', ') : 'sistema no indicado';
  return [
    `  ${r.origen ? `desde ${r.origen}, ` : ''}arreglada en ${r.arreglo}${r.parcial ? ' (solo en parte)' : ''}  [${r.areas.join(', ')}; ${donde}]`,
    `    ${limpio(r.texto)}`,
  ].join('\n');
}

const sinDeclarar = (v, filtrado) => [
  `Sin regresiones declaradas hasta hoy${filtrado ? ' con ese filtro' : ''}.`,
  ...(v.masLentas ? [`Salió ${hace(v.dias)}, y el ${v.masLentas} % de las regresiones medidas tardó más que eso en arreglarse.`] : []),
].join(' ');

export function informe(c, { ahora = new Date(), enLinea = false } = {}) {
  const s = [];
  const filtros = [c.filtro.sistema && `sistema ${c.filtro.sistema}`, c.filtro.area && `área ${c.filtro.area}`].filter(Boolean);
  s.push(`Claude Code ${c.version}${c.fecha ? `, publicada el ${fecha(c.fecha)}` : ' (sin fecha de publicación en npm)'}${filtros.length ? `  [filtro: ${filtros.join(', ')}]` : ''}`);
  s.push(`Datos consultados el ${fecha(c.consultado)}${enLinea ? '' : ' (incluidos, sin usar la red)'}.`);
  const viejos = Math.floor((ahora - new Date(c.consultado)) / 86_400_000);
  if (viejos > 7) s.push(`AVISO: los datos tienen ${viejos} días. Lo declarado después no aparece; usa --en-linea.`);
  s.push('');

  if (c.regresiones.length) {
    s.push(`${plural(c.regresiones.length, 'regresión declarada afecta', 'regresiones declaradas afectan')} a esta versión:`, '');
    s.push(...c.regresiones.map(linea), '');
    const tope = c.regresiones.map((r) => r.arreglo).sort(comparar).at(-1);
    s.push(c.regresiones.some((r) => r.parcial)
      ? `Desde la ${tope} están arregladas, salvo las marcadas como arregladas solo en parte.`
      : `Desde la ${tope} están todas arregladas.`);
  } else {
    s.push(sinDeclarar(c, filtros.length), 'Eso no quiere decir que no tenga fallos.');
  }
  if (c.sinOrigen.length) {
    s.push('', c.sinOrigen.length === 1
      ? '1 regresión más podría afectarla: se arregló después, pero el changelog no dice cuándo empezó.'
      : `${c.sinOrigen.length} regresiones más podrían afectarla: se arreglaron después, pero el changelog no dice cuándo empezaron.`);
    s.push(...c.sinOrigen.map(linea));
  }

  s.push('', '¿Actualizar o esperar?');
  if (c.ultima.version === c.version) s.push('  Ya tienes la última versión que conocen los datos.');
  else {
    s.push(`  Última versión: ${c.ultima.version}. ${sinDeclarar(c.ultima, filtros.length)}`);
    const conocidas = plural(c.regla.regresiones, 'regresión conocida', 'regresiones conocidas') + (filtros.length ? ' (en total, sin el filtro)' : '');
    s.push(c.regla.version === c.version
      ? `  Regla de esperar ${ESPERA} días: quedarte en la ${c.version}, con ${conocidas}.`
      : `  Regla de esperar ${ESPERA} días: pasar a la ${c.regla.version}, publicada ${hace(c.regla.dias)}, con ${conocidas}.`);
    s.push('  Esperar también retrasa cientos de arreglos, incluidos los de seguridad. La prueba de la regla está en estudio/README.md.');
  }
  s.push('', 'Solo se ven regresiones que Anthropic declaró y ya arregló. Las que siguen abiertas no aparecen.');
  return s.join('\n');
}
