<script lang="ts">
  // Cronología del fin del universo en escala logarítmica: cada marca del eje es un factor 10¹⁰ en el tiempo.
  // Eras según el esquema de Adams y Laughlin (1997). Lo medido llega hasta hoy; lo posterior es predicción,
  // y a partir de ~10¹⁴ años, extrapolación que depende de física sin confirmar.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import { MONO, azar, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { formatNumber } from '../lab/fisica.ts';

  const AÑO_S = 3.15576e7;
  const LOG_AÑO_S = Math.log10(AÑO_S);
  /** u = log10(t / año). */
  const U_MIN = Math.log10(5.39e-44) - LOG_AÑO_S; // tiempo de Planck
  const U_MAX = 110;
  const U_HOY = Math.log10(1.38e10);
  const uDeSegundos = (s: number) => Math.log10(s) - LOG_AÑO_S;

  type Clave = 'primordial' | 'estelar' | 'degenerada' | 'agujeros' | 'oscura';
  const ERAS: { clave: Clave; nombre: string; desde: number; hasta: number; salto: number }[] = [
    { clave: 'primordial', nombre: 'Era primordial', desde: U_MIN, hasta: 6, salto: uDeSegundos(180) },
    { clave: 'estelar', nombre: 'Era estelar', desde: 6, hasta: 14, salto: U_HOY },
    { clave: 'degenerada', nombre: 'Era degenerada', desde: 14, hasta: 40, salto: 25 },
    { clave: 'agujeros', nombre: 'Era de los agujeros negros', desde: 40, hasta: 100, salto: 70 },
    { clave: 'oscura', nombre: 'Era oscura', desde: 100, hasta: U_MAX, salto: 105 },
  ];

  /** Tramos finos: qué domina y cuánto sabemos en cada intervalo. */
  const TRAMOS: { hasta: number; domina: string; detalle: string; certeza: string; nota: string }[] = [
    { hasta: uDeSegundos(1e-36), domina: 'gravedad cuántica', detalle: 'no hay teoría que describa este instante',
      certeza: 'desconocido', nota: 'antes del tiempo de Planck la física conocida no vale' },
    { hasta: uDeSegundos(1e-32), domina: 'inflación', detalle: 'un campo hipotético expande el espacio en ~10⁻³² s',
      certeza: 'hipótesis', nota: 'encaja con el fondo de microondas, sin prueba directa' },
    { hasta: uDeSegundos(1e-6), domina: 'plasma de quarks y gluones', detalle: 'radiación y partículas a billones de grados',
      certeza: 'extrapolación', nota: 'los colisionadores solo prueban desde ~10⁻¹² s' },
    { hasta: uDeSegundos(180), domina: 'radiación y neutrinos', detalle: 'se forman protones y neutrones',
      certeza: 'bien establecido', nota: 'física de partículas medida en laboratorio' },
    { hasta: Math.log10(3.8e5), domina: 'plasma de fotones y núcleos', detalle: 'nucleosíntesis: H, He y algo de Li',
      certeza: 'medido', nota: 'abundancias primordiales observadas' },
    { hasta: Math.log10(1e8), domina: 'hidrógeno neutro y materia oscura', detalle: 'edad oscura: aún sin estrellas',
      certeza: 'medido', nota: 'el fondo de microondas es la foto de su inicio' },
    { hasta: U_HOY + .02, domina: 'estrellas y galaxias', detalle: 'la energía oscura domina la expansión desde hace ~4 000 millones de años',
      certeza: 'medido', nota: 'lo observamos directamente' },
    { hasta: 14, domina: 'estrellas cada vez más rojas', detalle: 'el gas se agota; las enanas rojas son las últimas',
      certeza: 'predicción sólida', nota: 'evolución estelar bien conocida' },
    { hasta: 40, domina: 'enanas blancas, estrellas de neutrones', detalle: 'restos fríos; si el protón se desintegra (≥ 10³⁴ años), se disuelven',
      certeza: 'extrapolación', nota: 'la desintegración del protón no se ha observado' },
    { hasta: 100, domina: 'agujeros negros', detalle: 'se evaporan por radiación de Hawking: 1 M☉ en ~10⁶⁷ años',
      certeza: 'teórico', nota: 'la radiación de Hawking no se ha detectado' },
    { hasta: Infinity, domina: 'fotones y partículas sueltas', detalle: 'materia diluida a casi el cero absoluto',
      certeza: 'especulativo', nota: 'depende de la energía oscura y de física sin resolver' },
  ];

  /** Hitos sobre el eje. «fila» separa las etiquetas que caerían encima unas de otras. */
  const HITOS: { u: number; texto: string; fila: number; dudoso?: boolean }[] = [
    { u: U_MIN, texto: 'Planck', fila: 0 },
    { u: uDeSegundos(1e-32), texto: 'fin inflación', fila: 1, dudoso: true },
    { u: uDeSegundos(180), texto: 'nucleosíntesis', fila: 0 },
    { u: Math.log10(3.8e5), texto: 'fondo de microondas', fila: 1 },
    { u: Math.log10(1e14), texto: 'últimas estrellas', fila: 0 },
    { u: 34, texto: 'protón (?)', fila: 1, dudoso: true },
    { u: Math.log10(2e67), texto: 'agujero de 1 M☉', fila: 0, dudoso: true },
    { u: Math.log10(2e100), texto: 'supermasivos', fila: 1, dudoso: true },
  ];

  let u = $state(U_HOY);
  let avanzando = $state(false);

  const era = $derived(ERAS.find((e) => u < e.hasta) ?? ERAS[ERAS.length - 1]);
  const tramo = $derived(TRAMOS.find((t) => u < t.hasta) ?? TRAMOS[TRAMOS.length - 1]);

  const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const sup = (n: number) => String(n).split('').map((ch) => SUP[ch] ?? ch).join('');
  const potencia = (n: number) => `10${sup(n)}`;

  /** Tiempo cósmico legible: segundos para lo primordial, años con notación científica después. */
  function tiempoLegible(uu: number) {
    const s = 10 ** (uu + LOG_AÑO_S);
    if (s < 1e-3) return `${potencia(Math.round(Math.log10(s)))} s`;
    if (s < 60) return `${formatNumber(s, s < 1 ? 3 : 1)} s`;
    if (s < 3600) return `${formatNumber(s / 60, 0)} min`;
    if (s < 86400) return `${formatNumber(s / 3600, 0)} h`;
    if (s < AÑO_S) return `${formatNumber(s / 86400, 0)} días`;
    const años = 10 ** uu;
    if (años < 1e4) return `${formatNumber(años, 0)} años`;
    const e = Math.floor(uu), m = 10 ** (uu - e);
    return `${formatNumber(m, 1)} × ${potencia(e)} años`;
  }

  // Objetos de la vista: cada uno tiene un «turno» fijo y el tipo depende de las fracciones del momento.
  const r = azar(1997);
  const OBJETOS = Array.from({ length: 150 }, () => ({ x: r(), y: r(), turno: r(), tam: .6 + r() * .8 }));
  const PLASMA = Array.from({ length: 500 }, () => ({ x: r(), y: r(), f: r() * 6.28 }));
  const sig = (v: number, a: number, w: number) => 1 / (1 + Math.exp(-(v - a) / w));

  function fracciones(v: number) {
    const plasma = 1 - sig(v, Math.log10(3.8e5), .25);
    const gas = sig(v, Math.log10(3.8e5), .25) * (1 - sig(v, 9, .6));
    const estrellas = .55 * sig(v, 8.2, .3) * (1 - sig(v, 13.6, .35));
    const restos = (.1 + .5 * sig(v, 13.6, .35)) * sig(v, 9.5, .5) * (1 - sig(v, 36, 1.5));
    const agujeros = (.08 * (1 - sig(v, 67.3, .8)) + .04 * (1 - sig(v, 100.3, .8))) * sig(v, 8.5, .4);
    return { plasma, gas, estrellas, restos, agujeros };
  }

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, t, dt) => {
      if (avanzando) {
        u = Math.min(U_MAX, u + dt * 7); // 7 décadas por segundo
        if (u >= U_MAX) avanzando = false;
      }
      const f = fracciones(u);

      // Vista: lo que habría en un trozo de universo (no a escala).
      const v = { x: 24, y: 52, w: w - 48, h: h * .5 - 52 };
      x.strokeStyle = c.linea; x.lineWidth = 1; x.strokeRect(v.x, v.y, v.w, v.h);

      if (f.plasma > .01) {
        x.fillStyle = c.fuerte;
        for (const p of PLASMA) {
          x.globalAlpha = f.plasma * .8;
          const jx = Math.sin(t * 9 + p.f) * 2, jy = Math.cos(t * 11 + p.f) * 2;
          x.fillRect(v.x + p.x * v.w + jx, v.y + p.y * v.h + jy, 1.6, 1.6);
        }
      }
      if (f.gas > .01) {
        x.fillStyle = c.linea;
        for (let i = 0; i < 40; i++) {
          const o = OBJETOS[i];
          x.globalAlpha = f.gas * .55;
          x.beginPath(); x.ellipse(v.x + o.x * v.w, v.y + o.y * v.h, 26 * o.tam, 12 * o.tam, o.turno * 3, 0, Math.PI * 2); x.fill();
        }
      }
      x.globalAlpha = 1;
      for (const o of OBJETOS) {
        const px = v.x + o.x * v.w, py = v.y + o.y * v.h;
        let lim = f.estrellas;
        if (o.turno < lim) {
          // Estrella: punto de tinta azul con cuatro rayos finos.
          const rr = 2.2 * o.tam;
          x.fillStyle = c.acento; x.strokeStyle = c.acento; x.lineWidth = 1;
          x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.fill();
          const ray = rr * 2.4 * (1 + .12 * Math.sin(t * 2 + o.turno * 40));
          x.beginPath(); x.moveTo(px - ray, py); x.lineTo(px + ray, py); x.moveTo(px, py - ray); x.lineTo(px, py + ray); x.stroke();
          continue;
        }
        lim += f.restos;
        if (o.turno < lim) {
          // Resto degenerado: círculo hueco de tinta.
          x.strokeStyle = c.tinta; x.lineWidth = 1; x.globalAlpha = .7;
          x.beginPath(); x.arc(px, py, 2 * o.tam, 0, Math.PI * 2); x.stroke(); x.globalAlpha = 1;
          continue;
        }
        lim += f.agujeros;
        if (o.turno < lim) {
          // Agujero negro: disco negro con un anillo de lente fino.
          x.fillStyle = c.tinta; x.beginPath(); x.arc(px, py, 3.5 * o.tam, 0, Math.PI * 2); x.fill();
          x.strokeStyle = c.fuerte; x.lineWidth = 1; x.beginPath(); x.arc(px, py, 6 * o.tam, 0, Math.PI * 2); x.stroke();
        }
      }
      x.font = MONO; x.fillStyle = c.suave; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
      x.fillText(`t ≈ ${tiempoLegible(u)}`, v.x + v.w, v.y - 10);
      if (u > 100) { x.textAlign = 'center'; x.fillText('casi nada: fotones fríos y partículas sueltas', v.x + v.w / 2, v.y + v.h / 2); }

      // Eje logarítmico.
      const ax = { x: 28, y: h * .5 + 70, w: w - 56 };
      const X = (uu: number) => ax.x + (uu - U_MIN) / (U_MAX - U_MIN) * ax.w;
      ERAS.forEach((e, i) => {
        x.fillStyle = c.acento; x.globalAlpha = i % 2 ? .1 : .05;
        x.fillRect(X(e.desde), ax.y - 22, X(e.hasta) - X(e.desde), 22);
        x.globalAlpha = 1;
        if (e === era) { x.strokeStyle = c.acento; x.lineWidth = 1.5; x.strokeRect(X(e.desde) + .5, ax.y - 22, X(e.hasta) - X(e.desde) - 1, 22); }
      });
      x.fillStyle = c.tinta; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const e of ERAS) {
        const anchoEra = X(e.hasta) - X(e.desde);
        const corto = e.nombre.replace('Era de los ', '').replace('Era ', '');
        if (anchoEra > x.measureText(corto).width + 6) x.fillText(corto, (X(e.desde) + X(e.hasta)) / 2, ax.y - 11);
      }
      x.strokeStyle = c.fuerte; x.lineWidth = 1; x.beginPath(); x.moveTo(ax.x, ax.y); x.lineTo(ax.x + ax.w, ax.y); x.stroke();
      x.fillStyle = c.suave; x.textBaseline = 'top';
      for (let n = -50; n <= 110; n += 10) {
        const px = X(n);
        x.beginPath(); x.moveTo(px, ax.y); x.lineTo(px, ax.y + 5); x.stroke();
        if (w > 640 || n % 20 === 0) x.fillText(potencia(n), px, ax.y + 8);
      }
      x.textAlign = 'right'; x.fillText('años', ax.x + ax.w, ax.y + 24);

      // Hitos.
      x.textAlign = 'center';
      for (const hi of HITOS) {
        const px = X(hi.u), y = ax.y + 46 + hi.fila * 18;
        x.strokeStyle = c.fuerte; x.setLineDash(hi.dudoso ? [2, 3] : []);
        x.beginPath(); x.moveTo(px, ax.y); x.lineTo(px, y - 3); x.stroke(); x.setLineDash([]);
        x.fillStyle = c.suave; x.fillText(hi.texto, Math.min(ax.x + ax.w - 40, Math.max(ax.x + 40, px)), y);
      }

      // «Hoy», con rotulador.
      const hx = X(U_HOY);
      x.strokeStyle = c.marca; x.fillStyle = c.marca; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(hx, ax.y - 40); x.lineTo(hx, ax.y + 2); x.stroke();
      x.beginPath(); x.arc(hx, ax.y, 3.5, 0, Math.PI * 2); x.fill();
      x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      x.fillText(`hoy (1,38 × ${potencia(10)} años)`, hx + 6, ax.y - 30);

      // Cursor del instante elegido.
      const cx = X(u);
      x.strokeStyle = c.acento; x.fillStyle = c.acento; x.lineWidth = 2;
      x.beginPath(); x.moveTo(cx, ax.y - 30); x.lineTo(cx, ax.y + 30); x.stroke();
      x.beginPath(); x.moveTo(cx - 6, ax.y - 38); x.lineTo(cx + 6, ax.y - 38); x.lineTo(cx, ax.y - 30); x.closePath(); x.fill();
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} alto={480} etiqueta="tiempo · escala logarítmica"
      pie="cada marca multiplica el tiempo por 10¹⁰ · trazo discontinuo: hitos teóricos o sin confirmar"
      descripcion={`Cronología cósmica en ${tiempoLegible(u)}: ${era.nombre.toLowerCase()}, domina ${tramo.domina}`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Instante (log₁₀ años)" pista="Un paso del deslizador es un factor 10 en el tiempo."
      bind:valor={u} min={U_MIN} max={U_MAX} paso={0.1} lectura={tiempoLegible(u)} minimo="10⁻⁴³ s" maximo="10¹¹⁰ años" />
    <Selector etiqueta="Saltar a una era" bind:valor={
      () => era.clave,
      (v) => { avanzando = false; u = ERAS.find((e) => e.clave === v)?.salto ?? u; }
    } opciones={[
      { valor: 'primordial', texto: 'Primordial' }, { valor: 'estelar', texto: 'Estelar' }, { valor: 'degenerada', texto: 'Degenerada' },
      { valor: 'agujeros', texto: 'Agujeros negros' }, { valor: 'oscura', texto: 'Oscura' },
    ]} />
    <div class="acciones-exp">
      <button class="boton principal" onclick={() => { if (u >= U_MAX) u = U_MIN; avanzando = !avanzando; }}>{avanzando ? 'Pausar' : 'Avanzar'}</button>
      <button class="boton" onclick={() => { avanzando = false; u = U_HOY; }}>Volver a hoy</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Era', valor: era.nombre, pista: `${era.desde <= U_MIN ? 'desde el inicio' : potencia(era.desde) + ' años'} → ${era.hasta >= U_MAX ? '…' : potencia(era.hasta) + ' años'}` },
      { etiqueta: 'Tiempo aproximado', valor: tiempoLegible(u), pista: u < U_HOY ? 'desde el Big Bang' : 'desde el Big Bang · futuro' },
      { etiqueta: 'Qué domina', valor: tramo.domina, pista: tramo.detalle },
      { etiqueta: 'Cuánto sabemos', valor: tramo.certeza, pista: tramo.nota },
    ]} />
  {/snippet}
  {#snippet observa()}
    Casi toda la historia que conocemos cabe en el primer tramo del eje: hoy, a 1,38 × 10¹⁰ años, el universo apenas ha
    empezado. Las estrellas se apagarán hacia 10¹⁴ años; después quedan restos fríos y agujeros negros que se evaporan
    muy despacio. A partir de ahí las fechas son escenarios teóricos: dependen de si el protón se desintegra, de la
    radiación de Hawking y de cómo se comporte la energía oscura, nada de lo cual está resuelto.
  {/snippet}
</Experimento>
