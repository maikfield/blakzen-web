<script lang="ts">
  // Espectrógrafo virtual: cada fuente tiene su «código de barras» de líneas a longitudes de onda reales.
  // El perfil se calcula con una rendija de anchura finita (resolución): las líneas se ensanchan y,
  // si están más juntas que la resolución, se funden en una sola.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { H_ALPHA_NM, colorForWavelength, formatNumber } from '../lab/fisica.ts';

  type Fuente = 'sol' | 'sodio' | 'hidrogeno' | 'neon' | 'fluorescente' | 'incandescente';
  /** Línea espectral: λ en nm, intensidad relativa, origen y anchura intrínseca opcional (nm). */
  type Linea = { nm: number; f: number; el: string; ancho?: number };
  type Datos = {
    nombre: string; tipo: 'absorcion' | 'emision' | 'continuo';
    /** Temperatura del continuo (cuerpo negro) y su peso frente a las líneas; 0 = sin continuo. */
    temp: number; continuo: number;
    lineas: Linea[];
    /** Bandas anchas (fósforos): centro, anchura y peso. */
    bandas?: { nm: number; ancho: number; f: number }[];
    revela: string; detalle: string;
  };

  const MIN_NM = 380, MAX_NM = 750, PASO_NM = 0.1;

  // Longitudes de onda de laboratorio (aire), redondeadas a 0,01 nm. Intensidades aproximadas.
  const FUENTES: Record<Fuente, Datos> = {
    sol: {
      nombre: 'Sol', tipo: 'absorcion', temp: 5772, continuo: 1,
      lineas: [
        { nm: 393.37, f: .9, el: 'Ca II (K)', ancho: 1.5 }, { nm: 396.85, f: .85, el: 'Ca II (H)', ancho: 1.3 },
        { nm: 410.17, f: .45, el: 'Hδ', ancho: .3 }, { nm: 430.79, f: .5, el: 'Fe/CH (G)', ancho: .25 },
        { nm: 434.05, f: .5, el: 'Hγ', ancho: .3 }, { nm: 486.13, f: .6, el: 'Hβ (F)', ancho: .35 },
        { nm: 516.73, f: .45, el: 'Mg (b₄)', ancho: .12 }, { nm: 517.27, f: .5, el: 'Mg (b₂)', ancho: .13 }, { nm: 518.36, f: .55, el: 'Mg (b₁)', ancho: .15 },
        { nm: 527.04, f: .4, el: 'Fe (E)', ancho: .1 }, { nm: 588.99, f: .7, el: 'Na (D₂)', ancho: .08 }, { nm: 589.59, f: .65, el: 'Na (D₁)', ancho: .07 },
        { nm: 627.66, f: .3, el: 'O₂ atmosférico (a)', ancho: .2 }, { nm: H_ALPHA_NM, f: .75, el: 'Hα (C)', ancho: .4 },
        { nm: 686.72, f: .65, el: 'O₂ atmosférico (B)', ancho: .5 },
      ],
      revela: 'Ca, H, Fe, Mg, Na', detalle: 'una superficie caliente (~5 800 K) tras un gas más frío que absorbe',
    },
    sodio: {
      nombre: 'Farola de sodio', tipo: 'emision', temp: 0, continuo: 0,
      lineas: [
        { nm: 588.99, f: 1, el: 'Na (D₂)' }, { nm: 589.59, f: .5, el: 'Na (D₁)' },
        { nm: 568.82, f: .03, el: 'Na' }, { nm: 498.28, f: .015, el: 'Na' }, { nm: 615.42, f: .02, el: 'Na' }, { nm: 616.07, f: .025, el: 'Na' },
      ],
      revela: 'sodio', detalle: 'vapor de sodio a baja presión: casi toda la luz sale en el doblete D',
    },
    hidrogeno: {
      nombre: 'Tubo de hidrógeno', tipo: 'emision', temp: 0, continuo: 0,
      lineas: [
        { nm: H_ALPHA_NM, f: 1, el: 'Hα (n 3→2)' }, { nm: 486.13, f: .36, el: 'Hβ (n 4→2)' },
        { nm: 434.05, f: .16, el: 'Hγ (n 5→2)' }, { nm: 410.17, f: .08, el: 'Hδ (n 6→2)' }, { nm: 397.01, f: .045, el: 'Hε (n 7→2)' },
      ],
      revela: 'hidrógeno', detalle: 'la serie de Balmer: saltos del electrón al nivel n = 2',
    },
    neon: {
      nombre: 'Tubo de neón', tipo: 'emision', temp: 0, continuo: 0,
      lineas: [
        { nm: 540.06, f: .12, el: 'Ne' }, { nm: 585.25, f: .75, el: 'Ne' }, { nm: 588.19, f: .35, el: 'Ne' }, { nm: 594.48, f: .45, el: 'Ne' },
        { nm: 597.55, f: .12, el: 'Ne' }, { nm: 603.00, f: .2, el: 'Ne' }, { nm: 607.43, f: .35, el: 'Ne' }, { nm: 609.62, f: .45, el: 'Ne' },
        { nm: 614.31, f: .6, el: 'Ne' }, { nm: 616.36, f: .25, el: 'Ne' }, { nm: 621.73, f: .25, el: 'Ne' }, { nm: 626.65, f: .45, el: 'Ne' },
        { nm: 630.48, f: .3, el: 'Ne' }, { nm: 633.44, f: .5, el: 'Ne' }, { nm: 638.30, f: .55, el: 'Ne' }, { nm: 640.22, f: 1, el: 'Ne' },
        { nm: 650.65, f: .6, el: 'Ne' }, { nm: 659.90, f: .3, el: 'Ne' }, { nm: 667.83, f: .4, el: 'Ne' }, { nm: 671.70, f: .3, el: 'Ne' },
        { nm: 692.95, f: .45, el: 'Ne' }, { nm: 703.24, f: .55, el: 'Ne' }, { nm: 717.39, f: .2, el: 'Ne' }, { nm: 724.52, f: .3, el: 'Ne' },
      ],
      revela: 'neón', detalle: 'decenas de líneas rojas y naranjas: por eso el neón brilla rojizo',
    },
    fluorescente: {
      nombre: 'Tubo fluorescente', tipo: 'emision', temp: 0, continuo: 0,
      lineas: [
        { nm: 404.66, f: .25, el: 'Hg' }, { nm: 435.83, f: .6, el: 'Hg' }, { nm: 546.07, f: 1, el: 'Hg' },
        { nm: 576.96, f: .2, el: 'Hg' }, { nm: 579.07, f: .22, el: 'Hg' },
        { nm: 487.7, f: .25, el: 'fósforo Tb³⁺' }, { nm: 543.5, f: .45, el: 'fósforo Tb³⁺' }, { nm: 611.6, f: .9, el: 'fósforo Eu³⁺' },
      ],
      bandas: [{ nm: 450, ancho: 30, f: .05 }, { nm: 590, ancho: 40, f: .04 }],
      revela: 'mercurio + fósforos', detalle: 'el mercurio emite en UV y el recubrimiento lo reconvierte en visible',
    },
    incandescente: {
      nombre: 'Bombilla incandescente', tipo: 'continuo', temp: 2700, continuo: 1, lineas: [],
      revela: 'solo temperatura', detalle: 'un sólido caliente (~2 700 K): espectro continuo, sin líneas',
    },
  };

  let fuente = $state<Fuente>('sol');
  let resolucion = $state(0.4); // anchura de la rendija (FWHM) en nm

  const N = Math.round((MAX_NM - MIN_NM) / PASO_NM) + 1;
  const lambda = (i: number) => MIN_NM + i * PASO_NM;

  /** Radiancia de cuerpo negro (Planck) en unidades arbitrarias; hc/k = 1,4388·10⁷ nm·K. */
  const planck = (nm: number, T: number) => 1 / (nm ** 5 * (Math.exp(1.4388e7 / (nm * T)) - 1));

  /** Perfil espectral normalizado (0–1) y su descomposición en continuo y absorción, para pintarlo. */
  function calcular(d: Datos, fwhm: number) {
    const cont = new Float32Array(N), abs = new Float32Array(N), emi = new Float32Array(N), total = new Float32Array(N);
    if (d.temp > 0) {
      let max = 0;
      for (let i = 0; i < N; i++) { cont[i] = planck(lambda(i), d.temp); max = Math.max(max, cont[i]); }
      for (let i = 0; i < N; i++) cont[i] = cont[i] / max * d.continuo;
    }
    for (const b of d.bandas ?? []) {
      const s = b.ancho / 2.355;
      for (let i = 0; i < N; i++) emi[i] += b.f * Math.exp(-((lambda(i) - b.nm) ** 2) / (2 * s * s));
    }
    for (const l of d.lineas) {
      // Anchura observada = intrínseca ⊕ instrumental. El área (anchura equivalente) se conserva:
      // con peor resolución la línea es más ancha y menos profunda.
      const intr = l.ancho ?? 0.05;
      const ef = Math.hypot(intr, fwhm), s = ef / 2.355, alt = l.f * intr / ef;
      const i0 = Math.max(0, Math.floor((l.nm - 4 * ef - MIN_NM) / PASO_NM)), i1 = Math.min(N - 1, Math.ceil((l.nm + 4 * ef - MIN_NM) / PASO_NM));
      for (let i = i0; i <= i1; i++) {
        const g = Math.exp(-((lambda(i) - l.nm) ** 2) / (2 * s * s));
        if (d.tipo === 'absorcion') abs[i] += alt * g; else emi[i] += alt * g;
      }
    }
    let max = 0;
    for (let i = 0; i < N; i++) {
      abs[i] = Math.min(.97, abs[i]);
      total[i] = cont[i] * (1 - abs[i]) + emi[i];
      max = Math.max(max, total[i]);
    }
    if (max > 0) for (let i = 0; i < N; i++) { total[i] /= max; cont[i] /= max; emi[i] /= max; }
    return { cont, abs, emi, total };
  }

  /** Cuenta los rasgos que el instrumento separa: máximos (emisión) o mínimos (absorción) con contraste suficiente. */
  function rasgos(p: Float32Array, absorcion: boolean) {
    const v = absorcion ? Array.from(p, (y) => -y) : Array.from(p);
    let n = 0;
    const ven = Math.round(3 / PASO_NM);
    for (let i = 1; i < N - 1; i++) {
      if (!(v[i] > v[i - 1] && v[i] >= v[i + 1])) continue;
      // Prominencia: cuánto sobresale respecto al valle más alto a cada lado (en ±3 nm).
      let izq = v[i], der = v[i];
      for (let k = i - 1; k >= Math.max(0, i - ven); k--) izq = Math.min(izq, v[k]);
      for (let k = i + 1; k <= Math.min(N - 1, i + ven); k++) der = Math.min(der, v[k]);
      if (v[i] - Math.max(izq, der) > (absorcion ? .03 : .01)) n++;
    }
    return n;
  }

  const datos = $derived(FUENTES[fuente]);
  const perfil = $derived(calcular(datos, resolucion));
  const resueltas = $derived(datos.tipo === 'continuo' ? 0 : rasgos(perfil.total, datos.tipo === 'absorcion'));
  const masFuerte = $derived(datos.lineas.length ? datos.lineas.reduce((a, b) => (b.f > a.f ? b : a)) : null);
  const poder = $derived(589.3 / resolucion);
  const dobleteResuelto = $derived(resolucion < 0.597);

  // Lo que se pinta se acerca suavemente al perfil nuevo al cambiar de fuente.
  const mostrado = { total: new Float32Array(N), cont: new Float32Array(N), abs: new Float32Array(N), emi: new Float32Array(N) };

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, _t, dt) => {
      const p = perfil, d = datos;
      const k = Math.min(1, dt * 7);
      for (const clave of ['total', 'cont', 'abs', 'emi'] as const) {
        const a = mostrado[clave], b = p[clave];
        for (let i = 0; i < N; i++) a[i] += (b[i] - a[i]) * k;
      }

      const m = 44, x0 = m, x1 = w - 20, anchoUtil = x1 - x0;
      const xDe = (nm: number) => x0 + (nm - MIN_NM) / (MAX_NM - MIN_NM) * anchoUtil;
      const iDe = (px: number) => Math.min(N - 1, Math.max(0, Math.round(((px - x0) / anchoUtil * (MAX_NM - MIN_NM)) / PASO_NM)));

      // 1) La tira tal como se vería por el ocular del espectroscopio.
      const tiraY = 64, tiraH = Math.min(110, h * .24);
      x.strokeStyle = c.fuerte; x.lineWidth = 1; x.strokeRect(x0 - .5, tiraY - .5, anchoUtil + 1, tiraH + 1);
      for (let px = Math.floor(x0); px < x1; px++) {
        const i = iDe(px), nm = lambda(i);
        const col = colorForWavelength(nm);
        if (d.tipo === 'absorcion' || d.tipo === 'continuo') {
          // Continuo coloreado; las líneas de absorción se oscurecen con tinta.
          x.globalAlpha = Math.min(1, .15 + mostrado.cont[i] * .9); x.fillStyle = col; x.fillRect(px, tiraY, 1.2, tiraH);
          const osc = mostrado.abs[i] * Math.min(1, mostrado.cont[i] * 1.4 + .3);
          if (osc > .01) { x.globalAlpha = Math.min(1, osc * 1.05); x.fillStyle = c.tinta; x.fillRect(px, tiraY, 1.2, tiraH); }
        }
        if (d.tipo === 'emision') {
          // Líneas brillantes sobre el papel: el color sale con la intensidad.
          const v = mostrado.total[i];
          if (v > .004) { x.globalAlpha = Math.min(1, Math.sqrt(v) * 1.15); x.fillStyle = col; x.fillRect(px, tiraY, 1.2, tiraH); }
        }
      }
      x.globalAlpha = 1;

      // 2) Perfil de intensidad medido.
      const gY0 = tiraY + tiraH + 34, gY1 = h - 40, gH = gY1 - gY0;
      x.strokeStyle = c.linea; x.lineWidth = 1; x.beginPath();
      for (let v = 0; v <= 1; v += .25) { const y = gY1 - v * gH; x.moveTo(x0, y); x.lineTo(x1, y); }
      x.stroke();
      // Relleno con el color de cada longitud de onda, muy suave.
      for (let px = Math.floor(x0); px < x1; px += 2) {
        const i = iDe(px), v = mostrado.total[i];
        x.globalAlpha = .22; x.fillStyle = colorForWavelength(lambda(i));
        x.fillRect(px, gY1 - v * gH, 2, v * gH);
      }
      x.globalAlpha = 1;
      x.strokeStyle = c.acento; x.lineWidth = 1.6; x.beginPath();
      for (let px = Math.floor(x0); px <= x1; px++) {
        const y = gY1 - mostrado.total[iDe(px)] * gH;
        if (px === Math.floor(x0)) x.moveTo(px, y); else x.lineTo(px, y);
      }
      x.stroke();

      // Ejes y marcas cada 50 nm.
      x.strokeStyle = c.fuerte; x.beginPath(); x.moveTo(x0, gY1); x.lineTo(x1, gY1); x.moveTo(x0, gY0); x.lineTo(x0, gY1); x.stroke();
      x.font = MONO; x.fillStyle = c.suave; x.textAlign = 'center'; x.textBaseline = 'top';
      for (let nm = 400; nm <= 750; nm += 50) {
        const px = xDe(nm);
        x.beginPath(); x.moveTo(px, gY1); x.lineTo(px, gY1 + 5); x.stroke();
        x.fillText(String(nm), px, gY1 + 8);
      }
      x.textAlign = 'right'; x.fillText('nm', x1, gY1 + 22);
      x.save(); x.translate(14, (gY0 + gY1) / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center';
      x.fillText('intensidad relativa', 0, 0); x.restore();
      x.textAlign = 'right'; x.textBaseline = 'alphabetic';
      x.fillText(d.nombre.toLowerCase(), x1, tiraY - 12);

      // 3) Anotaciones con rotulador: la línea más intensa y sus vecinas importantes.
      const anotar = [...d.lineas].sort((a, b) => b.f - a.f).slice(0, d.tipo === 'absorcion' ? 6 : 3);
      x.font = MONO; x.textAlign = 'center';
      anotar.forEach((l, j) => {
        const px = xDe(l.nm);
        x.strokeStyle = c.marca; x.fillStyle = c.marca; x.lineWidth = 1; x.globalAlpha = j === 0 ? 1 : .6;
        x.setLineDash([3, 3]); x.beginPath(); x.moveTo(px, tiraY + tiraH + 2); x.lineTo(px, gY0 + 6 + (j % 2) * 14); x.stroke(); x.setLineDash([]);
        x.fillText(`${l.el} ${formatNumber(l.nm, 1)}`, Math.min(x1 - 50, Math.max(x0 + 50, px)), tiraY + tiraH + 16 + (j % 2) * 13);
      });
      x.globalAlpha = 1;
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} alto={480} etiqueta="espectrógrafo · 380–750 nm"
      pie="longitudes de onda de laboratorio reales · intensidades relativas aproximadas"
      descripcion={`Espectro de ${datos.nombre} entre 380 y 750 nm con ${resueltas} líneas resueltas`} />
  {/snippet}
  {#snippet panel()}
    <Selector etiqueta="Fuente de luz" bind:valor={fuente} opciones={[
      { valor: 'sol', texto: 'Sol' }, { valor: 'sodio', texto: 'Sodio' }, { valor: 'hidrogeno', texto: 'Hidrógeno' },
      { valor: 'neon', texto: 'Neón' }, { valor: 'fluorescente', texto: 'Fluorescente' }, { valor: 'incandescente', texto: 'Bombilla' },
    ]} />
    <Deslizador etiqueta="Resolución (anchura de rendija)" pista="Con la rendija ancha, las líneas cercanas se funden: prueba el doblete del sodio."
      bind:valor={resolucion} min={0.1} max={5} paso={0.05} lectura={`Δλ = ${formatNumber(resolucion, 2)} nm`} minimo="fina" maximo="ancha" />
    <Lecturas datos={[
      { etiqueta: 'Líneas', valor: datos.tipo === 'continuo' ? 'ninguna' : `${resueltas} de ${datos.lineas.length}`,
        pista: datos.tipo === 'continuo' ? 'espectro continuo' : `resueltas · ${datos.tipo === 'absorcion' ? 'absorción' : 'emisión'}` },
      { etiqueta: 'Línea más intensa', valor: masFuerte ? `${formatNumber(masFuerte.nm, 2)} nm` : '—', pista: masFuerte?.el ?? 'sin líneas discretas' },
      { etiqueta: 'Qué revela', valor: datos.revela, pista: datos.detalle },
      { etiqueta: 'Poder resolutivo', valor: `R ≈ ${formatNumber(poder, 0)}`, pista: `λ/Δλ · doblete del sodio ${dobleteResuelto ? 'separado' : 'fundido'}` },
    ]} />
  {/snippet}
  {#snippet observa()}
    Cada elemento emite o absorbe a longitudes de onda fijas: el sodio en 589 nm, el hidrógeno en la serie de Balmer.
    Un gas caliente da líneas brillantes; un gas frío delante de una fuente caliente, como la atmósfera del Sol, las
    recorta en oscuro en los mismos sitios. La bombilla, un sólido caliente, solo da un continuo que dice su temperatura.
    Identificar una fuente real exige además calibrar la escala y corregir la respuesta del instrumento.
  {/snippet}
</Experimento>
