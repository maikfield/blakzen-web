<script lang="ts">
  // Una sola isla para la página de experimento: elige el componente por su slug.
  import BigBang from './BigBang.svelte';
  import Manta from './Manta.svelte';

  const componentes = { 'big-bang': BigBang, 'la-manta': Manta } as const;
  let { slug }: { slug: keyof typeof componentes } = $props();
  const Componente = $derived(componentes[slug]);
</script>

<Componente />
