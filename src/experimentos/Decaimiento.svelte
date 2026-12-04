<script lang="ts">
  // La escalera del fotón: cada interacción le quita energía y le estira la longitud de onda.
  // La onda dibujada crece en escala logarítmica; el eje inferior marca la banda del espectro.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { bandForWavelength, colorForWavelength, formatEnergy, formatWavelength, wavelengthFromEnergyNm } from '../lab/fisica.ts';

  type Mecanismo = 'compton' | 'reemision' | 'redshift';

  /** Energía en reposo del electrón, en eV. */
  const ME_C2_EV = 510_998.95;

  const MECANISMOS: Record<Mecanismo, { texto: string; aplicar: (e: number) => number; descripcion: string }> = {
    compton: {
      texto: 'Compton',
      // Dispersión a 90°: E' = E / (1 + E/mₑc²). Cuanto menos energía, menos pierde en cada choque.
      aplicar: (e) => e / (1 + e / ME_C2_EV),
      descripcion: 'El fotón rebota en un electrón libre (aquí a 90°) y le cede parte de su energía: E′ = E / (1 + E/mₑc²). Pierde mucho siendo gamma y casi nada por debajo de los rayos X.',
    },
    reemision: {
      texto: 'Absorción y reemisión',
      aplicar: (e) => e * 0.08,
      descripcion: 'Un átomo absorbe el fotón por completo y devuelve la energía repartida en varios fotones de menor energía. Seguimos a uno de ellos (≈ 8 % de la energía).',
    },
    redshift: {
      texto: 'Redshift cosmológico',
      aplicar: (e) => e * 0.5,
      descripcion: 'Sin tocar materia: el espacio se expande y la longitud de onda se estira con él. Aquí cada paso duplica el factor de escala.',
    },
  };

  const E_INICIAL = 1e6; // 1 MeV
  const E_MINIMA = 1e-7;

  // Rango logarítmico (log10 de nm) del eje inferior: de gamma a radio.
  const LOG_MIN = -3, LOG_MAX = 10;
  const BANDAS = [
    { texto: 'Gamma', de: -3, a: -2 },
    { texto: 'Rayos X', de: -2, a: 1 },
    { texto: 'UV', de: 1, a: 2.58 },
    { texto: 'Vis', de: 2.58, a: 2.89 },
    { texto: 'Infrarrojo', de: 2.89, a: 6 },
    { texto: 'Microondas', de: 6, a: 9 },
    { texto: 'Radio', de: 9, a: 10 },
  ];

  let energia = $state(E_INICIAL);
  let mecanismo = $state<Mecanismo>('redshift');
  let pasos = $state(0);

  const lambda = $derived(wavelengthFromEnergyNm(energia));
  const agotado = $derived(energia <= E_MINIMA);

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, t) => {
      const nm = wavelengthFromEnergyNm(energia);
      const logL = Math.log10(nm);
      const n = Math.min(1, Math.max(0, (logL - LOG_MIN) / (LOG_MAX - LOG_MIN)));
      const visible = nm >= 380 && nm <= 780;

      const altoEje = 64;
      const zona = h - altoEje - 24;
      const cy = zona / 2 + 20;

      // Línea base de la onda.
      x.strokeStyle = c.linea; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, cy); x.lineTo(w, cy); x.stroke();

      // La longitud de onda en pantalla crece con la real, en escala logarítmica.
      const lPx = 8 + n ** 1.5 * (w * 0.85);
      const amp = Math.min(zona * 0.34, 30 + n * 46);
      const fase = t * (2.4 - n * 1.6);
      // Color real solo si la luz es visible; fuera, tinta azul (no tiene color perceptible).
      x.strokeStyle = visible ? colorForWavelength(nm) : c.acento;
      x.lineWidth = 2.2;
      x.beginPath();
      for (let px = 0; px <= w; px += 1.5) {
        const py = cy + Math.sin((px / lPx) * Math.PI * 2 - fase) * amp;
        if (px === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();

      // Una longitud de onda acotada a lápiz rojo, si cabe.
      if (lPx < w - 40) {
        const y0 = cy - amp - 12, x0 = 20;
        x.strokeStyle = c.marca; x.lineWidth = 1;
        x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + lPx, y0);
        x.moveTo(x0, y0 - 4); x.lineTo(x0, y0 + 4); x.moveTo(x0 + lPx, y0 - 4); x.lineTo(x0 + lPx, y0 + 4); x.stroke();
        x.fillStyle = c.marca; x.font = MONO; x.textAlign = 'left';
        x.fillText(`λ = ${formatWavelength(nm)}`, x0, y0 - 8);
      }

      // Eje logarítmico con las bandas y el marcador actual.
      const ejeY = h - altoEje + 14, m = 18, ancho = w - m * 2;
      x.font = '10px "JetBrains Mono Variable", ui-monospace, monospace'; x.textAlign = 'center';
      for (const b of BANDAS) {
        const i = m + ((b.de - LOG_MIN) / (LOG_MAX - LOG_MIN)) * ancho;
        const f = m + ((b.a - LOG_MIN) / (LOG_MAX - LOG_MIN)) * ancho;
        const activa = logL >= b.de && (logL < b.a || (b.a === LOG_MAX && logL >= b.a));
        x.fillStyle = activa ? c.acento : c.linea;
        x.globalAlpha = activa ? .25 : 1;
        x.fillRect(i, ejeY, Math.max(f - i - 2, 2), 10);
        x.globalAlpha = 1;
        x.strokeStyle = c.fuerte; x.strokeRect(i + .5, ejeY + .5, Math.max(f - i - 3, 1), 9);
        x.fillStyle = activa ? c.acento : c.suave;
        x.fillText(b.texto, (i + f) / 2, ejeY + 26);
      }
      // Franja visible con sus colores reales.
      const vi = m + ((Math.log10(380) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * ancho;
      const vf = m + ((Math.log10(780) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * ancho;
      const g = x.createLinearGradient(vi, 0, vf, 0);
      for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, colorForWavelength(380 + k * 400 / 6));
      x.fillStyle = g; x.fillRect(vi, ejeY + 1, vf - vi, 8);

      const mx = m + n * ancho;
      x.fillStyle = c.marca;
      x.beginPath(); x.moveTo(mx, ejeY - 4); x.lineTo(mx - 5, ejeY - 13); x.lineTo(mx + 5, ejeY - 13); x.closePath(); x.fill();
    };
  };

  function aplicar() {
    energia = Math.max(E_MINIMA, MECANISMOS[mecanismo].aplicar(energia));
    pasos++;
  }
  function reiniciar() { energia = E_INICIAL; pasos = 0; }

  const opciones = (Object.keys(MECANISMOS) as Mecanismo[]).map((k) => ({ valor: k, texto: MECANISMOS[k].texto }));
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} etiqueta="fotón en tránsito" pie="eje inferior en escala logarítmica de longitud de onda · color real solo en el visible"
      descripcion={`Fotón de ${formatEnergy(energia)}, longitud de onda ${formatWavelength(lambda)}, banda ${bandForWavelength(lambda)}`} />
  {/snippet}
  {#snippet panel()}
    <Selector etiqueta="Mecanismo de interacción" {opciones} bind:valor={mecanismo} />
    <p class="descripcion">{MECANISMOS[mecanismo].descripcion}</p>
    <div class="acciones-exp">
      <button class="boton principal" onclick={aplicar} disabled={agotado}>Aplicar interacción</button>
      <button class="boton" onclick={reiniciar}>Volver a 1 MeV</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Energía', valor: formatEnergy(energia), pista: 'E = h·f' },
      { etiqueta: 'Longitud de onda', valor: formatWavelength(lambda), pista: 'λ = hc/E' },
      { etiqueta: 'Banda', valor: bandForWavelength(lambda) },
      { etiqueta: 'Interacciones', valor: `${pasos}` },
    ]} />
  {/snippet}
  {#snippet observa()}
    La energía cae de forma multiplicativa, así que hacen falta pocas interacciones para bajar del rango gamma
    al visible y muchas más para llegar a radio. Compton es la excepción: solo es eficaz mientras el fotón
    tiene una energía comparable a la del electrón. El fotón nunca se detiene: solo cambia de frecuencia.
  {/snippet}
</Experimento>

<style>
  .descripcion { font-size: 15px; line-height: 1.45; color: var(--suave); }
  .boton:disabled { opacity: .45; cursor: not-allowed; }
</style>
