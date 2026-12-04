<script lang="ts">
  // Esqueleto común: escenario a la izquierda, panel de controles a la derecha y,
  // debajo, «Lo que se observa».
  import type { Snippet } from 'svelte';
  let { escenario, panel, observa }: { escenario: Snippet; panel: Snippet; observa?: Snippet } = $props();
</script>

<div class="experimento">
  <div>{@render escenario()}</div>
  <aside class="panel"><div class="tarjeta panel-controles">{@render panel()}</div></aside>
</div>
{#if observa}<div class="observa"><strong>Lo que se observa</strong><p>{@render observa()}</p></div>{/if}
