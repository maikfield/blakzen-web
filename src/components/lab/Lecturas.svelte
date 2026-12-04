<script lang="ts">
  let { datos }: { datos: { etiqueta: string; valor: string; pista?: string }[] } = $props();
</script>

<dl class="lecturas" aria-live="polite">
  {#each datos as d (d.etiqueta)}
    <div><dt>{d.etiqueta}</dt><dd>{d.valor}</dd>{#if d.pista}<small>{d.pista}</small>{/if}</div>
  {/each}
</dl>
