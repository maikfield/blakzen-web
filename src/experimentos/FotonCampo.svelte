<script lang="ts">
  // El fotón como perturbación de un campo. El campo electromagnético llena todo el espacio
  // (aquí, una fila de puntos); un fotón es una ondulación de ese campo que se lleva un
  // paquete de energía E = h·f. La onda se extiende, pero el detector la registra a golpes:
  // tantos clics como cuantos lleva el paquete, cada uno con la energía completa h·f.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { MONO, azar, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { colorForWavelength, photonEnergyEv } from '../lab/fisica.ts';

  const VELOCIDAD = 230;      // px/s: «c» en la escala del lienzo
  const PUNTOS = 140;         // puntos del campo dibujados
  const MARGEN_DET = 70;      // distancia del detector al borde derecho

  type Paquete = { nacio: number; lambda: number; n: number; detectado: boolean };
  type Clic = { t: number; y: number; lambda: number };

  let lambda = $state(520);
  let cuantos = $state(1);
  let vacio = $state<'si' | 'no'>('si');
  let clics = $state(0);
  let energiaDetectada = $state(0);

  const paquetes: Paquete[] = [];
  const registro: Clic[] = [];
  const pendientes: Clic[] = [];
  const r = azar(1905);
  let ahora = 0;

  const energia = $derived(photonEnergyEv(lambda));

  function excitar() {
    paquetes.push({ nacio: ahora, lambda, n: cuantos, detectado: false });
    if (paquetes.length > 6) paquetes.shift();
  }
  function borrar() {
    registro.length = 0; pendientes.length = 0; clics = 0; energiaDetectada = 0;
  }

  // Muestra de una gaussiana (Box-Muller) para repartir los clics dentro del paquete.
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    return (x, w, h, t) => {
      ahora = t;
      const y0 = h * .42, ancho = w - MARGEN_DET - 30, xDet = 30 + ancho;
      const sigma = 46; // anchura del paquete en px

      // Valor del campo en cada punto: suma de paquetes más, si se quiere, el ruido del vacío.
      const campo = (px: number) => {
        let v = 0;
        for (const p of paquetes) {
          const centro = 30 + (t - p.nacio) * VELOCIDAD;
          const d = px - centro;
          if (Math.abs(d) > sigma * 4) continue;
          const k = 2 * Math.PI / (p.lambda / 9);       // λ en pantalla proporcional a λ real
          const amp = 26 * Math.sqrt(p.n);              // energía ∝ amplitud²
          v += amp * Math.exp(-(d * d) / (2 * sigma * sigma)) * Math.cos(k * d);
        }
        if (vacio === 'si') v += 2.2 * Math.sin(px * .37 + t * 7.1) * Math.sin(px * .11 - t * 3.3);
        return v;
      };

      // Eje del campo y marcas de los puntos (cada punto es un «oscilador» del campo).
      x.strokeStyle = c.linea; x.lineWidth = 1;
      x.beginPath(); x.moveTo(30, y0); x.lineTo(xDet, y0); x.stroke();
      x.strokeStyle = c.fuerte;
      for (let i = 0; i <= PUNTOS; i++) {
        const px = 30 + ancho * i / PUNTOS, v = campo(px);
        x.beginPath(); x.moveTo(px, y0); x.lineTo(px, y0 - v); x.stroke();
      }
      // La curva del campo, en el color de la luz si es visible.
      const ultimo = paquetes[paquetes.length - 1];
      x.strokeStyle = ultimo ? colorForWavelength(ultimo.lambda) : c.acento;
      x.lineWidth = 2.2; x.beginPath();
      for (let px = 30; px <= xDet; px += 2) x.lineTo(px, y0 - campo(px));
      x.stroke();
      x.strokeStyle = c.tinta; x.lineWidth = .6; x.beginPath();
      for (let px = 30; px <= xDet; px += 2) x.lineTo(px, y0 - campo(px));
      x.stroke();

      // Fuente a la izquierda.
      x.fillStyle = c.tinta; x.font = MONO;
      x.fillText('fuente', 12, y0 + 70);
      x.beginPath(); x.arc(30, y0, 5, 0, Math.PI * 2); x.fill();

      // Detector: una pantalla vertical. Cuando el paquete llega, se programan n clics.
      x.strokeStyle = c.tinta; x.lineWidth = 3;
      x.beginPath(); x.moveTo(xDet + 8, y0 - 90); x.lineTo(xDet + 8, y0 + 90); x.stroke();
      x.fillText('detector', xDet - 18, y0 + 110);
      for (const p of paquetes) {
        const centro = 30 + (t - p.nacio) * VELOCIDAD;
        if (!p.detectado && centro >= xDet - sigma) {
          p.detectado = true;
          for (let i = 0; i < p.n; i++) {
            const retraso = Math.abs(gauss()) * sigma / VELOCIDAD;
            pendientes.push({ t: t + retraso, y: y0 + gauss() * 30, lambda: p.lambda });
          }
        }
      }
      // Paquetes que ya han salido del lienzo se olvidan.
      for (let i = paquetes.length - 1; i >= 0; i--) if (30 + (t - paquetes[i].nacio) * VELOCIDAD > w + sigma * 4) paquetes.splice(i, 1);

      // Los clics llegan de uno en uno, cada uno con la energía completa.
      for (let i = pendientes.length - 1; i >= 0; i--) {
        if (pendientes[i].t <= t) {
          registro.push(pendientes[i]);
          clics += 1; energiaDetectada += photonEnergyEv(pendientes[i].lambda);
          pendientes.splice(i, 1);
        }
      }
      for (const k of registro.slice(-40)) {
        const edad = t - k.t;
        const yy = Math.max(y0 - 85, Math.min(y0 + 85, k.y));
        x.fillStyle = c.marca; x.globalAlpha = Math.max(.25, 1 - edad / 4);
        x.beginPath(); x.arc(xDet + 8, yy, 4, 0, Math.PI * 2); x.fill();
        if (edad < .35) { x.strokeStyle = c.marca; x.lineWidth = 1.5; x.beginPath(); x.arc(xDet + 8, yy, 6 + edad * 40, 0, Math.PI * 2); x.stroke(); }
      }
      x.globalAlpha = 1;

      // Registro de energías: todas las barras miden lo mismo, h·f.
      const baseY = h - 34, altoMax = 46, n = registro.length;
      x.fillStyle = c.suave; x.fillText('energía de cada clic', 30, baseY - altoMax - 12);
      x.strokeStyle = c.linea; x.beginPath(); x.moveTo(30, baseY); x.lineTo(w - 30, baseY); x.stroke();
      const visibles = registro.slice(-60);
      const maxE = Math.max(3.3, ...visibles.map((k) => photonEnergyEv(k.lambda)));
      visibles.forEach((k, i) => {
        const e = photonEnergyEv(k.lambda), alto = altoMax * e / maxE;
        x.fillStyle = colorForWavelength(k.lambda);
        x.fillRect(32 + i * 9, baseY - alto, 6, alto);
        x.strokeStyle = c.tinta; x.lineWidth = .5; x.strokeRect(32 + i * 9, baseY - alto, 6, alto);
      });
      if (!n) { x.fillStyle = c.suave; x.fillText('aún no ha llegado nada', 30, baseY - 8); }
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} alto={480} etiqueta="campo electromagnético" pie="la onda se extiende por el campo, pero el detector la registra a golpes de h·f"
      descripcion={`Campo electromagnético con paquetes de ${cuantos} cuantos de ${lambda} nm y un detector que ha registrado ${clics} clics`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Longitud de onda" pista="Fija la frecuencia, y con ella la energía de cada cuanto." bind:valor={lambda}
      min={380} max={750} lectura={`${lambda} nm`} minimo="violeta" maximo="rojo" />
    <Deslizador etiqueta="Cuantos en el paquete (n)" pista="La energía crece con el cuadrado de la amplitud: amplitud ∝ √n."
      bind:valor={cuantos} min={1} max={5} lectura={`n = ${cuantos}`} minimo="1 fotón" maximo="5" />
    <Selector etiqueta="Fluctuaciones del vacío" bind:valor={vacio}
      opciones={[{ valor: 'si', texto: 'Mostrar' }, { valor: 'no', texto: 'Ocultar' }]} />
    <div class="acciones-exp">
      <button class="boton principal" onclick={excitar}>Excitar el campo</button>
      <button class="boton" onclick={borrar}>Borrar registro</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Energía por cuanto', valor: `${energia.toFixed(2)} eV`, pista: 'E = h·f' },
      { etiqueta: 'Energía del paquete', valor: `${(energia * cuantos).toFixed(2)} eV`, pista: `${cuantos} × h·f` },
      { etiqueta: 'Clics detectados', valor: String(clics), pista: 'uno por cuanto' },
      { etiqueta: 'Energía detectada', valor: `${energiaDetectada.toFixed(2)} eV`, pista: 'siempre en múltiplos de h·f' },
    ]} />
  {/snippet}
  {#snippet observa()}
    El campo está en todas partes, incluso «vacío» tiene una agitación mínima. Al excitarlo, la perturbación viaja
    como una onda extendida, pero el detector nunca recibe medio fotón: suena un clic por cuanto, y cada clic trae la
    energía completa h·f. Duplicar los cuantos no hace clics más fuertes, hace más clics. Ese es el eslabón con la manta:
    el campo es la tela y el fotón, una ondulación que se lleva un paquete exacto de energía.
  {/snippet}
</Experimento>
