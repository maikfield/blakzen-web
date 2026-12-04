// Bucle de dibujo de un experimento: corrige la densidad de píxeles, sigue el tamaño
// del lienzo y solo anima mientras se ve. Medidas en píxeles CSS, tiempo en segundos.

export type DibujoEscena = (x: CanvasRenderingContext2D, ancho: number, alto: number, t: number, dt: number) => void;

export function escena(lienzo: HTMLCanvasElement, dibujar: () => DibujoEscena): () => void {
  const x = lienzo.getContext('2d')!;
  let ancho = 1, alto = 1, visible = false, id = 0, ultimo = 0, t = 0;

  const medir = () => {
    const r = lienzo.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    ancho = Math.max(1, Math.round(r.width));
    alto = Math.max(1, Math.round(r.height));
    lienzo.width = Math.round(ancho * d);
    lienzo.height = Math.round(alto * d);
    x.setTransform(d, 0, 0, d, 0, 0);
  };

  const paso = (ahora: number) => {
    const dt = ultimo ? Math.min((ahora - ultimo) / 1000, 0.05) : 0;
    ultimo = ahora;
    t += dt;
    x.clearRect(0, 0, ancho, alto);
    dibujar()(x, ancho, alto, t, dt);
    if (visible) id = requestAnimationFrame(paso);
  };

  const tam = new ResizeObserver(medir);
  tam.observe(lienzo);
  medir();
  const vista = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cancelAnimationFrame(id);
    ultimo = 0;
    if (visible) id = requestAnimationFrame(paso);
  });
  vista.observe(lienzo);

  return () => { tam.disconnect(); vista.disconnect(); cancelAnimationFrame(id); };
}

/** Tintas del cuaderno, leídas de las variables CSS (se leen una vez por lienzo). */
export function tintas() {
  const c = getComputedStyle(document.documentElement);
  const v = (n: string) => c.getPropertyValue(n).trim();
  return {
    papel: v('--superficie'), tinta: v('--tinta'), suave: v('--suave'),
    linea: v('--linea'), fuerte: v('--linea-fuerte'), acento: v('--acento'), marca: v('--marca'),
  };
}

export const MONO = '12px "JetBrains Mono Variable", ui-monospace, monospace';

/** Generador pseudoaleatorio con semilla, para que cada visita dibuje lo mismo. */
export function azar(semilla: number) {
  return () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
}
