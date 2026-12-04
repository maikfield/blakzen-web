<script lang="ts">
  import Lienzo from './Lienzo.svelte';
  let lambda = $state(520);
</script>

<figure class="figura">
  <div class="tarjeta">
    <div class="lienzo-fig"><Lienzo dibujo="onda" parametros={{ lambda }} etiqueta={`Onda de un fotón de ${lambda} nm`} /></div>
    <div class="controles">
      <label for="lambda">longitud de onda</label>
      <input id="lambda" type="range" min="380" max="750" bind:value={lambda}>
      <output for="lambda">{lambda} nm</output>
    </div>
  </div>
  <figcaption>El fotón como pliegue del tejido. Mueve la longitud de onda: cuanto más larga, más plana la arruga.</figcaption>
</figure>
