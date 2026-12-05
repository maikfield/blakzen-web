<script lang="ts">
  // Una sola isla para la página de experimento: elige el componente por su slug.
  import BigBang from './BigBang.svelte';
  import Manta from './Manta.svelte';
  import Decaimiento from './Decaimiento.svelte';
  import Estirador from './Estirador.svelte';
  import Multiverso from './Multiverso.svelte';
  import OndasDeFotones from './OndasDeFotones.svelte';
  import Materia from './Materia.svelte';
  import Espectrografo from './Espectrografo.svelte';
  import CajaDeEspejos from './CajaDeEspejos.svelte';
  import Linea21cm from './Linea21cm.svelte';
  import FinDelUniverso from './FinDelUniverso.svelte';
  import FotonCampo from './FotonCampo.svelte';
  import QuienAcelera from './QuienAcelera.svelte';

  const componentes = { 'big-bang': BigBang, 'la-manta': Manta, decaimiento: Decaimiento, estirador: Estirador, multiverso: Multiverso, 'ondas-de-fotones': OndasDeFotones, materia: Materia,
    espectrografo: Espectrografo, 'caja-de-espejos': CajaDeEspejos, 'linea-21-cm': Linea21cm, 'fin-del-universo': FinDelUniverso,
    'foton-campo': FotonCampo, 'quien-acelera': QuienAcelera } as const;
  let { slug }: { slug: keyof typeof componentes } = $props();
  const Componente = $derived(componentes[slug]);
</script>

<Componente />
