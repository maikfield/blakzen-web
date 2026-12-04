<script lang="ts">
  // La línea de 21 cm: una antena apunta a una longitud y latitud galácticas y recibe el hidrógeno
  // neutro de la Vía Láctea. Cada nube a lo largo de la visual se mueve con la rotación de la
  // galaxia y desplaza la línea por efecto Doppler; el receptor añade ruido que baja al integrar.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { C_KM_S, HYDROGEN_LINE_MHZ, formatNumber } from '../lab/fisica.ts';

  // Modelo de rotación plana con las constantes estándar de la IAU.
  const R0 = 8.5, V0 = 220; // kpc, km/s
  const ESCALA_Z = 0.15; // kpc: semiespesor de la capa de hidrógeno
  const DISPERSION = 9; // km/s: movimiento turbulento de las nubes
  const V_MAX = 260, CANALES = 256; // ventana de velocidades ±260 km/s
  const RUIDO_K = 30; // ruido por muestra, en K (receptor sencillo)
  const MUESTRAS_S = 12; // muestras por segundo al integrar

  let l = $state(30); // longitud galáctica, grados
  let b = $state(0); // latitud galáctica, grados
  let integrando = $state(false);
  let muestras = $state(1);

  const vCanal = (i: number) => -V_MAX + (2 * V_MAX * i) / (CANALES - 1);
  const fDeV = (v: number) => HYDROGEN_LINE_MHZ * (1 - v / C_KM_S); // convenio radio
  const vDeF = (f: number) => C_KM_S * (1 - f / HYDROGEN_LINE_MHZ);

  /** Densidad relativa de hidrógeno neutro en el disco a un radio galactocéntrico R (kpc). */
  function densidad(R: number) {
    const hueco = 1 / (1 + Math.exp(-(R - 3.5) / .6)); // poco HI dentro de ~3 kpc
    const borde = R > 14 ? Math.exp(-(R - 14) / 3) : 1;
    return hueco * borde;
  }

  /** Perfil de temperatura de brillo (unidades relativas) a lo largo de la visual (l, b). */
  function perfilBruto(lGrados: number, bGrados: number) {
    const p = new Float64Array(CANALES);
    const lr = lGrados * Math.PI / 180, br = bGrados * Math.PI / 180;
    const dv = (2 * V_MAX) / (CANALES - 1);
    for (let d = 0.05; d < 30; d += 0.1) {
      const dPlano = d * Math.cos(br), z = d * Math.sin(br);
      const R = Math.sqrt(R0 * R0 + dPlano * dPlano - 2 * R0 * dPlano * Math.cos(lr));
      const peso = densidad(R) * Math.exp(-(z * z) / (2 * ESCALA_Z * ESCALA_Z)) * 0.1;
      if (peso < 1e-6) continue;
      // Velocidad radial respecto al Sol con curva plana: v = V0·sin l·(R0/R − 1)·cos b.
      const v = V0 * Math.sin(lr) * (R0 / R - 1) * Math.cos(br);
      const c = Math.round((v + V_MAX) / dv);
      const ancho = Math.ceil(3 * DISPERSION / dv);
      for (let i = Math.max(0, c - ancho); i <= Math.min(CANALES - 1, c + ancho); i++) {
        p[i] += peso * Math.exp(-((vCanal(i) - v) ** 2) / (2 * DISPERSION * DISPERSION));
      }
    }
    return p;
  }

  // Normaliza para que el pico en el plano hacia l = 30° ronde los 90 K, del orden de lo observado.
  const REF = Math.max(...perfilBruto(30, 0));
  const temperatura = (lg: number, bg: number) => perfilBruto(lg, bg).map((v) => (v / REF) * 90);

  const senal = $derived(temperatura(l, b));

  // Receptor: suma de muestras ruidosas. Al mover la antena se empieza de cero.
  let suma = new Float64Array(CANALES);
  let medida = $state(new Float64Array(CANALES));
  let apuntado = '';
  let reloj = 0, semilla = 1;
  function gauss() {
    // Box–Muller con un generador lineal congruente propio.
    semilla = (semilla * 1664525 + 1013904223) % 4294967296; const u = (semilla + 1) / 4294967297;
    semilla = (semilla * 1664525 + 1013904223) % 4294967296; const v = semilla / 4294967296;
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function tomarMuestra(s: Float64Array) {
    for (let i = 0; i < CANALES; i++) suma[i] += s[i] + RUIDO_K * gauss();
  }
  function borrar() { suma = new Float64Array(CANALES); muestras = 0; }

  // Lecturas a partir de lo medido, no de la señal ideal.
  const pico = $derived.by(() => {
    let im = 0;
    for (let i = 1; i < CANALES; i++) if (medida[i] > medida[im]) im = i;
    return { i: im, v: vCanal(im), t: medida[im] };
  });
  const ruido = $derived(RUIDO_K / Math.sqrt(Math.max(1, muestras)));
  const sn = $derived(pico.t / ruido);
  const ganchoPlano = $derived(Math.abs(b) < 3 ? 'en el plano' : Math.abs(b) < 15 ? 'cerca del plano' : 'lejos del plano');

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, _t, dt) => {
      const s = senal;
      // Antena movida: se reinicia la integración.
      const clave = `${l}|${b}`;
      if (clave !== apuntado) { apuntado = clave; borrar(); }
      reloj += dt;
      const intervalo = 1 / MUESTRAS_S;
      if (integrando) {
        while (reloj >= intervalo) { reloj -= intervalo; tomarMuestra(s); muestras++; }
      } else if (reloj >= intervalo) {
        // Sin integrar, el receptor muestra cada muestra suelta: ruido vivo.
        reloj = 0; suma = new Float64Array(CANALES); tomarMuestra(s); muestras = 1;
      }
      if (muestras > 0) medida = suma.map((v) => v / muestras);

      // Mapa del disco visto desde el polo norte galáctico: el Sol abajo, el centro arriba.
      const mR = Math.min(78, h * .18), esc = mR / 16; // px por kpc; el disco dibujado mide 16 kpc de radio
      const cgx = 22 + mR, cgy = 58 + mR; // centro galáctico
      const solx = cgx, soly = cgy + R0 * esc;
      x.strokeStyle = c.linea; x.lineWidth = 1;
      for (const rk of [4, 8, 12, 16]) { x.beginPath(); x.arc(cgx, cgy, rk * esc, 0, Math.PI * 2); x.stroke(); }
      x.fillStyle = c.tinta; x.beginPath(); x.arc(cgx, cgy, 3, 0, Math.PI * 2); x.fill();
      x.fillStyle = c.acento; x.beginPath(); x.arc(solx, soly, 3.5, 0, Math.PI * 2); x.fill();
      // l = 0 hacia el centro; l = 90° hacia donde gira el Sol (izquierda vista desde el norte).
      const lr = l * Math.PI / 180, largo = 18 * esc * Math.cos(b * Math.PI / 180);
      x.strokeStyle = c.marca; x.lineWidth = 1.5; x.setLineDash([4, 3]);
      x.beginPath(); x.moveTo(solx, soly); x.lineTo(solx - Math.sin(lr) * largo, soly - Math.cos(lr) * largo); x.stroke();
      x.setLineDash([]);
      x.font = MONO; x.fillStyle = c.suave; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillText('disco visto desde el norte', cgx - mR, cgy + mR + 22);
      x.fillText('sol', solx + 6, soly + 4);
      x.fillText('centro', cgx + 6, cgy - 4);

      // Espectro: frecuencia abajo, velocidad arriba.
      const g = { x: 2 * mR + 90, y: 80, w: 0, h: h - 136 };
      g.w = w - g.x - 24;
      if (w < 600) { g.x = 54; g.y = 2 * mR + 120; g.w = w - 78; g.h = h - g.y - 52; }
      const tMax = Math.max(40, ...s) * 1.25 + 10, tMin = -Math.max(15, ruido * 3);
      const fMin = fDeV(V_MAX), fMax = fDeV(-V_MAX);
      const px = (f: number) => g.x + (f - fMin) / (fMax - fMin) * g.w;
      const py = (t: number) => g.y + (1 - (t - tMin) / (tMax - tMin)) * g.h;

      x.strokeStyle = c.linea; x.lineWidth = 1; x.beginPath();
      for (let t = 0; t <= tMax; t += 20) { x.moveTo(g.x, py(t)); x.lineTo(g.x + g.w, py(t)); }
      x.stroke();
      x.strokeStyle = c.fuerte; x.beginPath(); x.moveTo(g.x, g.y); x.lineTo(g.x, g.y + g.h); x.lineTo(g.x + g.w, g.y + g.h); x.stroke();
      // Frecuencia en reposo.
      x.setLineDash([2, 4]); x.beginPath(); x.moveTo(px(HYDROGEN_LINE_MHZ), g.y); x.lineTo(px(HYDROGEN_LINE_MHZ), g.y + g.h); x.stroke(); x.setLineDash([]);

      // Señal ideal (fina, de fondo) y lo medido por el receptor.
      x.strokeStyle = c.fuerte; x.lineWidth = 1; x.beginPath();
      for (let i = 0; i < CANALES; i++) { const X = px(fDeV(vCanal(i))), Y = py(s[i]); if (i === 0) x.moveTo(X, Y); else x.lineTo(X, Y); }
      x.stroke();
      x.strokeStyle = c.acento; x.lineWidth = 1.4; x.beginPath();
      for (let i = 0; i < CANALES; i++) {
        const Y = Math.min(g.y + g.h, Math.max(g.y, py(medida[i]))), X = px(fDeV(vCanal(i)));
        if (i === 0) x.moveTo(X, Y); else x.lineTo(X, Y);
      }
      x.stroke();

      // Pico anotado con rotulador si destaca del ruido.
      if (sn > 4) {
        const X = px(fDeV(pico.v)), Y = Math.max(g.y + 14, py(pico.t));
        x.strokeStyle = c.marca; x.fillStyle = c.marca; x.lineWidth = 1.5;
        x.beginPath(); x.arc(X, Y, 7, 0, Math.PI * 2); x.stroke();
        x.textAlign = 'center'; x.fillText(`${formatNumber(fDeV(pico.v), 3)} MHz`, Math.min(g.x + g.w - 50, Math.max(g.x + 50, X)), Y - 14);
      }

      // Ejes.
      x.fillStyle = c.suave; x.textAlign = 'center'; x.textBaseline = 'top';
      for (let df = -1; df <= 1.001; df += .5) {
        const f = HYDROGEN_LINE_MHZ + df, X = px(f);
        x.fillText(formatNumber(f, 1), X, g.y + g.h + 8);
      }
      x.fillText('frecuencia (MHz)', g.x + g.w / 2, g.y + g.h + 24);
      x.textBaseline = 'alphabetic';
      for (const v of [-200, -100, 0, 100, 200]) x.fillText(`${v > 0 ? '+' : ''}${v}`, px(fDeV(v)), g.y - 8);
      x.fillText('velocidad (km/s)', g.x + g.w / 2, g.y - 24);
      x.textAlign = 'right'; x.textBaseline = 'middle';
      for (let t = 0; t <= tMax; t += 40) x.fillText(`${t} K`, g.x - 6, py(t));
      x.textBaseline = 'alphabetic';
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} alto={460} etiqueta={`radiotelescopio · l = ${l}°  b = ${b}°`}
      pie="modelo de rotación plana (R₀ = 8,5 kpc, V₀ = 220 km/s) · temperaturas de brillo aproximadas"
      descripcion={`Espectro de radio en torno a 1420,4 MHz hacia l = ${l}°, b = ${b}°`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Longitud galáctica (l)" pista="0° mira al centro de la galaxia; 180°, al borde exterior."
      bind:valor={l} min={0} max={359} paso={1} lectura={`${l}°`} minimo="centro" maximo="vuelta completa" />
    <Deslizador etiqueta="Latitud galáctica (b)" pista="Sal del plano y el hidrógeno casi desaparece."
      bind:valor={b} min={-90} max={90} paso={1} lectura={`${b}°`} minimo="polo sur" maximo="polo norte" />
    <div class="acciones-exp">
      <button class="boton principal" onclick={() => { if (!integrando) borrar(); integrando = !integrando; }}>
        {integrando ? 'Detener' : 'Integrar'}</button>
      <button class="boton" onclick={borrar}>Borrar</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Frecuencia observada', valor: sn > 4 ? `${formatNumber(fDeV(pico.v), 3)} MHz` : '—', pista: `reposo: ${formatNumber(HYDROGEN_LINE_MHZ, 3)} MHz` },
      { etiqueta: 'Velocidad radial', valor: sn > 4 ? `${pico.v > 0 ? '+' : ''}${formatNumber(vDeF(fDeV(pico.v)), 0)} km/s` : '—', pista: '+ se aleja · − se acerca' },
      { etiqueta: 'Señal / ruido', valor: formatNumber(Math.max(0, sn), 1), pista: sn > 6 ? 'detección clara' : sn > 4 ? 'detección dudosa' : 'perdida en el ruido' },
      { etiqueta: 'Muestras integradas', valor: formatNumber(muestras, 0), pista: `ruido ∝ 1/√n · ${ganchoPlano}` },
    ]} />
  {/snippet}
  {#snippet observa()}
    El hidrógeno neutro emite a 1420,405751 MHz, una longitud de onda de 21 cm. Al cruzar el plano de la Vía Láctea la
    señal sube, y su frecuencia se corre porque cada nube gira con la galaxia: hacia el centro (l = 0°) o el anticentro
    (l = 180°) no hay desplazamiento; entre medias aparecen varias nubes a distintas velocidades. Integrar promedia el
    ruido como 1/√n. Un radiotelescopio de verdad necesita además calibrar el receptor y, con antenas caseras, horas de integración.
  {/snippet}
</Experimento>
