// Dibujos en vivo del mock: tinta azul y roja sobre papel.
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const estado = { lambda: null };

function preparar(c) {
  const r = c.getBoundingClientRect(), d = devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, r.width, r.height];
}

const dibujos = {
  onda(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    const ac = css('--acento'), ma = css('--marca');
    x.strokeStyle = css('--linea'); x.lineWidth = 1;
    for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    const lam = estado.lambda ?? (90 + 50 * Math.sin(t / 2200));
    for (const [col, fase, amp] of [[ac, 0, .28], [ma, Math.PI / 2, .14]]) {
      x.strokeStyle = col; x.lineWidth = col === ac ? 2.5 : 1.5; x.beginPath();
      for (let i = 0; i <= w; i += 2) {
        const env = Math.exp(-Math.pow((i - w / 2) / (w * .32), 2));
        x.lineTo(i, h / 2 + Math.sin(i / lam * 2 * Math.PI - t / 300 + fase) * h * amp * env);
      }
      x.stroke();
    }
    x.fillStyle = css('--suave'); x.font = '12px ui-monospace,Menlo,monospace';
    x.fillText('λ = ' + Math.round(lam * 5) + ' nm', 16, 24);
  },
  manta(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h); x.strokeStyle = css('--acento'); x.lineWidth = 1;
    const cx = w / 2, cy = h / 2, k = 1 + .5 * Math.sin(t / 1400);
    const p = (px, py) => { const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) + 1, f = k * 900 / (d + 40); return [px - dx / d * f * .4, py - dy / d * f * .4]; };
    for (let j = 0; j <= 10; j++) { x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(...p(i / 40 * w, j / 10 * h)); x.stroke(); }
    for (let i = 0; i <= 16; i++) { x.beginPath(); for (let j = 0; j <= 20; j++) x.lineTo(...p(i / 16 * w, j / 20 * h)); x.stroke(); }
  },
  redshift(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    const z = (Math.sin(t / 1600) + 1) / 2;
    const g = x.createLinearGradient(0, 0, w, 0);
    ['#6a3cff', '#2f6bff', '#19c3e6', '#2ccf6a', '#f2d23b', '#ff8a1f', '#e8332a'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
    x.fillStyle = g; x.fillRect(16, h / 2 - 22, w - 32, 44);
    x.fillStyle = css('--superficie');
    for (const b of [.22, .41, .63]) { const px = 16 + (w - 32) * (b + z * .25); x.fillRect(px - 2, h / 2 - 22, 4, 44); }
    x.fillStyle = css('--suave'); x.font = '12px ui-monospace,Menlo,monospace'; x.fillText('z = ' + (z * .6).toFixed(2), 16, h - 18);
  },
  burbujas(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    const cols = [css('--acento'), css('--marca'), css('--suave')];
    for (let i = 0; i < 9; i++) {
      const s = (t / 4000 + i * .37) % 1, r = 8 + s * 46, px = (i * 97 % 100) / 100 * w, py = (i * 53 % 100) / 100 * h;
      x.globalAlpha = 1 - s; x.strokeStyle = cols[i % 3]; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.stroke();
    }
    x.globalAlpha = 1;
  },
  // Malla deformada por un pliegue gaussiano; la energía viene del control (0–100).
  mantaEnergia(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    const e = (estado.energia ?? 40) / 100, ac = css('--acento'), ma = css('--marca');
    // Plano (u, v) en [-1, 1] visto en perspectiva; el pliegue hunde la tela hacia abajo.
    const cu = Math.sin(t / 2600) * .06, cv = .05;
    const ancho = .5 - e * .42, prof = e * h * .5;
    const lejos = h * .2, cerca = h * .78;
    const p = (u, v) => {
      const d2 = (u - cu) ** 2 + (v - cv) ** 2;
      const z = prof * Math.exp(-d2 / (2 * ancho * ancho));
      const k = (v + 1) / 2, esc = .55 + .45 * k;
      return [w / 2 + u * w * .46 * esc, lejos + k * (cerca - lejos) + z * esc];
    };
    const N = 20, M = 140;
    for (let j = 0; j <= N; j++) {
      const v = -1 + 2 * j / N; x.globalAlpha = .35 + .65 * (j / N);
      x.strokeStyle = j % 5 ? css('--linea-fuerte') : ac; x.lineWidth = j % 5 ? 1 : 1.4; x.beginPath();
      for (let i = 0; i <= M; i++) x.lineTo(...p(-1 + 2 * i / M, v)); x.stroke();
    }
    for (let i = 0; i <= N; i++) {
      const u = -1 + 2 * i / N; x.strokeStyle = i % 5 ? css('--linea-fuerte') : ac; x.lineWidth = i % 5 ? 1 : 1.4;
      for (let j = 0; j < M; j++) { const v0 = -1 + 2 * j / M, v1 = -1 + 2 * (j + 1) / M; x.globalAlpha = .35 + .65 * ((v0 + 1) / 2); x.beginPath(); x.moveTo(...p(u, v0)); x.lineTo(...p(u, v1)); x.stroke(); }
    }
    x.globalAlpha = 1;
    if (e > .97) { const [qx, qy] = p(cu, cv); x.fillStyle = css('--tinta'); x.beginPath(); x.arc(qx, qy, 7 + Math.sin(t / 120) * 2, 0, Math.PI * 2); x.fill(); x.strokeStyle = ma; x.lineWidth = 2; x.beginPath(); x.arc(qx, qy, 18, 0, Math.PI * 2); x.stroke(); }
    const salida = document.querySelector('[data-curvatura]');
    if (salida) salida.textContent = e > .97 ? 'el tejido se rompe' : (e / ancho).toFixed(2);
  },
  espectro(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    x.strokeStyle = css('--acento'); x.lineWidth = 2; x.beginPath();
    for (let i = 0; i <= w; i += 1.5) { const f = .02 + Math.pow(i / w, 2) * .5; x.lineTo(i, h / 2 + Math.sin(i * f - t / 400) * h * .28); }
    x.stroke(); x.fillStyle = css('--suave'); x.font = '11px ui-monospace,Menlo,monospace';
    x.fillText('radio', 12, h - 12); x.fillText('gamma', w - 52, h - 12);
  },
  escalera(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    const n = 6, s = Math.floor(t / 700) % (n + 2);
    for (let i = 0; i < n; i++) { const y = 18 + i * (h - 36) / n; x.strokeStyle = i === s ? css('--marca') : css('--linea-fuerte'); x.lineWidth = i === s ? 2.5 : 1; x.beginPath(); x.moveTo(w * .2 + i * 14, y); x.lineTo(w * .8 - i * 14, y); x.stroke(); }
  },
  eras(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    x.strokeStyle = css('--tinta'); x.lineWidth = 1; x.beginPath(); x.moveTo(12, h / 2); x.lineTo(w - 12, h / 2); x.stroke();
    x.font = '11px ui-monospace,Menlo,monospace'; x.fillStyle = css('--suave');
    for (let k = 0; k <= 10; k++) { const px = 12 + k / 10 * (w - 24); x.beginPath(); x.moveTo(px, h / 2 - (k % 5 ? 5 : 10)); x.lineTo(px, h / 2 + (k % 5 ? 5 : 10)); x.stroke(); if (k % 5 === 0) x.fillText('10^' + k * 10, px - 12, h / 2 + 26); }
    const m = ((t / 5000) % 1) * (w - 24) + 12; x.fillStyle = css('--marca'); x.beginPath(); x.arc(m, h / 2, 5, 0, Math.PI * 2); x.fill();
  },
  espejos(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    x.strokeStyle = css('--tinta'); x.lineWidth = 3; x.strokeRect(14, 14, w - 28, h - 28);
    x.strokeStyle = css('--acento'); x.lineWidth = 1.5; x.beginPath();
    let px = 20, py = h / 2, vx = 3.1, vy = 2.3; x.moveTo(px, py);
    const pasos = Math.floor(t / 8) % 900;
    for (let i = 0; i < pasos; i++) { px += vx; py += vy; if (px < 16 || px > w - 16) vx *= -1; if (py < 16 || py > h - 16) vy *= -1; if (i > pasos - 260) x.lineTo(px, py); else x.moveTo(px, py); }
    x.stroke();
  },
  // Captura esquemática del mapa: contorno aproximado y ríos.
  mapa(c, t) {
    const [x, w, h] = preparar(c); x.clearRect(0, 0, w, h);
    const s = Math.min(w / 1.3, h) * .9, ox = (w - s * 1.25) / 2, oy = (h - s) / 2;
    const P = (a, b) => [ox + a * s * 1.25, oy + b * s];
    const borde = [[.08,.12],[.3,.06],[.55,.08],[.72,.1],[.86,.2],[.8,.34],[.72,.5],[.66,.66],[.56,.82],[.4,.9],[.26,.84],[.18,.7],[.1,.56],[.14,.36],[.06,.24]];
    x.fillStyle = '#131417'; x.strokeStyle = '#3d424a'; x.lineWidth = 1.5; x.beginPath(); borde.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...P(...q))); x.closePath(); x.fill(); x.stroke();
    const rios = [[[.2,.2],[.35,.28],[.5,.3],[.62,.34]],[[.25,.45],[.4,.42],[.55,.44],[.68,.42]],[[.22,.62],[.38,.6],[.5,.66]],[[.3,.78],[.42,.74],[.56,.76]],[[.5,.18],[.62,.24],[.74,.3]]];
    x.strokeStyle = '#2f8bff'; x.lineWidth = 2;
    rios.forEach(r => { x.beginPath(); r.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...P(...q))); x.stroke(); });
    [[.36,.29],[.47,.43],[.4,.61],[.6,.25],[.48,.75],[.3,.46]].forEach(([a,b], i) => { const [px, py] = P(a,b), r = 4 + 2 * Math.sin(t / 500 + i); x.fillStyle = i % 3 ? '#00e5c3' : '#ffb020'; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); });
    x.fillStyle = '#9aa1a9'; x.font = '12px ui-monospace,Menlo,monospace'; x.fillText('Embalses 54 % · Ríos 3 en aviso · captura esquemática', 16, h - 16);
  }
};

const lienzos = [...document.querySelectorAll('canvas[data-dibujo]')].map(c => [c, c.dataset.dibujo]);
(function bucle(t) { lienzos.forEach(([c, n]) => dibujos[n](c, t)); requestAnimationFrame(bucle); })(0);

const control = document.querySelector('input[data-lambda]');
if (control) {
  const salida = document.querySelector('[data-lambda-salida]');
  const poner = () => { estado.lambda = +control.value / 5; salida.textContent = control.value + ' nm'; };
  control.addEventListener('input', poner); poner();
}

const energia = document.querySelector('input[data-energia]');
if (energia) {
  const salida = document.querySelector('[data-energia-salida]');
  const poner = () => { estado.energia = +energia.value; salida.textContent = energia.value + ' %'; };
  energia.addEventListener('input', poner); poner();
  document.querySelector('[data-reiniciar]')?.addEventListener('click', () => { energia.value = 40; poner(); });
  document.querySelector('[data-maximo]')?.addEventListener('click', () => { energia.value = 100; poner(); });
}

// Filtros del catálogo del Lab
document.querySelectorAll('.filtros button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.filtros button').forEach(o => o.setAttribute('aria-pressed', o === b));
  document.querySelectorAll('.catalogo .exp').forEach(e => { e.style.display = (b.dataset.f === 'todo' || e.dataset.cat === b.dataset.f) ? '' : 'none'; });
}));
