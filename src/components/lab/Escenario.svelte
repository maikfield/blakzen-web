<script lang="ts">
  // Lienzo del experimento con etiqueta arriba y pie de nota abajo.
  import { onMount } from 'svelte';
  import { escena, type DibujoEscena } from '../../lab/escena.ts';

  let { dibujo, etiqueta, pie, alto = 460, descripcion }:
    { dibujo: () => DibujoEscena; etiqueta?: string; pie?: string; alto?: number; descripcion: string } = $props();
  let lienzo: HTMLCanvasElement;
  onMount(() => escena(lienzo, dibujo));
</script>

<div class="escenario tarjeta">
  <div class="lienzo-exp" style:height="{alto}px">
    <canvas bind:this={lienzo} role="img" aria-label={descripcion}></canvas>
    {#if etiqueta}<span class="etiqueta-escena">{etiqueta}</span>{/if}
  </div>
  {#if pie}<p class="pie-escena">{pie}</p>{/if}
</div>

<style>
  canvas { display: block; width: 100%; height: 100%; }
</style>
