<script lang="ts">
  // Ondas de fotones: un deslizador recorre el espectro electromagnético entero, de la radio a
  // los rayos gamma. La onda se estrecha al subir la frecuencia y cada fotón lleva más energía (E = h·f).
  // Todas viajan a la misma velocidad, c; en pantalla la longitud de onda va en escala logarítmica.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { C_KM_S, bandForWavelength, colorForWavelength, formatEnergy, formatWavelength, photonEnergyEv } from '../lab/fisica.ts';

  // El deslizador mueve log10(f / Hz): de 1 MHz (λ = 300 m) a ~3·10²⁰ Hz (λ ≈ 1 pm).
  const LOG_MIN = 6, LOG_MAX = 20.5;
  const C_M_S = C_KM_S * 1000;
  const EV_J = 1.602176634e-19;

  const nmDeLog = (lf: number) => (C_M_S / 10 ** lf) * 1e9;
  const logDeNm = (nm: number) => Math.log10(C_M_S / (nm * 1e-9));

  // Bandas en el orden del deslizador, con un valor representativo para saltar a cada una.
  const BANDAS = [
    { nombre: 'Ondas de radio', corto: 'Radio', nm: 3e9,
      texto: 'Ondas largas y suaves: las que llevan la radio y la televisión. Cada fotón lleva una energía minúscula.' },
    { nombre: 'Microondas', corto: 'Micro', nm: 1.22e8,
      texto: 'Más cortas que las de radio: se usan en comunicaciones, radares y hornos. La energía por fotón sube.' },
    { nombre: 'Infrarrojo', corto: 'IR', nm: 1e4,
      texto: 'La sentimos como calor. Todo cuerpo templado la emite, también el nuestro.' },
    { nombre: 'Luz visible', corto: 'Visible', nm: 550,
      texto: 'El rango diminuto del espectro que nuestros ojos perciben: menos de una octava entre el rojo y el violeta.' },
    { nombre: 'Ultravioleta', corto: 'UV', nm: 300,
      texto: 'Más allá del violeta. Cada fotón basta para romper enlaces del ADN: por eso quema la piel.' },
    { nombre: 'Rayos X', corto: 'X', nm: 0.1,
      texto: 'Fotones capaces de atravesar el tejido blando; los huesos los frenan más, y así se hace una radiografía.' },
    { nombre: 'Rayos gamma', corto: 'γ', nm: 0.001,
      texto: 'Los fotones más energéticos: salen de los núcleos atómicos y de los sucesos cósmicos más violentos.' },
  ];

  // Fronteras entre bandas, las mismas que usa bandForWavelength, en log10(f).
  const FRONTERAS = [1e9, 1e6, 780, 380, 10, 0.01].map(logDeNm);

  // Algo de tamaño parecido a la longitud de onda, para darle escala.
  function comparable(nm: number): string {
    const m = nm * 1e-9;
    if (m >= 30) return 'un edificio o más';
    if (m >= 0.3) return 'una persona';
    if (m >= 0.01) return 'una moneda';
    if (m >= 1e-4) return 'un grano de arena';
    if (m >= 1e-6) return 'una célula';
    if (m >= 1e-7) return 'un virus';
    if (m >= 1e-9) return 'una molécula';
    if (m >= 3e-11) return 'un átomo';
    return 'menos que un átomo';
  }

  function formatoFrecuencia(hz: number): string {
    const unidades: [number, string][] = [[1e18, 'EHz'], [1e15, 'PHz'], [1e12, 'THz'], [1e9, 'GHz'], [1e6, 'MHz'], [1e3, 'kHz']];
    for (const [v, u] of unidades) if (hz >= v) return `${(hz / v).toPrecision(3)} ${u}`;
    return `${hz.toPrecision(3)} Hz`;
  }

  const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function potencia(n: number): string {
    const e = Math.floor(Math.log10(n));
    const m = n / 10 ** e;
    return `${m.toFixed(1)} × 10${String(e).split('').map((d) => SUP[d]).join('')}`;
  }

  let logF = $state(logDeNm(550));
  const nm = $derived(nmDeLog(logF));
  const ev = $derived(photonEnergyEv(nm));
  const nombreBanda = $derived(bandForWavelength(nm));
  const banda = $derived(BANDAS.find((b) => b.nombre === nombreBanda) ?? BANDAS[3]);

  const saltar = (nombre: string) => {
    const b = BANDAS.find((x) => x.nombre === nombre);
    if (b) logF = logDeNm(b.nm);
  };

  // Longitud de onda en pantalla: de 280 px (radio) a 10 px (gamma), interpolada en escala logarítmica.
  const LP_MAX = 280, LP_MIN = 10;
  const VELOCIDAD = 90; // px/s, la misma para todas las frecuencias: en el vacío todas van a c.

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    // Degradado del visible para la regla del espectro (se construye una vez por tamaño).
    let reglaAncho = 0, degradado: CanvasGradient | null = null;

    return (x, w, h, t) => {
      const u = (logF - LOG_MIN) / (LOG_MAX - LOG_MIN);
      const lp = LP_MAX * (LP_MIN / LP_MAX) ** u;
      const visible = nm >= 380 && nm <= 780;
      const color = visible ? colorForWavelength(nm) : c.tinta;
      const cy = h * 0.4, amp = h * 0.16;
      const y = (px: number) => cy + Math.sin(((px - VELOCIDAD * t) / lp) * Math.PI * 2) * amp;

      // Eje de propagación.
      x.strokeStyle = c.linea; x.lineWidth = 1; x.setLineDash([3, 5]);
      x.beginPath(); x.moveTo(0, cy); x.lineTo(w, cy); x.stroke(); x.setLineDash([]);

      // La onda: un trazo de tinta debajo para que los colores claros (amarillo) se lean sobre el papel.
      x.lineJoin = 'round'; x.lineCap = 'round';
      const trazar = () => { x.beginPath(); x.moveTo(0, y(0)); for (let px = 1; px <= w; px++) x.lineTo(px, y(px)); x.stroke(); };
      if (visible) { x.globalAlpha = .22; x.strokeStyle = c.tinta; x.lineWidth = 4.5; trazar(); x.globalAlpha = 1; }
      x.strokeStyle = color; x.lineWidth = 2.5; trazar();

      // Fotones: paquetes que viajan con la onda, a la misma velocidad para cualquier frecuencia.
      const n = 4;
      for (let i = 0; i < n; i++) {
        const px = ((VELOCIDAD * t + (i * (w + 40)) / n) % (w + 40)) - 20;
        const py = y(px);
        x.strokeStyle = color; x.lineWidth = 2; x.fillStyle = c.papel;
        x.beginPath(); x.arc(px, py, 7, 0, Math.PI * 2); x.fill(); x.stroke();
        x.fillStyle = c.tinta;
        x.beginPath(); x.arc(px, py, 2.2, 0, Math.PI * 2); x.fill();
      }

      // Cota de λ en rotulador rojo, si cabe.
      const x0 = w * 0.3, x1 = x0 + lp, ya = cy + amp + 30;
      x.strokeStyle = c.marca; x.fillStyle = c.marca; x.lineWidth = 1.2;
      if (lp >= 26 && x1 < w * 0.9) {
        x.setLineDash([4, 4]);
        x.beginPath();
        x.moveTo(x0, cy - amp - 10); x.lineTo(x0, ya + 6);
        x.moveTo(x1, cy - amp - 10); x.lineTo(x1, ya + 6);
        x.stroke(); x.setLineDash([]);
        x.beginPath(); x.moveTo(x0 + 7, ya); x.lineTo(x1 - 7, ya); x.stroke();
        for (const [px, d] of [[x0, 1], [x1, -1]] as const) {
          x.beginPath(); x.moveTo(px, ya); x.lineTo(px + 7 * d, ya - 4); x.lineTo(px + 7 * d, ya + 4); x.closePath(); x.fill();
        }
        x.font = MONO; x.textAlign = 'center';
        x.fillText(`λ = ${formatWavelength(nm)}`, (x0 + x1) / 2, ya + 18);
      } else {
        x.font = MONO; x.textAlign = 'left';
        x.fillText(`λ = ${formatWavelength(nm)} · demasiado corta para acotarla`, x0, ya + 18);
      }

      // Regla del espectro (escala logarítmica de frecuencia) con la posición actual.
      const rx0 = 24, rx1 = w - 24, ry = h - 58, rh = 12;
      const enX = (lf: number) => rx0 + ((lf - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (rx1 - rx0);
      x.fillStyle = c.linea; x.fillRect(rx0, ry, rx1 - rx0, rh);
      const v0 = enX(logDeNm(780)), v1 = enX(logDeNm(380));
      if (!degradado || reglaAncho !== w) {
        reglaAncho = w;
        degradado = x.createLinearGradient(v0, 0, v1, 0);
        for (let k = 0; k <= 10; k++) {
          const lf = logDeNm(780) + (k / 10) * (logDeNm(380) - logDeNm(780));
          degradado.addColorStop(k / 10, colorForWavelength(nmDeLog(lf)));
        }
      }
      x.fillStyle = degradado; x.fillRect(v0, ry, Math.max(2, v1 - v0), rh);
      x.strokeStyle = c.fuerte; x.lineWidth = 1; x.strokeRect(rx0 + .5, ry + .5, rx1 - rx0 - 1, rh - 1);
      x.beginPath();
      for (const lf of FRONTERAS) { const px = Math.round(enX(lf)) + .5; x.moveTo(px, ry - 4); x.lineTo(px, ry + rh + 4); }
      x.stroke();

      // Rótulos de cada banda centrados en su tramo.
      const tramos = [LOG_MIN, ...FRONTERAS, LOG_MAX];
      x.font = MONO; x.textAlign = 'center'; x.fillStyle = c.suave;
      BANDAS.forEach((b, i) => {
        const centro = (enX(tramos[i]) + enX(tramos[i + 1])) / 2;
        x.fillText(b.corto === 'Visible' ? 'Vis' : b.corto, centro, ry + rh + 20);
      });

      // Marcador.
      const mx = enX(logF);
      x.fillStyle = c.marca; x.strokeStyle = c.marca; x.lineWidth = 2;
      x.beginPath(); x.moveTo(mx, ry - 2); x.lineTo(mx - 6, ry - 11); x.lineTo(mx + 6, ry - 11); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(mx, ry - 2); x.lineTo(mx, ry + rh + 2); x.stroke();
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} etiqueta={nombreBanda.toLowerCase()}
      pie="en pantalla la longitud de onda va en escala logarítmica: la real pasa de cientos de metros a menos de un picómetro"
      descripcion={`Onda electromagnética de ${formatWavelength(nm)} (${nombreBanda}), con fotones de ${formatEnergy(ev)}`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Frecuencia" pista="Escala logarítmica: cada tramo multiplica la frecuencia por diez." bind:valor={logF}
      min={LOG_MIN} max={LOG_MAX} paso={0.01} lectura={formatoFrecuencia(10 ** logF)} minimo="baja · radio" maximo="alta · gamma" />
    <Selector etiqueta="Saltar a una banda" opciones={BANDAS.map((b) => ({ valor: b.nombre, texto: b.corto }))}
      bind:valor={() => nombreBanda, saltar} />
    <Lecturas datos={[
      { etiqueta: 'Banda', valor: nombreBanda },
      { etiqueta: 'Longitud de onda', valor: formatWavelength(nm), pista: 'λ = c / f' },
      { etiqueta: 'Energía por fotón', valor: formatEnergy(ev), pista: 'E = h · f' },
      { etiqueta: 'Fotones en 1 julio', valor: potencia(1 / (ev * EV_J)), pista: 'más energía, menos fotones' },
      { etiqueta: 'Tamaño comparable', valor: comparable(nm), pista: 'del orden de λ' },
      { etiqueta: 'Velocidad', valor: 'c', pista: 'igual para todas en el vacío' },
    ]} />
    <p class="nota-banda"><strong>{banda.nombre}.</strong> {banda.texto}</p>
  {/snippet}
  {#snippet observa()}
    A baja frecuencia la onda es ancha y suave; al subirla se comprime y cada fotón concentra más energía, exactamente
    como dice E = h·f (h = 6,626 × 10⁻³⁴ J·s). Todas viajan a la misma velocidad, c, y el tamaño de la onda no tiene que
    ver con su brillo: una luz más intensa trae más fotones, no fotones más energéticos. La radio FM usa ondas de metros;
    los rayos gamma, más pequeñas que un átomo.
  {/snippet}
</Experimento>

<style>
  .nota-banda { font-size: 15px; line-height: 1.5; color: var(--suave); border-left: 3px solid var(--acento); padding: 2px 0 2px 12px; }
  .nota-banda strong { color: var(--tinta); font-weight: 600; }
</style>
