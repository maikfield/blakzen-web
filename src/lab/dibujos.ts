// Dibujos del Lab: tinta azul y roja sobre papel. Cada dibujo es una función pura de
// (lienzo, tiempo, parámetros); los componentes deciden el bucle y los controles.

export type Parametros = Record<string, number | undefined>;
export type Dibujo = (c: HTMLCanvasElement, t: number, p: Parametros) => void;

const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const MONO = '12px "JetBrains Mono Variable", ui-monospace, monospace';

function preparar(c: HTMLCanvasElement): [CanvasRenderingContext2D, number, number] {
  const r = c.getBoundingClientRect();
  const d = devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) {
    c.width = Math.round(r.width * d);
    c.height = Math.round(r.height * d);
  }
  const x = c.getContext('2d')!;
  x.setTransform(d, 0, 0, d, 0, 0);
  x.clearRect(0, 0, r.width, r.height);
  return [x, r.width, r.height];
}

/** Onda de un fotón. `lambda` en nm (380–750); sin ella, la onda respira sola. */
const onda: Dibujo = (c, t, p) => {
  const [x, w, h] = preparar(c);
  const ac = css('--acento'), ma = css('--marca');
  x.strokeStyle = css('--linea'); x.lineWidth = 1;
  for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
  x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  const lam = p.lambda !== undefined ? p.lambda / 5 : 90 + 50 * Math.sin(t / 2200);
  for (const [col, fase, amp] of [[ac, 0, .28], [ma, Math.PI / 2, .14]] as const) {
    x.strokeStyle = col; x.lineWidth = col === ac ? 2.5 : 1.5; x.beginPath();
    for (let i = 0; i <= w; i += 2) {
      const env = Math.exp(-Math.pow((i - w / 2) / (w * .32), 2));
      x.lineTo(i, h / 2 + Math.sin(i / lam * 2 * Math.PI - t / 300 + fase) * h * amp * env);
    }
    x.stroke();
  }
  x.fillStyle = css('--suave'); x.font = MONO;
  x.fillText('λ = ' + Math.round(lam * 5) + ' nm', 16, 24);
};

/** Malla que respira hacia un centro: el Big Bang como manta arrugada. */
const manta: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  x.strokeStyle = css('--acento'); x.lineWidth = 1;
  const cx = w / 2, cy = h / 2, k = 1 + .5 * Math.sin(t / 1400);
  const q = (px: number, py: number): [number, number] => {
    const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) + 1, f = k * 900 / (d + 40);
    return [px - dx / d * f * .4, py - dy / d * f * .4];
  };
  for (let j = 0; j <= 10; j++) { x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(...q(i / 40 * w, j / 10 * h)); x.stroke(); }
  for (let i = 0; i <= 16; i++) { x.beginPath(); for (let j = 0; j <= 20; j++) x.lineTo(...q(i / 16 * w, j / 20 * h)); x.stroke(); }
};

/** Espectro con líneas que se desplazan al rojo. */
const redshift: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  const z = (Math.sin(t / 1600) + 1) / 2;
  const g = x.createLinearGradient(0, 0, w, 0);
  ['#6a3cff', '#2f6bff', '#19c3e6', '#2ccf6a', '#f2d23b', '#ff8a1f', '#e8332a'].forEach((col, i, a) => g.addColorStop(i / (a.length - 1), col));
  x.fillStyle = g; x.fillRect(16, h / 2 - 22, w - 32, 44);
  x.fillStyle = css('--superficie');
  for (const b of [.22, .41, .63]) { const px = 16 + (w - 32) * (b + z * .25); x.fillRect(px - 2, h / 2 - 22, 4, 44); }
  x.fillStyle = css('--suave'); x.font = MONO; x.fillText('z = ' + (z * .6).toFixed(2), 16, h - 18);
};

/** Universos burbuja que nacen y se desvanecen. */
const burbujas: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  const cols = [css('--acento'), css('--marca'), css('--suave')];
  for (let i = 0; i < 9; i++) {
    const s = (t / 4000 + i * .37) % 1, r = 8 + s * 46, px = (i * 97 % 100) / 100 * w, py = (i * 53 % 100) / 100 * h;
    x.globalAlpha = 1 - s; x.strokeStyle = cols[i % 3]; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.stroke();
  }
  x.globalAlpha = 1;
};

/**
 * La manta interactiva: plano en perspectiva hundido por un pliegue gaussiano.
 * `energia` de 0 a 100; al máximo el tejido se rompe.
 */
const mantaEnergia: Dibujo = (c, t, p) => {
  const [x, w, h] = preparar(c);
  const e = (p.energia ?? 40) / 100, ac = css('--acento');
  const cu = Math.sin(t / 2600) * .06, cv = .05;
  const ancho = .5 - e * .42, prof = e * h * .5;
  const lejos = h * .2, cerca = h * .78;
  const q = (u: number, v: number): [number, number] => {
    const d2 = (u - cu) ** 2 + (v - cv) ** 2;
    const z = prof * Math.exp(-d2 / (2 * ancho * ancho));
    const k = (v + 1) / 2, esc = .55 + .45 * k;
    return [w / 2 + u * w * .46 * esc, lejos + k * (cerca - lejos) + z * esc];
  };
  const N = 20, M = 140, fuerte = css('--linea-fuerte');
  for (let j = 0; j <= N; j++) {
    const v = -1 + 2 * j / N; x.globalAlpha = .35 + .65 * (j / N);
    x.strokeStyle = j % 5 ? fuerte : ac; x.lineWidth = j % 5 ? 1 : 1.4; x.beginPath();
    for (let i = 0; i <= M; i++) x.lineTo(...q(-1 + 2 * i / M, v));
    x.stroke();
  }
  for (let i = 0; i <= N; i++) {
    const u = -1 + 2 * i / N; x.strokeStyle = i % 5 ? fuerte : ac; x.lineWidth = i % 5 ? 1 : 1.4;
    for (let j = 0; j < M; j++) {
      const v0 = -1 + 2 * j / M, v1 = -1 + 2 * (j + 1) / M;
      x.globalAlpha = .35 + .65 * ((v0 + 1) / 2); x.beginPath(); x.moveTo(...q(u, v0)); x.lineTo(...q(u, v1)); x.stroke();
    }
  }
  x.globalAlpha = 1;
  if (e > .97) {
    const [qx, qy] = q(cu, cv);
    x.fillStyle = css('--tinta'); x.beginPath(); x.arc(qx, qy, 7 + Math.sin(t / 120) * 2, 0, Math.PI * 2); x.fill();
    x.strokeStyle = css('--marca'); x.lineWidth = 2; x.beginPath(); x.arc(qx, qy, 18, 0, Math.PI * 2); x.stroke();
  }
};

const espectro: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  x.strokeStyle = css('--acento'); x.lineWidth = 2; x.beginPath();
  for (let i = 0; i <= w; i += 1.5) { const f = .02 + Math.pow(i / w, 2) * .5; x.lineTo(i, h / 2 + Math.sin(i * f - t / 400) * h * .28); }
  x.stroke(); x.fillStyle = css('--suave'); x.font = MONO;
  x.fillText('radio', 12, h - 12); x.fillText('gamma', w - 52, h - 12);
};

const escalera: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  const n = 6, s = Math.floor(t / 700) % (n + 2);
  for (let i = 0; i < n; i++) {
    const y = 18 + i * (h - 36) / n;
    x.strokeStyle = i === s ? css('--marca') : css('--linea-fuerte'); x.lineWidth = i === s ? 2.5 : 1;
    x.beginPath(); x.moveTo(w * .2 + i * 14, y); x.lineTo(w * .8 - i * 14, y); x.stroke();
  }
};

const eras: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  x.strokeStyle = css('--tinta'); x.lineWidth = 1; x.beginPath(); x.moveTo(12, h / 2); x.lineTo(w - 12, h / 2); x.stroke();
  x.font = MONO; x.fillStyle = css('--suave');
  for (let k = 0; k <= 10; k++) {
    const px = 12 + k / 10 * (w - 24);
    x.beginPath(); x.moveTo(px, h / 2 - (k % 5 ? 5 : 10)); x.lineTo(px, h / 2 + (k % 5 ? 5 : 10)); x.stroke();
    if (k % 5 === 0) x.fillText('10^' + k * 10, px - 12, h / 2 + 26);
  }
  const m = ((t / 5000) % 1) * (w - 24) + 12;
  x.fillStyle = css('--marca'); x.beginPath(); x.arc(m, h / 2, 5, 0, Math.PI * 2); x.fill();
};

const espejos: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  x.strokeStyle = css('--tinta'); x.lineWidth = 3; x.strokeRect(14, 14, w - 28, h - 28);
  x.strokeStyle = css('--acento'); x.lineWidth = 1.5; x.beginPath();
  let px = 20, py = h / 2, vx = 3.1, vy = 2.3; x.moveTo(px, py);
  const pasos = Math.floor(t / 8) % 900;
  for (let i = 0; i < pasos; i++) {
    px += vx; py += vy;
    if (px < 16 || px > w - 16) vx *= -1;
    if (py < 16 || py > h - 16) vy *= -1;
    if (i > pasos - 260) x.lineTo(px, py); else x.moveTo(px, py);
  }
  x.stroke();
};

/** Historia de la expansión: frena (azul) hasta que la tensión de la tela la acelera (rojo). */
const aceleracion: Dibujo = (c, t) => {
  const [x, w, h] = preparar(c);
  // a(τ) ∝ senh^(2/3)(τ): materia y tensión. Deja de frenar donde senh²(τ) = 1/2.
  const FIN = 2.5, GIRO = Math.asinh(Math.SQRT1_2);
  const a = (u: number) => Math.sinh(u) ** (2 / 3), tope = a(FIN);
  const px = (u: number) => 16 + (u / FIN) * (w - 32), py = (u: number) => h - 20 - (a(u) / tope) * (h - 52);
  x.strokeStyle = css('--linea-fuerte'); x.lineWidth = 1;
  x.beginPath(); x.moveTo(16, h - 20); x.lineTo(w - 16, h - 20); x.stroke();
  x.lineWidth = 2.5; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [tinta, u0, u1] of [[css('--acento'), 0, GIRO], [css('--marca'), GIRO, FIN]] as const) {
    x.strokeStyle = tinta; x.beginPath();
    for (let i = 0; i <= 60; i++) { const u = u0 + ((u1 - u0) * i) / 60; x.lineTo(px(u), py(u)); }
    x.stroke();
  }
  const u = ((t / 6000) % 1) * FIN;
  x.fillStyle = css('--superficie'); x.beginPath(); x.arc(px(u), py(u), 7, 0, Math.PI * 2); x.fill();
  x.fillStyle = css('--tinta'); x.beginPath(); x.arc(px(u), py(u), 5, 0, Math.PI * 2); x.fill();
  x.fillStyle = css('--suave'); x.font = MONO; x.fillText(u < GIRO ? 'frena' : 'acelera', 16, 24);
};

export const dibujos = { onda, manta, redshift, burbujas, mantaEnergia, espectro, escalera, eras, espejos, aceleracion } satisfies Record<string, Dibujo>;
export type NombreDibujo = keyof typeof dibujos;
