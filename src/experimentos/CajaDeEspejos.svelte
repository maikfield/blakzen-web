<script lang="ts">
  // La caja de espejos: fotones rebotando en una cavidad. En cada choque el espejo devuelve la
  // fracción R de la energía y absorbe el resto como calor. La energía cae como Rⁿ tras n rebotes.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import { MONO, azar, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { C_KM_S, formatNumber } from '../lab/fisica.ts';

  const N_FOTONES = 70, VELOCIDAD = 230; // px/s en pantalla
  const LADO_M = 1; // caja de referencia para pasar rebotes a tiempo real

  type Foton = { x: number; y: number; vx: number; vy: number; e: number; n: number };
  type Choque = { x: number; y: number; e: number; edad: number };

  let reflectividad = $state(99); // %
  let ritmo = $state(1); // rebotes reales por cada choque visible
  let corriendo = $state(true);
  let energia = $state(1); // fracción media que queda
  let rebotesMedios = $state(0);

  let semilla = 7;
  let fotones: Foton[] = [];
  let choques: Choque[] = [];

  /** Llena la caja de fotones nuevos con energía 1, en posiciones y direcciones al azar. */
  function llenar() {
    const r = azar(semilla++);
    fotones = Array.from({ length: N_FOTONES }, () => {
      const a = r() * Math.PI * 2;
      return { x: .1 + r() * .8, y: .1 + r() * .8, vx: Math.cos(a), vy: Math.sin(a), e: 1, n: 0 };
    });
    choques = [];
    energia = 1; rebotesMedios = 0;
  }
  llenar();

  const R = $derived(reflectividad / 100);
  const hasta1 = $derived(Math.log(0.01) / Math.log(R));
  const vidaMedia = $derived(1 / (1 - R));
  // En una caja de 1 m, la luz tarda L/c entre espejos: τ = L / (c·(1 − R)).
  const tauSegundos = $derived(LADO_M / (C_KM_S * 1000) * vidaMedia);

  function formatoTiempo(s: number) {
    if (s < 1e-6) return `${formatNumber(s * 1e9, 1)} ns`;
    if (s < 1e-3) return `${formatNumber(s * 1e6, 2)} µs`;
    return `${formatNumber(s * 1e3, 2)} ms`;
  }

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, _t, dt) => {
      // Caja a la izquierda, gráfica de energía a la derecha (o debajo si el lienzo es estrecho).
      const estrecho = w < 620;
      const caja = estrecho
        ? { x: 24, y: 70, w: w - 48, h: h * .55 - 70 }
        : { x: 28, y: 70, w: w * .58 - 40, h: h - 110 };
      const graf = estrecho
        ? { x: 52, y: h * .55 + 30, w: w - 76, h: h * .45 - 70 }
        : { x: w * .58 + 40, y: 80, w: w * .42 - 64, h: h - 160 };

      const r = R, k = ritmo;
      if (corriendo && dt > 0) {
        // Velocidad en unidades de caja (normalizada por el lado mayor para que no se deforme).
        const ux = VELOCIDAD / caja.w, uy = VELOCIDAD / caja.h;
        for (const f of fotones) {
          if (f.e < 1e-6) continue;
          f.x += f.vx * ux * dt; f.y += f.vy * uy * dt;
          let choca = false;
          if (f.x < 0) { f.x = -f.x; f.vx = -f.vx; choca = true; }
          if (f.x > 1) { f.x = 2 - f.x; f.vx = -f.vx; choca = true; }
          if (f.y < 0) { f.y = -f.y; f.vy = -f.vy; choca = true; }
          if (f.y > 1) { f.y = 2 - f.y; f.vy = -f.vy; choca = true; }
          if (choca) {
            const antes = f.e;
            f.e *= r ** k; f.n += k;
            choques.push({ x: f.x, y: f.y, e: antes - f.e, edad: 0 });
          }
        }
        let suma = 0, n = 0;
        for (const f of fotones) { suma += f.e; n += f.n; }
        energia = suma / fotones.length;
        rebotesMedios = n / fotones.length;
      }
      for (const ch of choques) ch.edad += dt;
      choques = choques.filter((ch) => ch.edad < .8);

      // Espejos: doble línea de tinta.
      x.strokeStyle = c.tinta; x.lineWidth = 3;
      x.strokeRect(caja.x - 3, caja.y - 3, caja.w + 6, caja.h + 6);
      x.strokeStyle = c.fuerte; x.lineWidth = 1;
      x.strokeRect(caja.x - 8, caja.y - 8, caja.w + 16, caja.h + 16);
      x.font = MONO; x.fillStyle = c.suave; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
      x.fillText(`espejos · R = ${formatNumber(reflectividad, 1)} %`, caja.x + caja.w + 8, caja.y - 16);

      // Calor depositado en el espejo en cada choque: una marca suave que se apaga.
      for (const ch of choques) {
        const px = caja.x + ch.x * caja.w, py = caja.y + ch.y * caja.h;
        x.globalAlpha = Math.min(1, ch.e * 6) * (1 - ch.edad / .8) * .7;
        x.fillStyle = c.suave;
        x.beginPath(); x.arc(px, py, 2 + ch.edad * 10, 0, Math.PI * 2); x.fill();
      }

      // Fotones: trazo corto en la dirección de vuelo; su opacidad es la energía que les queda.
      x.lineCap = 'round';
      for (const f of fotones) {
        const px = caja.x + f.x * caja.w, py = caja.y + f.y * caja.h;
        x.globalAlpha = Math.max(.04, Math.sqrt(f.e));
        x.strokeStyle = c.acento; x.lineWidth = 2.5;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px - f.vx * 14, py - f.vy * 14); x.stroke();
        x.fillStyle = c.acento; x.beginPath(); x.arc(px, py, 2.6, 0, Math.PI * 2); x.fill();
      }
      x.globalAlpha = 1; x.lineCap = 'butt';

      // Gráfica: energía frente a rebotes. Curva teórica Rⁿ y el punto medido ahora.
      const nMax = Math.max(hasta1 * 1.25, rebotesMedios * 1.1, 10);
      const gx = (n: number) => graf.x + n / nMax * graf.w;
      const gy = (e: number) => graf.y + (1 - e) * graf.h;
      x.strokeStyle = c.linea; x.lineWidth = 1; x.beginPath();
      for (const e of [.25, .5, .75, 1]) { x.moveTo(graf.x, gy(e)); x.lineTo(graf.x + graf.w, gy(e)); }
      x.stroke();
      x.strokeStyle = c.fuerte; x.beginPath();
      x.moveTo(graf.x, graf.y); x.lineTo(graf.x, graf.y + graf.h); x.lineTo(graf.x + graf.w, graf.y + graf.h); x.stroke();

      x.strokeStyle = c.acento; x.lineWidth = 1.6; x.beginPath();
      for (let i = 0; i <= 120; i++) {
        const n = nMax * i / 120, px = gx(n), py = gy(r ** n);
        if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();

      // Umbral del 1 % y vida media, anotados con rotulador.
      x.strokeStyle = c.marca; x.fillStyle = c.marca; x.setLineDash([4, 4]); x.lineWidth = 1;
      x.beginPath(); x.moveTo(gx(hasta1), gy(0.01)); x.lineTo(gx(hasta1), graf.y + 8); x.stroke();
      x.beginPath(); x.moveTo(gx(vidaMedia), gy(Math.exp(-1))); x.lineTo(gx(vidaMedia), graf.y + graf.h); x.stroke();
      x.setLineDash([]);
      x.textAlign = 'center';
      x.fillText('1 %', gx(hasta1), graf.y + 2);
      x.fillText('1/e', gx(vidaMedia), gy(Math.exp(-1)) - 8);
      const mx = gx(Math.min(rebotesMedios, nMax)), my = gy(energia);
      x.beginPath(); x.arc(mx, my, 5, 0, Math.PI * 2); x.fill();

      x.fillStyle = c.suave; x.textAlign = 'left';
      x.fillText('energía', graf.x, graf.y - 12);
      x.textAlign = 'right';
      x.fillText(`rebotes · ${formatNumber(nMax, 0)}`, graf.x + graf.w, graf.y + graf.h + 18);
      x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillText('1', graf.x - 6, gy(1)); x.fillText('0', graf.x - 6, gy(0));
      x.textBaseline = 'alphabetic';
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} alto={460} etiqueta="cavidad óptica"
      pie="cada choque devuelve R de la energía y el espejo absorbe el resto como calor"
      descripcion={`Caja de espejos con reflectividad ${reflectividad} %: queda el ${(energia * 100).toFixed(1)} % de la energía`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Reflectividad del espejo (R)" pista="Fracción de energía que devuelve cada rebote. El 100 % es un límite ideal."
      bind:valor={reflectividad} min={90} max={99.9} paso={0.1} lectura={`${formatNumber(reflectividad, 1)} %`}
      minimo="90 % · espejo corriente" maximo="99,9 % · espejo dieléctrico" />
    <Selector etiqueta="Rebotes por choque visible" bind:valor={ritmo} opciones={[
      { valor: 1, texto: '×1' }, { valor: 10, texto: '×10' }, { valor: 100, texto: '×100' },
    ]} />
    <div class="acciones-exp">
      <button class="boton principal" onclick={llenar}>Llenar de luz</button>
      <button class="boton" onclick={() => (corriendo = !corriendo)}>{corriendo ? 'Pausar' : 'Seguir'}</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Energía que queda', valor: `${formatNumber(energia * 100, energia < .1 ? 2 : 1)} %`, pista: 'media de los fotones' },
      { etiqueta: 'Rebotes hechos', valor: formatNumber(rebotesMedios, 0), pista: 'por fotón, de media' },
      { etiqueta: 'Rebotes hasta el 1 %', valor: formatNumber(hasta1, 0), pista: 'ln(0,01) / ln(R)' },
      { etiqueta: 'Vida media', valor: `${formatNumber(vidaMedia, 0)} rebotes`, pista: '1 / (1 − R)' },
      { etiqueta: 'En una caja de 1 m', valor: `τ ≈ ${formatoTiempo(tauSegundos)}`, pista: 'L / (c·(1 − R))' },
      { etiqueta: 'Absorbido como calor', valor: `${formatNumber((1 - energia) * 100, 1)} %`, pista: 'la energía no desaparece' },
    ]} />
  {/snippet}
  {#snippet observa()}
    Cada rebote se lleva una fracción 1 − R de la energía, así que lo que queda cae como Rⁿ: una exponencial.
    Pasar de 99 % a 99,9 % parece poco, pero multiplica por diez la vida de la luz en la caja. Aun así, en una caja
    de un metro la luz se apaga en microsegundos: ningún espejo real llega al 100 %, y la energía perdida acaba como calor en las paredes.
  {/snippet}
</Experimento>
