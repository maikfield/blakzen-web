// Experimentos con página propia, por slug. Al portar uno nuevo, añádelo aquí
// y en PorSlug.svelte.
export const conPagina = ['big-bang', 'la-manta', 'decaimiento', 'estirador', 'multiverso', 'ondas-de-fotones', 'materia', 'espectrografo', 'caja-de-espejos', 'linea-21-cm', 'fin-del-universo', 'foton-campo', 'quien-acelera'] as const;

export const tienePagina = (slug: string) => (conPagina as readonly string[]).includes(slug);
