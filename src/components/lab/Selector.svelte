<script lang="ts" generics="T extends string | number">
  let { etiqueta, opciones, valor = $bindable() }:
    { etiqueta: string; opciones: { valor: T; texto: string }[]; valor: T } = $props();
</script>

<div class="control">
  <p class="control-titulo">{etiqueta}</p>
  <div class="opciones" role="group" aria-label={etiqueta}>
    {#each opciones as o (o.valor)}
      <button type="button" aria-pressed={valor === o.valor} onclick={() => (valor = o.valor)}>{o.texto}</button>
    {/each}
  </div>
</div>
