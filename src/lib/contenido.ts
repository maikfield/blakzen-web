import { getCollection } from 'astro:content';

/** Artículos publicados (en desarrollo también los borradores), del más nuevo al más antiguo. */
export async function articulos() {
  const todos = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.borrador);
  return todos.sort((a, b) => b.data.fecha.getTime() - a.data.fecha.getTime());
}

export async function proyectos() {
  return (await getCollection('proyectos')).sort((a, b) => a.data.orden - b.data.orden);
}
