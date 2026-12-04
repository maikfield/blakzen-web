import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { articulos } from '../lib/contenido.ts';

export async function GET(context: APIContext) {
  return rss({
    title: 'Blakzen',
    description: 'Ciencia, código y una mente que piensa distinto.',
    site: context.site!,
    items: (await articulos()).map((a) => ({
      title: a.data.titulo,
      description: a.data.resumen,
      pubDate: a.data.fecha,
      link: `/blog/${a.id}/`,
    })),
    customData: '<language>es-es</language>',
  });
}
