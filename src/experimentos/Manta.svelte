<script lang="ts">
  // La manta interactiva: un pliegue gaussiano en la malla del espacio-tiempo.
  // Al subir la energía el pliegue se estrecha y se hunde; al máximo, el tejido se rompe.
  import Experimento from '../components/lab/Experimento.svelte';
  import Escenario from '../components/lab/Escenario.svelte';
  import Deslizador from '../components/lab/Deslizador.svelte';
  import Lecturas from '../components/lab/Lecturas.svelte';
  import { dibujos } from '../lab/dibujos.ts';
  import type { DibujoEscena } from '../lab/escena.ts';

  let energia = $state(40);
  const rota = $derived(energia > 97);
  const ancho = $derived(.5 - energia / 100 * .42);

  // Reutiliza el dibujo de la portada; recibe el lienzo directamente.
  const dibujo = (): DibujoEscena => (x, _w, _h, t) => dibujos.mantaEnergia(x.canvas, t * 1000, { energia });
</script>

<Experimento>
  {#snippet escenario()}
    <Escenario {dibujo} alto={540} etiqueta="espacio-tiempo" pie="el pliegue es una analogía visual de la teoría de la manta"
      descripcion={`Malla del espacio-tiempo con un pliegue al ${energia} % de energía`} />
  {/snippet}
  {#snippet panel()}
    <Deslizador etiqueta="Energía" pista="A poca energía la arruga es ancha y plana; al subirla se vuelve un pico afilado."
      bind:valor={energia} min={0} max={100} lectura={`${energia} %`} minimo="0 %" maximo="100 %" />
    <div class="acciones-exp">
      <button class="boton" onclick={() => (energia = 40)}>Reiniciar</button>
      <button class="boton principal" onclick={() => (energia = 100)}>Al máximo</button>
    </div>
    <Lecturas datos={[
      { etiqueta: 'Anchura del pliegue', valor: ancho.toFixed(2), pista: 'en unidades de la malla' },
      { etiqueta: 'Estado', valor: rota ? 'se rompe' : 'aguanta', pista: rota ? 'singularidad' : 'curvatura suave' },
    ]} />
    <span class="nota-margen" style="font-size:21px">prueba a llevarlo al 100 % →</span>
  {/snippet}
  {#snippet observa()}
    La malla es el espacio-tiempo como una manta. Un fotón no viaja <em>sobre</em> ella: es un pliegue de la propia tela.
    Cuanta más energía, más cerrado y profundo el pliegue, hasta que al máximo el tejido se rompe.
  {/snippet}
</Experimento>
