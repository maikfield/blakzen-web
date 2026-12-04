<script lang="ts">
  // El estirador del universo: la misma onda en dos épocas. La observada se estira
  // exactamente con el factor de escala, λ_obs = λ_emit · (1 + z).
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { bandForWavelength, colorForWavelength, formatEnergy, formatWavelength, photonEnergyEv, C_KM_S } from '../lab/fisica.ts';

  /** Longitud de onda emitida por el plasma primordial, en nm (verde visible). */
  const EMITIDA_NM = 500;
  /** Estiramiento máximo: 1 + z ≈ 1100, la recombinación. */
  const MAX_LOG = Math.log10(1100);
  const PX_POR_ONDA = 26;

  let logEst = $state(0);

  const estiramiento = $derived(10 ** logEst);
  const observadaNm = $derived(EMITIDA_NM * estiramiento);
  const z = $derived(estiramiento - 1);
  const temperatura = $derived(2.725 * estiramiento);
  const frecuenciaGHz = $derived((C_KM_S * 1e3) / (observadaNm * 1e-9) / 1e9);

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    // Color real si es visible; fuera del visible, tinta azul.
    const tono = (nm: number) => (nm >= 380 && nm <= 780 ? colorForWavelength(nm) : c.acento);

    const onda = (x: CanvasRenderingContext2D, w: number, y: number, lPx: number, nm: number, fase: number) => {
      const amp = Math.min(38, 20 + lPx * 0.05);
      x.strokeStyle = c.linea; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke();
      x.strokeStyle = tono(nm); x.lineWidth = 2.2;
      x.beginPath();
      for (let px = 0; px <= w; px += 1.5) {
        const py = y + Math.sin((px / lPx) * Math.PI * 2 - fase) * amp;
        if (px === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();
      return amp;
    };

    return (x, w, h, t) => {
      const est = 10 ** logEst;
      const nm = EMITIDA_NM * est;
      x.font = MONO; x.textAlign = 'left';

      // Onda emitida: referencia fija.
      const y1 = h * 0.26, y2 = h * 0.66;
      x.fillStyle = c.suave;
      x.fillText('EMITIDA · 500 nm', 16, y1 - 50);
      onda(x, w, y1, PX_POR_ONDA, EMITIDA_NM, t * 3);

      // Onda observada: misma fase en el origen, crestas más espaciadas.
      x.fillStyle = c.suave;
      x.fillText(`OBSERVADA · ${formatWavelength(nm)}`, 16, y2 - 54);
      const amp = onda(x, w, y2, PX_POR_ONDA * est, nm, t * 3 / est);

      // Cota de una longitud de onda observada, a lápiz rojo, mientras cabe.
      const lPx = PX_POR_ONDA * est;
      x.strokeStyle = c.marca; x.fillStyle = c.marca; x.lineWidth = 1;
      if (lPx < w - 32) {
        const yc = y2 + amp + 14, x0 = 16;
        x.beginPath(); x.moveTo(x0, yc); x.lineTo(x0 + lPx, yc);
        x.moveTo(x0, yc - 4); x.lineTo(x0, yc + 4); x.moveTo(x0 + lPx, yc - 4); x.lineTo(x0 + lPx, yc + 4); x.stroke();
        x.fillText(`×${est < 10 ? est.toFixed(2) : Math.round(est)}`, x0 + 4, yc + 16);
      } else {
        // Cuando un ciclo ya no cabe, se dice.
        x.fillText('un solo ciclo ya no cabe en el lienzo', 16, y2 + amp + 28);
      }

      // Marca de la recombinación.
      if (est > 950) {
        x.textAlign = 'right';
        x.fillText('superficie de última dispersión', w - 16, 26);
        x.textAlign = 'left';
      }
    };
  };

  const fmtEst = (v: number) => (v < 10 ? v.toFixed(2) : `${Math.round(v)}`);
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} etiqueta="misma onda, dos épocas" pie="la amplitud es ilustrativa · la escala horizontal es proporcional"
      descripcion={`Onda emitida a 500 nm y observada a ${formatWavelength(observadaNm)} tras estirarse ×${fmtEst(estiramiento)}`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Factor de estiramiento (1 + z)" pista="Cuánto ha crecido el espacio desde que la luz fue emitida."
      bind:valor={logEst} min={0} max={MAX_LOG} paso={0.01} lectura={`×${fmtEst(estiramiento)}`}
      minimo="hoy mismo" maximo="recombinación (×1100)" />
    <Lecturas datos={[
      { etiqueta: 'λ observada', valor: formatWavelength(observadaNm) },
      { etiqueta: 'Banda', valor: bandForWavelength(observadaNm) },
      { etiqueta: 'Redshift', valor: `z = ${fmtEst(z)}` },
      { etiqueta: 'Energía', valor: formatEnergy(photonEnergyEv(observadaNm)) },
      { etiqueta: 'Temperatura entonces', valor: `${temperatura < 100 ? temperatura.toFixed(1) : Math.round(temperatura)} K`, pista: 'T = 2,725 K × (1 + z)' },
      { etiqueta: 'Frecuencia', valor: `${frecuenciaGHz.toPrecision(3)} GHz` },
      { etiqueta: 'Pico real del CMB', valor: '1,06 mm', pista: '≈ 160 GHz' },
      { etiqueta: 'Fondo actual', valor: '2,725 K' },
    ]} />
  {/snippet}
  {#snippet observa()}
    La misma luz que salió como visible llega hoy como microondas sin que nada la haya tocado: solo ha viajado
    por un espacio que se expandía. Al llegar a ×1100 estamos mirando el momento en que el universo se volvió
    transparente.
  {/snippet}
</Experimento>
