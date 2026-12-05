import type { NombreDibujo } from './dibujos.ts';

export type Grupo = 'cosmo' | 'fisica' | 'astro';

export interface Experimento {
  /** Dirección de su página: /lab/<slug>/ */
  slug: string;
  paso: number;
  titulo: string;
  tema: string;
  grupo: Grupo;
  intro: string;
  /** Qué es analogía y qué es física establecida. */
  rigor: string;
  dibujo?: NombreDibujo;
  /** Artículo del blog que lo cuenta (su id). */
  articulo?: string;
  pendiente?: boolean;
}

export const grupos: Record<Grupo, string> = {
  cosmo: 'Cosmología',
  fisica: 'Física y óptica',
  astro: 'Astronomía',
};

/** El hilo del Lab: del espectro al fin del universo. */
export const hilo = [
  { texto: 'espectro', hecho: true },
  { texto: 'cómo se mide', hecho: true },
  { texto: 'qué es un fotón', hecho: true },
  { texto: 'decaimiento', hecho: true },
  { texto: 'fotón como campo', hecho: true },
  { texto: 'la manta', hecho: true },
  { texto: 'Big Bang', hecho: true },
  { texto: 'quién acelera', hecho: true },
  { texto: 'multiverso', hecho: true },
  { texto: 'fin del universo', hecho: true },
];

export const experimentos: Experimento[] = [
  { slug: 'ondas-de-fotones', paso: 1, titulo: 'Ondas de fotones', tema: 'Física', grupo: 'fisica', dibujo: 'onda',
    intro: 'Cambia la longitud de onda y mira cómo cambia la energía del fotón.',
    rigor: 'La onda dibujada es una representación del campo electromagnético, no la trayectoria de una partícula.' },
  { slug: 'materia', paso: 2, titulo: 'Qué le hace cada onda a la materia', tema: 'Física', grupo: 'fisica', dibujo: 'espectro',
    intro: 'Qué escala de la materia excita cada banda del espectro.',
    rigor: 'Las fronteras entre bandas son aproximadas: la interacción depende también del material y de la energía exacta.' },
  { slug: 'espectrografo', paso: 3, titulo: 'Espectrógrafo virtual', tema: 'Astronomía', grupo: 'astro', dibujo: 'redshift',
    intro: 'Cambia la fuente y reconoce sus líneas de emisión.',
    rigor: 'La composición real de una fuente se determina con calibración, resolución y análisis espectral.' },
  { slug: 'decaimiento', paso: 4, titulo: 'La escalera del decaimiento', tema: 'Física cuántica', grupo: 'fisica', dibujo: 'escalera',
    intro: 'Cómo cambia la energía de un fotón según el mecanismo.',
    rigor: 'Un fotón no pierde energía por un decaimiento espontáneo en el vacío; aquí se muestran procesos simplificados.' },
  { slug: 'foton-campo', paso: 5, titulo: 'El fotón como perturbación de un campo', tema: 'Física cuántica', grupo: 'fisica', dibujo: 'onda',
    intro: 'Excita el campo electromagnético y mira cómo una onda extendida llega al detector a golpes de h·f.',
    rigor: 'Es una imagen simplificada de la teoría cuántica de campos: se dibuja el campo clásico y se cuantiza su energía a mano. Un fotón no es una bolita ni una onda clásica; la posición de cada clic es aleatoria y la onda solo fija su probabilidad.' },
  { slug: 'la-manta', paso: 6, titulo: 'La manta interactiva', tema: 'Cosmología · ancla', grupo: 'cosmo', dibujo: 'mantaEnergia', articulo: 'la-teoria-de-la-manta',
    intro: 'Inyecta energía en un punto del tejido. Al máximo, se rompe.',
    rigor: 'Es una analogía visual de la «teoría de la manta», no física establecida. En relatividad general la luz no curva el espacio-tiempo de forma apreciable, y un fotón por sí solo no forma un agujero negro.' },
  { slug: 'big-bang', paso: 7, titulo: 'El Big Bang como manta arrugada', tema: 'Cosmología', grupo: 'cosmo', dibujo: 'manta',
    intro: 'Libera una malla comprimida: se expande sin centro externo.',
    rigor: 'Es una analogía geométrica: la cosmología estándar no describe el Big Bang como una manta que se desenrolla dentro de un espacio exterior.' },
  { slug: 'estirador', paso: 8, titulo: 'El estirador de universo', tema: 'Cosmología', grupo: 'cosmo', dibujo: 'redshift',
    intro: 'Aumenta el factor de escala y estira una onda primordial.',
    rigor: 'El redshift cosmológico describe el estiramiento de la longitud de onda por la expansión del espacio.' },
  { slug: 'quien-acelera', paso: 9, titulo: '¿Quién acelera el universo?', tema: 'Cosmología', grupo: 'cosmo', dibujo: 'aceleracion', articulo: 'la-teoria-de-la-manta',
    intro: 'Mezcla luz, materia y tensión de la tela, y mira qué receta frena la expansión y cuál la acelera.',
    rigor: 'Son las ecuaciones de Friedmann de un universo plano: física establecida. Todas las recetas comparten el ritmo de expansión que medimos hoy; solo cambia de qué está hecho el universo. La «tensión de la tela» es la constante cosmológica: encaja con lo observado, pero nadie sabe de dónde sale. «Luz» es toda la radiación, fotones y neutrinos.' },
  { slug: 'multiverso', paso: 10, titulo: 'Multiverso de canicas', tema: 'Cosmología', grupo: 'cosmo', dibujo: 'burbujas',
    intro: 'Burbujas-universo que nacen de la presión del campo.',
    rigor: 'La inflación eterna y los universos burbuja son hipótesis teóricas, no observaciones confirmadas.' },
  { slug: 'caja-de-espejos', paso: 11, titulo: 'La caja de espejos', tema: 'Óptica', grupo: 'fisica', dibujo: 'espejos',
    intro: 'Ajusta la reflectividad: la cavidad retiene o absorbe la luz.',
    rigor: 'Los espejos reales siempre absorben una fracción de la energía; el 100 % es un límite ideal.' },
  { slug: 'linea-21-cm', paso: 12, titulo: 'La línea de 21 cm', tema: 'Radioastronomía', grupo: 'astro', dibujo: 'espectro',
    intro: 'Barre el cielo y encuentra el hidrógeno de la Vía Láctea.',
    rigor: 'La señal real requiere antena, receptor, calibración y muchas horas de integración.' },
  { slug: 'fin-del-universo', paso: 13, titulo: 'Cronología del fin del universo', tema: 'Cosmología', grupo: 'cosmo', dibujo: 'eras',
    intro: 'Las eras cósmicas en una escala de tiempo logarítmica.',
    rigor: 'Las fechas más lejanas son escenarios teóricos y dependen de física aún no resuelta.' },
];
