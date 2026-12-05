// Historia de la expansión de un universo plano con tres ingredientes, según las
// ecuaciones de Friedmann. Los tiempos van en miles de millones de años respecto a
// hoy (negativos hacia el pasado) y los tamaños, respecto al de hoy (a = 1).
//
// Cada ingrediente se diluye a su manera cuando el espacio crece: la luz como a⁻⁴
// (se reparte y además se estira), la materia como a⁻³ (solo se reparte) y la
// tensión de la tela, la constante cosmológica, no se diluye.

/** Tiempo de Hubble, 1/H0, para H0 = 67,7 km/s/Mpc. Con él nuestro universo sale con 13,8. */
export const T_HUBBLE = 14.45;

/** Cuánto pone cada ingrediente: en partes sueltas o, ya repartido, en fracciones que suman 1. */
export interface Receta { luz: number; materia: number; tension: number }

/** Nuestro universo, en partes: la luz (fotones y neutrinos) es hoy el 0,009 %. */
export const PARTES_NUESTRAS: Receta = { luz: 0.009, materia: 31, tension: 69 };

/** Pasa de partes a fracciones que suman 1. Sin nada dentro, el universo queda vacío. */
export function receta(luz: number, materia: number, tension: number): Receta {
  const s = luz + materia + tension;
  return s > 0 ? { luz: luz / s, materia: materia / s, tension: tension / s } : { luz: 0, materia: 0, tension: 0 };
}

const vacia = (r: Receta) => r.luz + r.materia + r.tension === 0;

/** Reparto de la energía cuando el universo tenía tamaño a. */
export function reparto(r: Receta, a: number): Receta {
  // Las densidades van multiplicadas por a⁴ para que no revienten en a = 0.
  const l = r.luz, m = r.materia * a, t = r.tension * a ** 4, s = l + m + t;
  if (s > 0) return { luz: l / s, materia: m / s, tension: t / s };
  // En el mismo Big Bang manda lo que más despacio se diluye de lo que haya.
  if (r.materia > 0) return { luz: 0, materia: 1, tension: 0 };
  return { luz: 0, materia: 0, tension: r.tension > 0 ? 1 : 0 };
}

/**
 * Marcha de la expansión cuando el universo tiene tamaño a: −1 si frena, 1 si acelera
 * y 0 si ni lo uno ni lo otro. Sale de ä/a ∝ tensión − materia/(2a³) − luz/a⁴: la luz
 * y la materia tiran hacia atrás y solo la tensión empuja.
 */
export function marcha(r: Receta, a: number): -1 | 0 | 1 {
  const b = Math.max(a, 1e-9);
  const f = r.tension * b ** 4 - (r.materia * b) / 2 - r.luz;
  return f > 0 ? 1 : f < 0 ? -1 : 0;
}

/** Tamaño al que la expansión empieza a acelerar: 0 si acelera desde siempre, null si nunca. */
export function inicioAceleracion(r: Receta): number | null {
  if (r.tension <= 0) return null;
  if (r.luz + r.materia <= 0) return 0;
  // f(a) = tensión·a⁴ − materia·a/2 − luz es convexa y cruza el cero una sola vez.
  const f = (a: number) => r.tension * a ** 4 - (r.materia * a) / 2 - r.luz;
  let bajo = 0, alto = 1;
  while (f(alto) < 0) alto *= 2;
  for (let i = 0; i < 60; i++) {
    const medio = (bajo + alto) / 2;
    if (f(medio) < 0) bajo = medio; else alto = medio;
  }
  return (bajo + alto) / 2;
}

export interface Punto { t: number; a: number }

/** dt/da en unidades del tiempo de Hubble: lo que tarda el universo en crecer un poco más. */
function dtda(r: Receta, a: number): number {
  if (vacia(r)) return 1; // sin nada dentro crece a ritmo fijo
  if (a === 0) return 0;
  return a / Math.sqrt(r.luz + r.materia * a + r.tension * a ** 4);
}

/**
 * Historia a(t): puntos del más antiguo al más futuro, hasta el tamaño aMax. Empieza
 * en el Big Bang (a = 0), salvo con solo tensión: esa receta no tiene principio y la
 * historia arranca en tMin.
 */
export function historia(r: Receta, aMax = 6, tMin = -40): Punto[] {
  if (r.tension > 0 && r.luz + r.materia === 0) {
    // a(t) = e^(H·t): nunca fue cero. Hoy (t = 0) es uno de los puntos.
    const ritmo = Math.sqrt(r.tension) / T_HUBBLE, tFin = Math.log(aMax) / ritmo, n = 200;
    const tiempos = [
      ...Array.from({ length: n + 1 }, (_, i) => tMin * (1 - i / n)),
      ...Array.from({ length: n }, (_, i) => (tFin * (i + 1)) / n),
    ];
    return tiempos.map((t) => ({ t, a: Math.exp(ritmo * t) }));
  }
  // Nodos densos cerca del Big Bang, donde todo cambia deprisa, y uniformes después de hoy.
  const ANTES = 400, DESPUES = 400;
  const nodos: number[] = [];
  for (let i = 0; i <= ANTES; i++) nodos.push((i / ANTES) ** 2);
  for (let i = 1; i <= DESPUES; i++) nodos.push(1 + ((aMax - 1) * i) / DESPUES);
  // Tiempo acumulado desde el Big Bang, con la regla de Simpson en cada tramo.
  const acumulado = [0];
  for (let i = 1; i < nodos.length; i++) {
    const a0 = nodos[i - 1], a1 = nodos[i];
    acumulado.push(acumulado[i - 1] + ((a1 - a0) / 6) * (dtda(r, a0) + 4 * dtda(r, (a0 + a1) / 2) + dtda(r, a1)));
  }
  const hoy = acumulado[ANTES];
  return nodos.map((a, i) => ({ t: T_HUBBLE * (acumulado[i] - hoy), a }));
}

/** Busca el tramo [i, i + 1] de la historia que contiene el valor v de la clave. */
function tramo(h: Punto[], clave: 't' | 'a', v: number): number {
  let i = 0, j = h.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (h[m][clave] <= v) i = m; else j = m;
  }
  return i;
}

/** Tamaño del universo en el momento t, o null si todavía no existía. */
export function tamanoEn(h: Punto[], t: number): number | null {
  if (t < h[0].t) return null;
  const fin = h[h.length - 1];
  if (t >= fin.t) return fin.a;
  const i = tramo(h, 't', t), p = h[i], q = h[i + 1];
  return p.a + ((q.a - p.a) * (t - p.t)) / (q.t - p.t);
}

/** Momento en que el universo alcanza el tamaño a, o null si queda fuera de la historia. */
export function momentoDe(h: Punto[], a: number): number | null {
  if (a < h[0].a || a > h[h.length - 1].a) return null;
  const i = tramo(h, 'a', a), p = h[i], q = h[i + 1];
  return p.t + ((q.t - p.t) * (a - p.a)) / (q.a - p.a);
}

/** Edad del universo, del Big Bang a hoy, o null si la receta no tiene principio. */
export function edad(h: Punto[]): number | null {
  return h[0].a === 0 ? -h[0].t : null;
}
