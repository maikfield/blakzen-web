<script lang="ts">
  // Lienzo del experimento con etiqueta arriba y pie de nota abajo. Con `apuntar`, el
  // lienzo avisa de dónde se toca o se arrastra, en píxeles CSS desde su esquina.
  import { onMount } from 'svelte';
  import { escena, type DibujoEscena } from '../../lab/escena.ts';

  let { dibujo, etiqueta, pie, alto = 460, descripcion, apuntar }:
    { dibujo: () => DibujoEscena; etiqueta?: string; pie?: string; alto?: number; descripcion: string;
      apuntar?: (x: number, y: number, ancho: number, alto: number) => void } = $props();
  let lienzo: HTMLCanvasElement;
  onMount(() => escena(lienzo, dibujo));

  // Con el dedo, el gesto no cuenta hasta saber si es un toque o un arrastre horizontal:
  // así, deslizar la página por encima del lienzo no mueve nada.
  let dedo: { x: number; y: number; arrastra: boolean } | null = null;

  function tocar(e: PointerEvent) {
    if (!apuntar) return;
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return;
      lienzo.setPointerCapture(e.pointerId);
      dedo = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, arrastra: false } : null;
      if (dedo) return;
    } else {
      if (!lienzo.hasPointerCapture(e.pointerId)) return;
      if (dedo && !dedo.arrastra && e.type === 'pointermove') {
        const dx = Math.abs(e.clientX - dedo.x), dy = Math.abs(e.clientY - dedo.y);
        if (dx < 8 || dx < dy) return;
        dedo.arrastra = true;
      }
    }
    const r = lienzo.getBoundingClientRect();
    apuntar(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
  }
</script>

<div class="escenario tarjeta">
  <div class="lienzo-exp" style:height="{alto}px">
    <canvas bind:this={lienzo} role="img" aria-label={descripcion} class:apuntable={!!apuntar}
      onpointerdown={tocar} onpointermove={tocar} onpointerup={tocar}></canvas>
    {#if etiqueta}<span class="etiqueta-escena">{etiqueta}</span>{/if}
  </div>
  {#if pie}<p class="pie-escena">{pie}</p>{/if}
</div>

<style>
  canvas { display: block; width: 100%; height: 100%; }
  /* Arrastrar en horizontal mueve el experimento; en vertical, la página sigue su curso. */
  .apuntable { cursor: crosshair; touch-action: pan-y; }
</style>
