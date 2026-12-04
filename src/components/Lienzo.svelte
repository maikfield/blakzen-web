<script lang="ts">
  // Lienzo animado: dibuja solo mientras se ve y respeta «reducir movimiento».
  import { onMount } from 'svelte';
  import { dibujos, type NombreDibujo, type Parametros } from '../lab/dibujos.ts';

  let { dibujo, parametros = {}, etiqueta }: { dibujo: NombreDibujo; parametros?: Parametros; etiqueta: string } = $props();
  let lienzo: HTMLCanvasElement;

  onMount(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = false, id = 0;
    const pintar = (t: number) => {
      dibujos[dibujo](lienzo, quieto ? 1200 : t, parametros);
      if (visible && !quieto) id = requestAnimationFrame(pintar);
    };
    const obs = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(id);
      if (visible) id = requestAnimationFrame(pintar);
    });
    obs.observe(lienzo);
    const rehacer = () => quieto && pintar(0);
    addEventListener('resize', rehacer);
    return () => { obs.disconnect(); cancelAnimationFrame(id); removeEventListener('resize', rehacer); };
  });

  // Con movimiento reducido, repinta al cambiar los parámetros.
  $effect(() => { JSON.stringify(parametros); if (lienzo && matchMedia('(prefers-reduced-motion: reduce)').matches) dibujos[dibujo](lienzo, 1200, parametros); });
</script>

<canvas bind:this={lienzo} role="img" aria-label={etiqueta}></canvas>

<style>
  canvas { display: block; width: 100%; height: 100%; }
</style>
