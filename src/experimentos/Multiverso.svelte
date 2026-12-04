<script lang="ts">
  // Burbujas en un campo inflacionario. Las fluctuaciones nuclean burbujas (proceso de Poisson)
  // cuyas paredes avanzan a velocidad fija v. El campo entre ellas sigue expandiéndose con ritmo H
  // y separa los centros: dos burbujas más alejadas que ≈ 2v/H no llegan a tocarse nunca.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';

  type Burbuja = { id: number; x: number; y: number; r: number; edad: number };

  /** Velocidad de la pared, en px/s. */
  const V_PARED = 46;
  const MAX_BURBUJAS = 300;

  let tasa = $state(0.6);
  let expansion = $state(0.25);
  let activas = $state(0);
  let nacidas = $state(0);
  let cobertura = $state(0);
  let choques = $state(0);

  let burbujas: Burbuja[] = [];
  let siguienteId = 0;
  let contactos = new Set<string>();
  let reloj = 0;

  /** Número de nucleaciones en un intervalo: muestra de Poisson con media λ (Knuth). */
  function poisson(lambda: number) {
    const l = Math.exp(-lambda);
    let k = 0, p = Math.random();
    while (p > l) { k++; p *= Math.random(); }
    return k;
  }

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, t, dt) => {
      const cx = w / 2, cy = h / 2;

      // Nucleación: la media de burbujas nuevas en dt es tasa · dt.
      const nuevas = poisson(tasa * dt);
      for (let i = 0; i < nuevas && burbujas.length < MAX_BURBUJAS; i++) {
        burbujas.push({ id: siguienteId++, x: Math.random() * w, y: Math.random() * h, r: 2, edad: 0 });
        nacidas++;
      }

      // El campo se expande: los centros se alejan del centro del lienzo (cualquiera serviría).
      // Las paredes avanzan a velocidad fija; el interior ya no infla.
      const f = Math.exp(expansion * dt);
      const diag = Math.hypot(w, h);
      for (let i = burbujas.length - 1; i >= 0; i--) {
        const b = burbujas[i];
        b.x = cx + (b.x - cx) * f;
        b.y = cy + (b.y - cy) * f;
        b.r += V_PARED * dt;
        b.edad += dt;
        // Fuera de la región visible: sigue existiendo, pero deja de dibujarse.
        const d = Math.hypot(b.x - cx, b.y - cy);
        if (d - b.r > diag / 2 || b.r > diag * 1.6) burbujas.splice(i, 1);
      }

      // Fondo en ebullición: fluctuaciones del vacío como puntos de lápiz.
      x.fillStyle = c.suave;
      x.globalAlpha = .35;
      for (let px = 12; px < w; px += 26) {
        for (let py = 12; py < h; py += 26) {
          if (Math.sin(t * 2.4 + px * 0.09 + py * 0.13) > 0.55) x.fillRect(px, py, 1.6, 1.6);
        }
      }
      x.globalAlpha = 1;

      for (const b of burbujas) {
        const madurez = Math.min(1, b.edad / 6);
        x.beginPath(); x.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        x.fillStyle = c.acento; x.globalAlpha = .06; x.fill();
        x.strokeStyle = c.acento; x.globalAlpha = Math.max(.85 - madurez * .5, .35);
        x.lineWidth = b.r < 20 ? 2.2 : 1.3; x.stroke();
        x.globalAlpha = 1;
        // Núcleo recién formado: el «Big Bang» local de esa burbuja.
        if (b.edad < 1.4) {
          const destello = 1 - b.edad / 1.4;
          x.fillStyle = c.marca; x.globalAlpha = destello;
          x.beginPath(); x.arc(b.x, b.y, 2 + destello * 4, 0, Math.PI * 2); x.fill();
          x.globalAlpha = 1;
        }
      }

      // Escala de la distancia crítica 2v/H, a lápiz rojo.
      if (expansion > 0) {
        const dc = (2 * V_PARED) / expansion;
        if (dc < w - 40) {
          const y0 = h - 22, x0 = 16;
          x.strokeStyle = c.marca; x.lineWidth = 1;
          x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + dc, y0);
          x.moveTo(x0, y0 - 4); x.lineTo(x0, y0 + 4); x.moveTo(x0 + dc, y0 - 4); x.lineTo(x0 + dc, y0 + 4); x.stroke();
          x.fillStyle = c.marca; x.font = MONO; x.textAlign = 'left';
          x.fillText('2v/H · más lejos no se tocan', x0, y0 - 8);
        }
      }

      // Lecturas cada 0,2 s: cobertura por muestreo y choques nuevos entre paredes.
      reloj += dt;
      if (reloj > 0.2) {
        reloj = 0;
        let dentro = 0, total = 0;
        for (let px = 8; px < w; px += 16) {
          for (let py = 8; py < h; py += 16) {
            total++;
            for (const b of burbujas) if ((px - b.x) ** 2 + (py - b.y) ** 2 < b.r ** 2) { dentro++; break; }
          }
        }
        for (let i = 0; i < burbujas.length; i++) {
          for (let j = i + 1; j < burbujas.length; j++) {
            const a = burbujas[i], b = burbujas[j];
            if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) {
              const clave = `${a.id}-${b.id}`;
              if (!contactos.has(clave)) { contactos.add(clave); choques++; }
            }
          }
        }
        activas = burbujas.length;
        cobertura = total ? dentro / total : 0;
      }
    };
  };

  function vaciar() {
    burbujas = []; contactos = new Set(); reloj = 0;
    activas = 0; nacidas = 0; cobertura = 0; choques = 0;
  }

  const regimen = $derived(tasa < 0.2 ? 'latente' : tasa < 1.2 ? 'esporádico' : 'eterno');
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} etiqueta="campo inflacionario" pie="el lienzo es solo una región del campo · cada burbuja crece indefinidamente"
      descripcion={`Campo inflacionario con ${activas} burbujas visibles y ${choques} choques`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Tasa de nucleación" pista="Burbujas que nacen por segundo, de media, en la región visible."
      bind:valor={tasa} min={0} max={3} paso={0.05} lectura={`${tasa.toFixed(2)} /s`} minimo="campo estable" maximo="ebullición" />
    <Deslizador etiqueta="Expansión del campo (H)" pista="Ritmo al que el campo entre burbujas sigue inflando."
      bind:valor={expansion} min={0} max={0.8} paso={0.01} lectura={`${expansion.toFixed(2)} /s`} minimo="sin expansión" maximo="inflación rápida" />
    <div class="acciones-exp">
      <button class="boton" onclick={vaciar}>Vaciar el campo</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Burbujas activas', valor: `${activas}` },
      { etiqueta: 'Nucleadas', valor: `${nacidas}`, pista: 'desde el reinicio' },
      { etiqueta: 'Cobertura', valor: `${Math.round(cobertura * 100)} %`, pista: 'de la región visible' },
      { etiqueta: 'Choques', valor: `${choques}`, pista: 'pares de paredes en contacto' },
      { etiqueta: 'Distancia crítica', valor: expansion > 0 ? `${Math.round((2 * V_PARED) / expansion)} px` : '∞', pista: '2v/H' },
      { etiqueta: 'Régimen', valor: regimen },
    ]} />
  {/snippet}
  {#snippet observa()}
    Las burbujas nunca dejan de crecer, pero el campo entre ellas también se expande, así que rara vez llegan
    a fusionarse: baja H a cero y verás que chocan todas. Esa es la idea central de la inflación eterna:
    universos aislados dentro de un mismo campo que sigue produciendo más.
  {/snippet}
</Experimento>
