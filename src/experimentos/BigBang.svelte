<script lang="ts">
  // El Big Bang como manta arrugada: la malla comóvil se estira con el factor de escala a.
  // Las galaxias no se mueven por la malla; crece la separación entre líneas.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { azar, tintas, type DibujoEscena } from '../lab/escena.ts';

  const MIN = 0.06, MAX = 1, ESPACIADO = 62;
  const r = azar(20260729);
  const galaxias = Array.from({ length: 90 }, () => ({ x: (r() - .5) * 1900, y: (r() - .5) * 1900, t: 1.1 + r() * 1.9 }));

  let a = $state(MIN);
  let expandiendo = $state(false);

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, t, dt) => {
      if (expandiendo) {
        // Expansión suave: da/dt proporcional a a.
        a = Math.min(MAX, a * (1 + dt * .55));
        if (a >= MAX) expandiendo = false;
      }
      const cx = w / 2, cy = h / 2, s = ESPACIADO * a;
      const nx = Math.ceil(w / s) + 4, ny = Math.ceil(h / s) + 4;

      // La malla sigue más allá del lienzo: el espacio no tiene borde.
      x.lineWidth = 1;
      x.globalAlpha = .35 + (1 - a) * .4;
      x.strokeStyle = c.acento; x.beginPath();
      for (let i = -nx; i <= nx; i++) { const px = cx + i * s; if (px < -s || px > w + s) continue; x.moveTo(px, 0); x.lineTo(px, h); }
      x.stroke();
      x.strokeStyle = c.fuerte; x.beginPath();
      for (let j = -ny; j <= ny; j++) { const py = cy + j * s; if (py < -s || py > h + s) continue; x.moveTo(0, py); x.lineTo(w, py); }
      x.stroke();
      x.globalAlpha = 1;

      // Cuanto más comprimida, más caliente y densa la radiación.
      const calor = Math.max(0, 1 - a * 3.2);
      if (calor > 0) {
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .7);
        g.addColorStop(0, `rgba(214, 74, 43, ${.38 * calor})`);
        g.addColorStop(.45, `rgba(214, 74, 43, ${.12 * calor})`);
        g.addColorStop(1, 'rgba(214, 74, 43, 0)');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
      }

      // Galaxias en coordenadas comóviles.
      x.fillStyle = c.tinta;
      for (const gx of galaxias) {
        const px = cx + gx.x * a, py = cy + gx.y * a;
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue;
        x.globalAlpha = .45 + a * .5;
        x.beginPath(); x.arc(px, py, gx.t * (.6 + a * .8), 0, Math.PI * 2); x.fill();
      }
      x.globalAlpha = 1;

      // Par de referencia: cualquier pareja se aleja, sin centro privilegiado.
      const p1 = { x: cx - 320 * a, y: cy - 190 * a }, p2 = { x: cx + 260 * a, y: cy + 240 * a };
      x.strokeStyle = c.marca; x.lineWidth = 1.5; x.setLineDash([5, 5]);
      x.beginPath(); x.moveTo(p1.x, p1.y); x.lineTo(p2.x, p2.y); x.stroke(); x.setLineDash([]);
      x.fillStyle = c.marca;
      for (const p of [p1, p2]) { x.beginPath(); x.arc(p.x, p.y, 5 + Math.sin(t * 2) * .4, 0, Math.PI * 2); x.fill(); }
    };
  };

  function alternar() {
    if (a >= MAX) a = MIN;
    expandiendo = !expandiendo;
  }
  function reiniciar() { expandiendo = false; a = MIN; }
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} etiqueta="malla comóvil" pie="la malla sigue más allá del lienzo · el espacio no tiene borde ni exterior"
      descripcion={`Malla del espacio con factor de escala ${a.toFixed(2)}`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Factor de escala (a)" pista="a = 1 es el tamaño actual del universo." bind:valor={a}
      min={MIN} max={MAX} paso={0.005} lectura={`a = ${a.toFixed(3)}`} minimo="malla comprimida" maximo="hoy" />
    <div class="acciones-exp">
      <button class="boton principal" onclick={alternar}>{expandiendo ? 'Pausar' : 'Expandir'}</button>
      <button class="boton" onclick={reiniciar}>Reiniciar</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Redshift', valor: `z = ${(1 / a - 1).toFixed(2)}`, pista: 'z = 1/a − 1' },
      { etiqueta: 'Separación del par', valor: `${(45 * a).toFixed(1)} Mpc`, pista: 'escala ilustrativa' },
      { etiqueta: 'Densidad relativa', valor: `×${(1 / a ** 3).toFixed(0)}`, pista: 'la materia diluye como a⁻³' },
      { etiqueta: 'Temperatura del fondo', valor: `${(2.725 / a).toFixed(0)} K`, pista: 'T ∝ 1/a' },
    ]} />
  {/snippet}
  {#snippet observa()}
    Las galaxias no se mueven por la malla: mantienen sus coordenadas y es la separación entre líneas la que crece.
    Por eso cualquier par se aleja de cualquier otro y ningún punto es el centro de la expansión.
  {/snippet}
</Experimento>
