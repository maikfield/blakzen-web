<script lang="ts">
  // Fotón contra materia: el mismo tipo de partícula, con distinta energía, altera escalas distintas
  // de la materia. Mueve electrones libres, gira moléculas, hace vibrar enlaces, excita electrones,
  // rompe enlaces o arranca electrones del átomo.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import Selector from '../components/lab/Selector.svelte';
  import { MONO, tintas, type DibujoEscena } from '../lab/escena.ts';
  import { colorForWavelength, formatEnergy, formatWavelength, photonEnergyEv } from '../lab/fisica.ts';

  type Banda = 'radio' | 'microondas' | 'infrarrojo' | 'visible' | 'ultravioleta' | 'ionizante';

  const BANDAS: Record<Banda, { texto: string; nm: number; afecta: string; efecto: string; ejemplo: string; ondaPx: number }> = {
    radio: {
      texto: 'Radio', nm: 1e9, afecta: 'Electrones libres de un metal', ejemplo: 'Wi-Fi, TDT, radio FM', ondaPx: 46,
      efecto: 'La energía es tan baja que no altera ningún enlace: solo empuja los electrones libres de la antena de un lado a otro.',
    },
    microondas: {
      texto: 'Microondas', nm: 122e6, afecta: 'Molécula polar completa', ejemplo: 'Horno de microondas a 2,45 GHz', ondaPx: 32,
      efecto: 'Su campo oscilante hace girar moléculas polares como el agua. Al chocar con las vecinas, ese giro se reparte como calor.',
    },
    infrarrojo: {
      texto: 'Infrarrojo', nm: 10_000, afecta: 'Enlaces químicos', ejemplo: 'Estufa, visión térmica', ondaPx: 20,
      efecto: 'Hace vibrar los enlaces como si fueran muelles. Esa vibración es lo que la piel percibe como calor.',
    },
    visible: {
      texto: 'Visible', nm: 550, afecta: 'Electrones de valencia', ejemplo: 'Fotosíntesis, visión', ondaPx: 12,
      efecto: 'Sube un electrón a un nivel superior sin romper nada. Al volver a su sitio emite otro fotón: así se ven los colores.',
    },
    ultravioleta: {
      texto: 'Ultravioleta', nm: 260, afecta: 'Enlaces del ADN', ejemplo: 'Quemaduras solares', ondaPx: 8,
      efecto: 'Ya lleva energía suficiente para romper enlaces químicos delicados y dejar la molécula partida en fragmentos.',
    },
    ionizante: {
      texto: 'Rayos X / gamma', nm: 0.1, afecta: 'Electrones internos', ejemplo: 'Radiografías, radioterapia', ondaPx: 4,
      efecto: 'Arranca electrones de cuajo y deja el átomo ionizado. Es radiación ionizante: rompe la estructura molecular.',
    },
  };
  const ORDEN = Object.keys(BANDAS) as Banda[];

  const CICLO = 2.6;     // s por ciclo completo
  const IMPACTO = 0.5;   // fracción del ciclo en que el fotón llega

  let banda = $state<Banda>('visible');
  const conf = $derived(BANDAS[banda]);

  const dibujo = (): DibujoEscena => {
    const c = tintas();
    let ultima: Banda | null = null, t0 = 0;

    return (x, w, h, t) => {
      // Al cambiar de banda, el ciclo empieza de nuevo con el fotón entrando.
      if (banda !== ultima) { ultima = banda; t0 = t; }
      const b = BANDAS[banda];
      const visible = b.nm >= 380 && b.nm <= 780;
      const color = visible ? colorForWavelength(b.nm) : c.tinta;
      const tt = t - t0;
      const fase = (tt % CICLO) / CICLO;
      const recorrido = Math.min(1, fase / IMPACTO);
      const llegado = fase >= IMPACTO;
      const reaccion = llegado ? (fase - IMPACTO) / (1 - IMPACTO) : 0;
      const cx = w * 0.62, cy = h / 2;

      const nucleo = (px: number, py: number, r: number) => {
        x.fillStyle = c.linea; x.strokeStyle = c.tinta; x.lineWidth = 1.5;
        x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); x.stroke();
      };
      const electron = (px: number, py: number, r = 4) => {
        x.fillStyle = c.acento;
        x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
      };
      const rotulo = (texto: string, dy: number) => {
        x.fillStyle = c.suave; x.font = MONO; x.textAlign = 'center';
        x.fillText(texto, cx, cy + dy);
      };

      // Fotón entrante: un paquete de onda con el color de su banda (tinta si no es visible).
      if (!llegado) {
        const px0 = recorrido * cx, ancho = 74;
        x.strokeStyle = color; x.lineWidth = 2; x.lineJoin = 'round';
        x.beginPath();
        let empezado = false;
        for (let off = -ancho; off <= 0; off += 1.5) {
          const px = px0 + off;
          if (px < 0) continue;
          const env = Math.cos((off / ancho) * (Math.PI / 2));
          const py = cy + Math.sin((off / b.ondaPx) * Math.PI * 2 + tt * 8) * 16 * env;
          if (!empezado) { x.moveTo(px, py); empezado = true; } else x.lineTo(px, py);
        }
        x.stroke();
      }

      if (banda === 'radio') {
        // Barra metálica con electrones libres que oscilan; el metal no cambia.
        const bw = 190, bh = 34;
        const desplaza = llegado ? Math.sin(reaccion * Math.PI * 6) * 14 : 0;
        x.fillStyle = c.papel; x.strokeStyle = c.fuerte; x.lineWidth = 1.5;
        x.beginPath(); x.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 8); x.fill(); x.stroke();
        for (let i = 0; i < 7; i++) electron(cx - bw / 2 + 22 + i * 25 + desplaza, cy, 3.5);
        if (llegado) {
          // Flecha roja: sentido del empuje del campo.
          const dir = Math.sign(Math.cos(reaccion * Math.PI * 6)) || 1;
          x.strokeStyle = c.marca; x.fillStyle = c.marca; x.lineWidth = 1.5;
          const ya = cy - bh / 2 - 14;
          x.beginPath(); x.moveTo(cx - 24 * dir, ya); x.lineTo(cx + 24 * dir, ya); x.stroke();
          x.beginPath(); x.moveTo(cx + 24 * dir, ya); x.lineTo(cx + 17 * dir, ya - 4); x.lineTo(cx + 17 * dir, ya + 4); x.closePath(); x.fill();
        }
        rotulo('los electrones oscilan, el metal no cambia', 52);
      } else if (banda === 'visible' || banda === 'ionizante') {
        // Átomo con dos niveles.
        const r1 = 30, r2 = 58;
        x.strokeStyle = c.fuerte; x.lineWidth = 1; x.setLineDash([3, 4]);
        for (const r of [r1, r2]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke(); }
        x.setLineDash([]);
        nucleo(cx, cy, 13);
        const ang = tt * 2.2;

        if (banda === 'visible') {
          const excitado = llegado && reaccion < 0.62;
          const r = excitado ? r2 : r1;
          electron(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
          if (llegado && reaccion >= 0.62) {
            // Al volver al nivel bajo reemite un fotón de la misma energía.
            const em = (reaccion - 0.62) / 0.38;
            x.strokeStyle = colorForWavelength(b.nm, 1 - em); x.lineWidth = 2.5;
            x.beginPath(); x.arc(cx, cy, r2 + em * 70, -0.6, 0.6); x.stroke();
          }
          rotulo(excitado ? 'electrón excitado' : llegado ? 'vuelve y emite un fotón' : 'electrón en su nivel', 92);
        } else {
          if (!llegado) {
            electron(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
          } else {
            // Ionización: el electrón sale disparado y no vuelve.
            const d = reaccion * (w * 0.4);
            x.strokeStyle = c.acento; x.globalAlpha = .45; x.lineWidth = 1.5; x.setLineDash([4, 4]);
            x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + d, cy - d * 0.42); x.stroke();
            x.setLineDash([]); x.globalAlpha = 1;
            electron(cx + d, cy - d * 0.42);
            // Marca roja: el hueco que deja, el átomo queda con carga.
            x.strokeStyle = c.marca; x.lineWidth = 1.5;
            x.beginPath(); x.arc(cx, cy, 21, 0, Math.PI * 2); x.stroke();
            x.fillStyle = c.marca; x.font = MONO; x.textAlign = 'left';
            x.fillText('+', cx + 18, cy - 16);
          }
          rotulo(llegado ? 'átomo ionizado' : 'átomo neutro', 92);
        }
      } else {
        // Molécula de agua: gira (microondas), vibra (infrarrojo) o se rompe (ultravioleta).
        const giro = banda === 'microondas' && llegado ? reaccion * Math.PI * 2.4 : 0;
        const estira = banda === 'infrarrojo' && llegado ? Math.sin(reaccion * Math.PI * 10) * 9 : 0;
        const separa = banda === 'ultravioleta' && llegado ? reaccion * 70 : 0;
        const enlace = 46 + estira, medio = 0.92;

        x.save();
        x.translate(cx, cy); x.rotate(giro);
        const hs = [
          { x: Math.cos(-medio) * enlace - separa, y: Math.sin(-medio) * enlace - separa * 0.5 },
          { x: Math.cos(medio) * enlace + separa, y: Math.sin(medio) * enlace + separa * 0.5 },
        ];
        if (separa < 30) {
          x.strokeStyle = c.tinta; x.globalAlpha = 1 - separa / 30; x.lineWidth = 3;
          for (const p of hs) { x.beginPath(); x.moveTo(0, 0); x.lineTo(p.x, p.y); x.stroke(); }
          x.globalAlpha = 1;
        } else {
          // Marca roja donde estaba el enlace.
          x.strokeStyle = c.marca; x.lineWidth = 1.5; x.setLineDash([3, 4]);
          for (const p of hs) { x.beginPath(); x.moveTo(0, 0); x.lineTo(p.x * .5, p.y * .5); x.stroke(); }
          x.setLineDash([]);
        }
        nucleo(0, 0, 18);
        for (const p of hs) nucleo(p.x, p.y, 11);
        x.fillStyle = c.tinta; x.font = MONO; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('O', 0, 0);
        for (const p of hs) x.fillText('H', p.x, p.y);
        x.textBaseline = 'alphabetic';
        x.restore();

        const rot = banda === 'microondas'
          ? (llegado ? 'la molécula gira' : 'molécula en reposo')
          : banda === 'infrarrojo'
            ? (llegado ? 'los enlaces vibran' : 'enlaces estables')
            : (separa > 30 ? 'enlace roto' : llegado ? 'enlace tensándose' : 'molécula intacta');
        rotulo(rot, 92);
      }
    };
  };
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} etiqueta="fotón contra materia" pie="el fotón llega desde la izquierda y la materia reacciona según su energía"
      descripcion={`Un fotón de ${conf.texto.toLowerCase()} (${formatEnergy(photonEnergyEv(conf.nm))}) actúa sobre: ${conf.afecta.toLowerCase()}`} />
  {/snippet}
  {#snippet panel()}
    <Selector etiqueta="Banda del espectro" opciones={ORDEN.map((k) => ({ valor: k, texto: BANDAS[k].texto }))} bind:valor={banda} />
    <Lecturas datos={[
      { etiqueta: 'Longitud de onda', valor: formatWavelength(conf.nm) },
      { etiqueta: 'Energía por fotón', valor: formatEnergy(photonEnergyEv(conf.nm)), pista: 'E = h·c / λ' },
      { etiqueta: 'Qué afecta', valor: conf.afecta },
      { etiqueta: 'Ejemplo', valor: conf.ejemplo },
    ]} />
    <p class="efecto">{conf.efecto}</p>
  {/snippet}
  {#snippet observa()}
    El fotón es siempre el mismo tipo de partícula: lo único que cambia es su energía. Esa energía decide qué escala de
    la materia puede alterar, desde mover electrones libres hasta arrancarlos del átomo. Por eso la frontera de lo
    peligroso no es la intensidad sino la energía de cada fotón: a partir del ultravioleta, un solo fotón ya rompe enlaces.
  {/snippet}
</Experimento>

<style>
  .efecto { font-size: 15px; line-height: 1.5; color: var(--suave); border-left: 3px solid var(--acento); padding: 2px 0 2px 12px; }
</style>
