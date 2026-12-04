import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    titulo: z.string(),
    resumen: z.string(),
    fecha: z.coerce.date(),
    tema: z.string(),
    lectura: z.number().int().positive(),
    etiquetas: z.array(z.string()).default([]),
    borrador: z.boolean().default(false),
    /** Experimento del Lab relacionado (su número de paso). */
    experimento: z.number().int().optional(),
  }),
});

const proyectos = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/proyectos' }),
  schema: z.object({
    titulo: z.string(),
    resumen: z.string(),
    dominio: z.string(),
    nota: z.string().optional(),
    estado: z.string(),
    licencia: z.string(),
    pila: z.string(),
    actualizado: z.coerce.date(),
    chips: z.array(z.string()),
    enlaces: z.object({ app: z.string().optional(), codigo: z.string().optional() }),
    aviso: z.string().optional(),
    orden: z.number().int(),
  }),
});

export const collections = { blog, proyectos };
