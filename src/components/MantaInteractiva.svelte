<script lang="ts">
  import type { Snippet } from 'svelte';
  import Lienzo from './Lienzo.svelte';
  let { children }: { children?: Snippet } = $props();
  let energia = $state(40);
  const rota = $derived(energia > 97);
</script>

<div class="experimento">
  <div class="escenario tarjeta">
    <div class="lienzo-exp"><Lienzo dibujo="mantaEnergia" parametros={{ energia }} etiqueta={`Malla del espacio-tiempo con un pliegue al ${energia} % de energía`} /></div>
    <div class="lectura-dato" aria-live="polite">
      <span>energía <b>{energia} %</b></span>
      <span>{rota ? 'el tejido se rompe' : 'el pliegue aguanta'}</span>
    </div>
  </div>

  <aside class="panel">
    <div class="tarjeta">
      <h3>Inyecta energía en el tejido</h3>
      <p style="font-size:15px;color:var(--suave);margin-bottom:14px">A poca energía la arruga es ancha y plana. Al subirla se vuelve un pico cada vez más afilado.</p>
      <label for="energia">Energía</label>
      <input id="energia" type="range" min="0" max="100" bind:value={energia}>
      <div class="fila"><span>0 %</span><span>100 %</span></div>
      <div class="botones">
        <button class="boton" onclick={() => (energia = 40)}>Reiniciar</button>
        <button class="boton principal" onclick={() => (energia = 100)}>Al máximo</button>
      </div>
    </div>
    {@render children?.()}
  </aside>
</div>
