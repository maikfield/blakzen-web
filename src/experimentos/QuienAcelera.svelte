<script lang="ts">
  // ¿Quién acelera el universo? La historia de la expansión para la receta de luz,
  // materia y tensión que se elija. Arriba, el tamaño del universo; abajo, qué parte de
  // la energía pone cada ingrediente. Las dos gráficas comparten el eje de tiempo.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { formatNumber } from '../lab/fisica.ts';
  import { PARTES_NUESTRAS, edad, historia, inicioAceleracion, marcha, momentoDe, receta, reparto, tamanoEn, type Receta } from '../lab/expansion.ts';

  /** Ventana de tiempo de las gráficas, en miles de millones de años respecto a hoy. */
  const T_MIN = -15, T_MAX = 20;
  /** Tope del eje de tamaños: ninguna receta pasa de ×4 dentro de la ventana. */
  const A_MAX = 4;
  /** Segundos que tarda la película en cruzar la ventana entera. */
  const DURACION = 14;
  /** Ocre de la luz. Comprobado junto al azul y el rojo del cuaderno para daltonismo. */
  const OCRE = '#b89c00';
  const TITULO_TAMANO = 'TAMAÑO DEL UNIVERSO', TITULO_REPARTO = 'REPARTO DE LA ENERGÍA';

  type Ingrediente = keyof Receta;
  const SERIES: { clave: Ingrediente; nombre: string }[] = [
    { clave: 'luz', nombre: 'luz' }, { clave: 'materia', nombre: 'materia' }, { clave: 'tension', nombre: 'tensión' },
  ];
  const RECETAS = {
    nuestra: PARTES_NUESTRAS,
    luz: { luz: 100, materia: 0, tension: 0 },
    materia: { luz: 0, materia: 100, tension: 0 },
    tension: { luz: 0, materia: 0, tension: 100 },
  } satisfies Record<string, Receta>;
  type Eleccion = keyof typeof RECETAS | 'libre';

  // La receta va en partes, como en la cocina: lo que cuenta es la proporción.
  let luz = $state(PARTES_NUESTRAS.luz);
  let materia = $state(PARTES_NUESTRAS.materia);
  let tension = $state(PARTES_NUESTRAS.tension);
  /** Momento que se mira, en miles de millones de años respecto a hoy. */
  let momento = $state(0);
  let reproduciendo = $state(false);
  /** La película se paró a medias: el botón la sigue en vez de volver a empezarla. */
  let pausada = $state(false);

  const rec = $derived(receta(luz, materia, tension));
  const vacio = $derived(rec.luz + rec.materia + rec.tension === 0);
  const hist = $derived(historia(rec, 6, T_MIN));
  /** La historia con el reparto de cada instante, lista para dibujar. */
  const curvas = $derived(hist.map((p) => ({ ...p, ...reparto(rec, p.a) })));
  const iHoy = $derived(hist.findIndex((p) => p.t >= 0));
  const eleccion: Eleccion = $derived(
    (Object.keys(RECETAS) as (keyof typeof RECETAS)[]).find((k) => RECETAS[k].luz === luz && RECETAS[k].materia === materia && RECETAS[k].tension === tension) ?? 'libre');

  const edadHoy = $derived(edad(hist));
  /** Primer momento que se puede mirar: el Big Bang o, si queda fuera, el borde de la gráfica. */
  const principio = $derived(Math.max(T_MIN, hist[0].t));
  const aGiro = $derived(inicioAceleracion(rec));
  /** Momento en que la expansión pasa de frenar a acelerar: −∞ si acelera desde siempre, +∞ si nunca. */
  const giro = $derived(aGiro === null ? Infinity : aGiro === 0 ? -Infinity : (momentoDe(hist, aGiro) ?? Infinity));

  const ahora = $derived(Math.min(T_MAX, Math.max(momento, principio)));
  const enElPrincipio = $derived(edadHoy !== null && ahora === hist[0].t);
  const tam = $derived(tamanoEn(hist, ahora) ?? 0);
  const partes = $derived(reparto(rec, tam));
  const estado = $derived(marcha(rec, tam));
  /** El deslizador va de décima en décima; su primer paso cae en el principio. */
  const minMomento = $derived(Math.floor(principio * 10) / 10);

  const num = (v: number, d = 1) => formatNumber(v, d);
  const entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const palabra = (m: -1 | 0 | 1) => (m > 0 ? 'acelera' : m < 0 ? 'frena' : 'ni frena ni acelera');
  /** «hace 6,2», «hoy» o «dentro de 5,0», en miles de millones de años. */
  const cuando = (t: number) => (Math.abs(t) < 0.05 ? 'hoy' : t < 0 ? `hace ${num(-t)}` : `dentro de ${num(t)}`);
  /** Lo mismo, tal como se rotula en el eje: «−6,2», «hoy», «+5,0». */
  const enElEje = (t: number) => (Math.abs(t) < 0.05 ? 'hoy' : `${t < 0 ? '−' : '+'}${num(Math.abs(t))}`);
  const enMillones = (t: number) => `${formatNumber(Math.round(Math.abs(t) * 10) * 100)} millones de años`;

  /** Porcentaje legible de una fracción, sin perder de vista lo muy pequeño. */
  function porciento(f: number): string {
    const p = f * 100;
    if (p === 0 || p === 100) return `${p} %`;
    if (p < 0.01) return '<0,01 %';
    if (p > 99.9) return '>99,9 %';
    return `${num(p, p < 1 ? 2 : 1)} %`;
  }

  function elegir(e: Eleccion) {
    if (e === 'libre') return;
    const r = RECETAS[e];
    luz = r.luz; materia = r.materia; tension = r.tension;
  }
  function irA(t: number) { momento = t; reproduciendo = false; pausada = false; }
  function alternar() {
    if (reproduciendo) { reproduciendo = false; pausada = true; return; }
    if (!pausada) momento = principio;
    pausada = false; reproduciendo = true;
  }

  /** Márgenes del área de dibujo. Con sitio, a la derecha van los rótulos de cada línea. */
  const lados = (ancho: number) => ({ izq: 46, der: ancho - (ancho >= 560 ? 80 : 16) });

  function apuntar(px: number, _py: number, ancho: number) {
    const { izq, der } = lados(ancho);
    const t = T_MIN + ((px - izq) / (der - izq)) * (T_MAX - T_MIN);
    irA(entre(Math.round(t * 10) / 10, principio, T_MAX));
  }

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    const color: Record<Ingrediente, string> = { luz: OCRE, materia: c.acento, tension: c.marca };
    const FUERTE = `600 ${MONO}`;
    const fino = (v: number) => Math.round(v) + 0.5;

    return (x, w, h, _t, dt) => {
      if (reproduciendo) {
        momento = Math.min(T_MAX, Math.max(momento, principio) + (dt * (T_MAX - T_MIN)) / DURACION);
        if (momento >= T_MAX) reproduciendo = false;
      }
      const t0 = ahora, a0 = tam, pa = partes, pts = curvas, hoy = iHoy, nace = edadHoy === null ? null : hist[0].t;
      const { izq, der } = lados(w), ancha = der < w - 16;
      const gx = (t: number) => izq + ((t - T_MIN) / (T_MAX - T_MIN)) * (der - izq);
      x.lineCap = 'butt'; x.lineJoin = 'round'; x.setLineDash([]); x.globalAlpha = 1;
      x.font = MONO; x.textAlign = 'left'; x.textBaseline = 'alphabetic';

      // La leyenda de abajo ocupa las filas que le hagan falta. Cada entrada reserva el
      // ancho de su valor más largo para que nada baile al mover el momento.
      const anchoNombre = SERIES.map((s) => x.measureText(`${s.nombre} `).width);
      const anchos = SERIES.map((s) => 20 + x.measureText(`${s.nombre} <0,01 %`).width);
      const todas = anchos.reduce((suma, ancho) => suma + ancho, 16 * (SERIES.length - 1));
      let cx = 16 + x.measureText(TITULO_REPARTO).width + 24, fila = 0;
      // Si caben juntas en una fila pero no al lado del título, bajan las tres a la vez.
      if (cx + todas > w - 12 && 16 + todas <= w - 12) { fila = 1; cx = 16; }
      const sitio = anchos.map((ancho) => {
        if (cx > 16 && cx + ancho > w - 12) { fila++; cx = 16; }
        const lugar = { x: cx, fila };
        cx += ancho + 16;
        return lugar;
      });

      // Dos gráficas, una sobre otra, con el mismo eje de tiempo.
      const sup1 = 40, inf2 = h - 46, cabecera = 18 + (fila + 1) * 20 + 8;
      const alto1 = Math.round((inf2 - sup1 - cabecera) * 0.62), inf1 = sup1 + alto1;
      const sup2 = inf1 + cabecera, alto2 = inf2 - sup2;
      const y1 = (a: number) => inf1 - (a / A_MAX) * alto1;
      const y2 = (f: number) => inf2 - f * alto2;
      const enAmbas = (pinta: (arriba: number, alto: number) => void) => { pinta(sup1, alto1); pinta(sup2, alto2); };
      const raya = (xa: number, ya: number, xb: number, yb: number, tinta: string) => {
        x.strokeStyle = tinta; x.lineWidth = 1; x.beginPath(); x.moveTo(xa, ya); x.lineTo(xb, yb); x.stroke();
      };

      // Antes del principio no hay universo que dibujar.
      if (nace !== null && nace > T_MIN) {
        x.globalAlpha = 0.4; x.fillStyle = c.linea;
        enAmbas((arriba, alto) => x.fillRect(izq, arriba, gx(nace) - izq, alto));
        x.globalAlpha = 1;
      }
      // Banda roja: el tramo en que la expansión acelera.
      const xGiro = gx(Math.max(giro, T_MIN));
      if (giro < T_MAX) {
        x.globalAlpha = 0.08; x.fillStyle = c.marca;
        enAmbas((arriba, alto) => x.fillRect(xGiro, arriba, der - xGiro, alto));
        x.globalAlpha = 1;
      }

      // Rejilla y ejes, a lápiz fino.
      for (let a = 1; a <= A_MAX; a++) raya(izq, fino(y1(a)), der, fino(y1(a)), c.linea);
      for (const f of [0.5, 1]) raya(izq, fino(y2(f)), der, fino(y2(f)), c.linea);
      for (const t of [-10, 0, 10, 20]) enAmbas((arriba, alto) => raya(fino(gx(t)), arriba, fino(gx(t)), arriba + alto, t === 0 ? c.fuerte : c.linea));
      raya(izq, fino(inf1), der, fino(inf1), c.fuerte);
      raya(izq, fino(inf2), der, fino(inf2), c.fuerte);
      x.fillStyle = c.suave; x.textAlign = 'right'; x.textBaseline = 'middle';
      for (let a = 1; a <= A_MAX; a++) x.fillText(`×${a}`, izq - 8, y1(a));
      for (const f of [0, 0.5, 1]) x.fillText(`${f * 100} %`, izq - 8, y2(f));

      // El momento elegido cruza las dos gráficas, por detrás de las curvas.
      const xm = gx(t0);
      raya(fino(xm), sup1, fino(xm), inf1, c.tinta);
      raya(fino(xm), sup2, fino(xm), inf2 + 6, c.tinta);

      // Curvas: continuas hasta hoy y discontinuas en lo que está por venir.
      const xs = pts.map((p) => gx(p.t));
      const curva = (y: (i: number) => number, tinta: string, arriba: number, alto: number, borde: boolean) => {
        const camino = (i0: number, i1: number) => { x.beginPath(); for (let i = i0; i <= i1; i++) x.lineTo(xs[i], y(i)); x.stroke(); };
        x.save();
        x.beginPath(); x.rect(izq, arriba - 3, der - izq, alto + 6); x.clip();
        x.lineCap = 'round';
        // Un borde del color del fondo separa las líneas que se pisan.
        if (borde) {
          x.strokeStyle = c.papel; x.lineWidth = 5; camino(0, pts.length - 1);
          if (giro < T_MAX) {
            x.save();
            x.beginPath(); x.rect(xGiro, arriba, der - xGiro, alto); x.clip();
            x.globalAlpha = 0.08; x.strokeStyle = c.marca; camino(0, pts.length - 1);
            x.restore();
          }
        }
        x.strokeStyle = tinta; x.lineWidth = 2;
        camino(0, hoy);
        x.lineCap = 'butt'; x.setLineDash([5, 5]);
        camino(hoy, pts.length - 1);
        x.restore();
      };
      curva((i) => y1(pts[i].a), c.tinta, sup1, alto1, false);
      for (const s of [...SERIES].reverse()) curva((i) => y2(pts[i][s.clave]), color[s.clave], sup2, alto2, true);

      // Rótulos con el fondo de donde caen, para que las rayas no los crucen.
      const rotulo = (texto: string, px: number, py: number, tinta: string, enBanda: boolean) => {
        x.lineWidth = 5; x.strokeStyle = c.papel; x.strokeText(texto, px, py);
        if (enBanda) { x.globalAlpha = 0.08; x.strokeStyle = c.marca; x.strokeText(texto, px, py); x.globalAlpha = 1; }
        x.fillStyle = tinta; x.fillText(texto, px, py);
      };
      const punto = (px: number, py: number, radio: number, tinta: string) => {
        x.fillStyle = c.papel; x.beginPath(); x.arc(px, py, radio + 2, 0, Math.PI * 2); x.fill();
        x.fillStyle = tinta; x.beginPath(); x.arc(px, py, radio, 0, Math.PI * 2); x.fill();
      };

      // Qué hace la expansión en cada tramo.
      x.font = MONO; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
      const tramo = (texto: string, ta: number, tb: number, enBanda: boolean) => {
        const xa = gx(Math.max(ta, T_MIN)), xb = gx(Math.min(tb, T_MAX));
        if (xb - xa >= x.measureText(texto).width + 16) rotulo(texto, (xa + xb) / 2, sup1 + 18, c.suave, enBanda);
      };
      const desde = nace ?? -Infinity;
      if (vacio) tramo('ni frena ni acelera', desde, T_MAX, false);
      else {
        if (giro > desde) tramo('frena', desde, giro, false);
        if (giro < T_MAX) tramo('acelera', Math.max(giro, desde), T_MAX, true);
      }

      // El punto en que empieza a acelerar, a lápiz rojo.
      if (aGiro !== null && giro >= T_MIN && giro <= T_MAX && aGiro <= A_MAX) {
        const mx = gx(giro), my = y1(aGiro), texto = 'empieza a acelerar';
        punto(mx, my, 5, c.marca);
        // A la izquierda, sobre la curva, si cabe sin pisar el borde ni la franja del principio:
        // en una línea o, si no, en dos. Como último recurso, a la derecha y por debajo.
        const sitioLibre = mx - 10 - Math.max(izq + 8, nace === null ? 0 : gx(nace)) + 4;
        const [linea1, linea2] = ['empieza a', 'acelerar'];
        if (x.measureText(texto).width <= sitioLibre) { x.textAlign = 'right'; rotulo(texto, mx - 10, my - 9, c.tinta, false); }
        else if (Math.max(x.measureText(linea1).width, x.measureText(linea2).width) <= sitioLibre) {
          x.textAlign = 'right';
          rotulo(linea1, mx - 10, my - 24, c.tinta, false); rotulo(linea2, mx - 10, my - 9, c.tinta, false);
        } else { x.textAlign = 'left'; rotulo(texto, mx + 10, Math.min(my + 18, inf1 - 6), c.tinta, true); }
      }

      // Con sitio a la derecha, cada línea lleva su nombre donde acaba.
      if (ancha) {
        const aFin = tamanoEn(hist, T_MAX) ?? 0, fin = reparto(rec, aFin);
        x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = c.tinta;
        x.fillText(`×${num(aFin)}`, der + 10, entre(y1(aFin), sup1 + 6, inf1 - 6));
        const nombres = SERIES.map((s) => ({ ...s, y: y2(fin[s.clave]) })).sort((p, q) => p.y - q.y);
        for (let i = 1; i < nombres.length; i++) nombres[i].y = Math.max(nombres[i].y, nombres[i - 1].y + 14);
        for (let i = nombres.length - 1, tope = inf2; i >= 0; i--, tope -= 14) nombres[i].y = Math.min(nombres[i].y, tope);
        for (const n of nombres) {
          x.strokeStyle = color[n.clave]; x.lineWidth = 2; x.beginPath(); x.moveTo(der + 8, n.y); x.lineTo(der + 18, n.y); x.stroke();
          x.fillStyle = c.suave; x.fillText(n.nombre, der + 23, n.y);
        }
      }

      // Los valores en el momento elegido.
      punto(xm, y1(Math.min(a0, A_MAX)), 4.5, c.tinta);
      for (const s of [...SERIES].reverse()) punto(xm, y2(pa[s.clave]), 4, color[s.clave]);

      // Eje de tiempo. La etiqueta del momento manda; después el Big Bang y, donde quepan, las marcas.
      x.font = FUERTE; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      const yEje = inf2 + 20, textoAhora = enElPrincipio ? 'Big Bang' : enElEje(t0);
      const anchoAhora = x.measureText(textoAhora).width + 14;
      const xAhora = entre(xm, anchoAhora / 2 + 2, w - anchoAhora / 2 - 2);
      const ocupado: [number, number][] = [[xAhora - anchoAhora / 2 - 4, xAhora + anchoAhora / 2 + 4]];
      x.font = MONO;
      const marca = (texto: string, centro: number, tinta: string) => {
        const medio = x.measureText(texto).width / 2;
        if (ocupado.some(([p, q]) => centro + medio > p && centro - medio < q)) return false;
        ocupado.push([centro - medio - 6, centro + medio + 6]);
        x.fillStyle = tinta; x.fillText(texto, centro, yEje);
        return true;
      };
      if (nace !== null) {
        const medio = x.measureText('Big Bang').width / 2;
        if (nace >= T_MIN) {
          raya(fino(gx(nace)), inf2, fino(gx(nace)), inf2 + 5, c.tinta);
          marca('Big Bang', Math.max(gx(nace), medio + 4), c.tinta);
        } else if (marca('Big Bang', izq + 10 + medio, c.tinta)) {
          // El principio queda más atrás que la gráfica: una flecha lo señala.
          x.beginPath(); x.moveTo(izq - 2, yEje - 4); x.lineTo(izq + 5, yEje - 8); x.lineTo(izq + 5, yEje); x.closePath(); x.fill();
        }
      }
      for (const [t, texto] of [[0, 'hoy'], [-10, '−10'], [10, '+10'], [20, '+20']] as const) {
        raya(fino(gx(t)), inf2, fino(gx(t)), inf2 + 4, c.fuerte);
        marca(texto, gx(t), t === 0 ? c.tinta : c.suave);
      }
      x.fillStyle = c.suave; x.fillText('miles de millones de años', (izq + der) / 2, h - 8);
      // La etiqueta del momento, en negativo, como un cursor sobre el eje.
      const xa = xAhora - anchoAhora / 2, ya = yEje - 14, r = 4;
      x.fillStyle = c.tinta; x.beginPath();
      x.moveTo(xa + r, ya); x.arcTo(xa + anchoAhora, ya, xa + anchoAhora, ya + 20, r); x.arcTo(xa + anchoAhora, ya + 20, xa, ya + 20, r);
      x.arcTo(xa, ya + 20, xa, ya, r); x.arcTo(xa, ya, xa + anchoAhora, ya, r); x.closePath(); x.fill();
      x.font = FUERTE; x.fillStyle = c.papel; x.fillText(textoAhora, xAhora, yEje);

      // Cabeceras: el título de cada gráfica y lo que marca en el momento elegido.
      x.textAlign = 'left';
      x.font = MONO; x.fillStyle = c.suave; x.fillText(TITULO_TAMANO, 16, 25);
      let px = 16 + x.measureText(TITULO_TAMANO).width + 12;
      const tamano = `×${num(a0, 2)}`, marchaAhora = ` · ${palabra(estado)}`;
      x.font = FUERTE; x.fillStyle = c.tinta; x.fillText(tamano, px, 25);
      px += x.measureText(tamano).width;
      x.font = MONO; x.fillStyle = c.suave;
      if (px + x.measureText(marchaAhora).width <= w - 12) x.fillText(marchaAhora, px, 25);
      const base = (f: number) => inf1 + 18 + f * 20 + 14;
      x.fillText(TITULO_REPARTO, 16, base(0));
      SERIES.forEach((s, i) => {
        const ex = sitio[i].x, by = base(sitio[i].fila);
        x.strokeStyle = color[s.clave]; x.lineWidth = 2; x.lineCap = 'round';
        x.beginPath(); x.moveTo(ex + 1, by - 4); x.lineTo(ex + 13, by - 4); x.stroke();
        x.font = MONO; x.fillStyle = c.suave; x.fillText(s.nombre, ex + 20, by);
        x.font = FUERTE; x.fillStyle = c.tinta; x.fillText(porciento(pa[s.clave]), ex + 20 + anchoNombre[i], by);
      });
    };
  };

  const jefe = $derived(SERIES.reduce((mayor, s) => (partes[s.clave] > partes[mayor.clave] ? s : mayor)));
  const lecturas = $derived([
    edadHoy === null
      ? { etiqueta: 'Edad del universo', valor: 'sin principio', pista: 'nunca tuvo tamaño cero' }
      : { etiqueta: 'Edad del universo', valor: num(edadHoy), pista: 'miles de millones de años' },
    aGiro === null
      ? { etiqueta: 'Empieza a acelerar', valor: 'nunca', pista: 'no hay tensión que empuje' }
      : aGiro === 0
        ? { etiqueta: 'Empieza a acelerar', valor: 'desde siempre', pista: 'no hay nada que frene' }
        : { etiqueta: 'Empieza a acelerar', valor: Number.isFinite(giro) ? cuando(giro) : 'muy tarde', pista: `con tamaño ×${num(aGiro, 2)}` },
    { etiqueta: 'La expansión', valor: palabra(estado), pista: `${enElPrincipio ? 'en el Big Bang' : cuando(ahora)} · tamaño ×${num(tam, 2)}` },
    vacio
      ? { etiqueta: 'Quién manda', valor: 'nadie', pista: 'el universo está vacío' }
      : { etiqueta: 'Quién manda', valor: jefe.nombre, pista: `el ${porciento(partes[jefe.clave])} de la energía` },
  ]);

  /** Los mismos datos de las gráficas, en una tabla. */
  const tabla = $derived.by(() => {
    const fila = (nombre: string, t: number, a: number, expansion = palabra(marcha(rec, a))) => {
      const p = reparto(rec, a);
      return { nombre, t, cuando: cuando(t), tam: `×${num(a, 2)}`, luz: porciento(p.luz), materia: porciento(p.materia), tension: porciento(p.tension), expansion };
    };
    const hitos = [fila('Hoy', 0, 1), fila('Fin de la gráfica', T_MAX, tamanoEn(hist, T_MAX) ?? 0)];
    if (edadHoy !== null) hitos.push(fila('Big Bang', -edadHoy, 0));
    if (aGiro && Number.isFinite(giro)) hitos.push(fila('Empieza a acelerar', giro, aGiro, 'deja de frenar'));
    return [...hitos.sort((p, q) => p.t - q.t), fila('Momento elegido', ahora, tam)];
  });

  const descripcion = $derived(
    `Historia de la expansión de un universo con ${porciento(rec.luz)} de luz, ${porciento(rec.materia)} de materia y ${porciento(rec.tension)} de tensión. `
    + (edadHoy === null ? 'No tiene principio. ' : `Empezó hace ${enMillones(edadHoy)}. `)
    + (aGiro === null ? 'Su expansión nunca acelera. ' : aGiro === 0 ? 'Su expansión acelera desde siempre. '
      : Number.isFinite(giro) ? `Su expansión empieza a acelerar ${Math.abs(giro) < 0.05 ? 'hoy' : `${giro < 0 ? 'hace' : 'dentro de'} ${enMillones(giro)}`}. ` : '')
    + `En el momento elegido, ${enElPrincipio ? 'el Big Bang' : cuando(ahora)}, mide ×${num(tam, 2)} y ${palabra(estado)}.`);
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} {apuntar} alto={540} {descripcion}
      pie="×1 es el tamaño de hoy · línea discontinua: lo que está por venir" />
    <div class="tarjeta tiempo-exp">
      <Deslizador etiqueta="Momento" pista="En miles de millones de años. También puedes tocar o arrastrar en la gráfica."
        bind:valor={() => Math.max(momento, minMomento), irA} min={minMomento} max={T_MAX} paso={0.1}
        lectura={enElPrincipio ? 'Big Bang' : cuando(ahora)} />
      <div class="acciones-exp">
        <button type="button" class="boton principal" onclick={alternar}>{reproduciendo ? 'Pausar' : pausada ? 'Seguir' : 'Ver la historia'}</button>
        <button type="button" class="boton" onclick={() => irA(0)}>Volver a hoy</button>
      </div>
    </div>
    <details class="datos-exp">
      <summary>Ver los datos en una tabla</summary>
      <div class="rollo">
        <table class="tabla" aria-label="Datos de la gráfica">
          <thead>
            <tr><th scope="col">Momento</th><th scope="col">Cuándo</th><th scope="col">Tamaño</th><th scope="col">Luz</th>
              <th scope="col">Materia</th><th scope="col">Tensión</th><th scope="col">La expansión</th></tr>
          </thead>
          <tbody>
            {#each tabla as f (f.nombre)}
              <tr><th scope="row">{f.nombre}</th><td>{f.cuando}</td><td>{f.tam}</td><td>{f.luz}</td><td>{f.materia}</td><td>{f.tension}</td><td>{f.expansion}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p>Tiempos en miles de millones de años; tamaños respecto al de hoy.</p>
    </details>
  {/snippet}
  {#snippet panel()}
    <Selector etiqueta="Receta" bind:valor={() => eleccion, elegir} opciones={[
      { valor: 'nuestra', texto: 'La nuestra' }, { valor: 'luz', texto: 'Solo luz' },
      { valor: 'materia', texto: 'Solo materia' }, { valor: 'tension', texto: 'Solo tensión' },
    ]} />
    <Deslizador etiqueta="Luz" pista="Se diluye y además se estira." bind:valor={() => Math.round(luz), (v) => (luz = v)}
      min={0} max={100} lectura={porciento(rec.luz)} minimo="nada" maximo="100 partes" />
    <Deslizador etiqueta="Materia" pista="Solo se diluye." bind:valor={materia} min={0} max={100} lectura={porciento(rec.materia)} />
    <Deslizador etiqueta="Tensión de la tela" pista="No se diluye: es de la propia tela." bind:valor={tension}
      min={0} max={100} lectura={porciento(rec.tension)} />
    <Lecturas datos={lecturas} />
  {/snippet}
  {#snippet observa()}
    Con solo luz o solo materia la curva se tumba: la expansión siempre frena. Solo la tensión de la tela la dobla hacia
    arriba, porque es lo único que no se diluye cuando el espacio crece. En nuestro universo la materia frenó la expansión
    durante unos 7.600 millones de años, hasta que la tensión pasó de un tercio del total, hace unos 6.200 millones. La luz
    solo mandó los primeros 50.000 años, el pico pegado al Big Bang, y hoy no llega al 0,01 %.
  {/snippet}
</Experimento>
