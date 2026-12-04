<script lang="ts">
  let { etiqueta, pista, valor = $bindable(), min, max, paso = 1, lectura, minimo, maximo }:
    { etiqueta: string; pista?: string; valor: number; min: number; max: number; paso?: number; lectura?: string; minimo?: string; maximo?: string } = $props();
  const id = 'd-' + Math.random().toString(36).slice(2, 8);
</script>

<div class="control">
  <div class="control-cab">
    <div><label for={id}>{etiqueta}</label>{#if pista}<small>{pista}</small>{/if}</div>
    {#if lectura}<output for={id}>{lectura}</output>{/if}
  </div>
  <input {id} type="range" {min} {max} step={paso} bind:value={valor}>
  {#if minimo || maximo}<div class="fila"><span>{minimo}</span><span>{maximo}</span></div>{/if}
</div>
