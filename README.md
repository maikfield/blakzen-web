# Blakzen · web

Blog personal y laboratorio abierto: ciencia, código y una mente que piensa distinto. Es la web de [blakzen.com](https://blakzen.com).

## Arrancar

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/ y el índice del buscador (Pagefind)
npm run check    # tipos
```

Hace falta Node 22 o superior. La web es estática: no tiene servidor, base de datos ni secretos.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Artículos (MDX) | `src/content/blog/` |
| Fichas de proyecto | `src/content/proyectos/` |
| Experimentos del Lab (lista, hilo y notas de rigor) | `src/lab/experimentos.ts` |
| Dibujos de los experimentos (canvas, TypeScript puro) | `src/lab/dibujos.ts` |
| Componentes interactivos (Svelte) | `src/components/*.svelte` |
| Página «Ahora» | `src/lib/ahora.ts` |
| Estilos | `src/styles/cuaderno.css` |
| Mock de diseño (HTML estático) | `mock/` |

Para escribir un artículo, crea un `.mdx` en `src/content/blog/` con `titulo`, `resumen`, `fecha`, `tema` y `lectura` (minutos). Con `borrador: true` solo se ve en desarrollo. Dentro del texto se puede meter un experimento, por ejemplo `<FiguraFoton client:visible />`.

## Estética

«Cuaderno de laboratorio»: papel claro con cuadrícula, serif, tinta azul y anotaciones a mano en rojo.

| Token | Valor | Uso |
|---|---|---|
| `--fondo` | `#f5f1e8` | Papel |
| `--superficie` | `#fbf9f4` | Tarjetas |
| `--tinta` | `#1d1c1a` | Texto |
| `--acento` | `#2944c9` | Tinta azul: enlaces, botones, etiquetas |
| `--marca` | `#d64a2b` | Rotulador rojo: solo para anotar (subrayados, notas, categorías); nunca en botones |

Tipografías (incluidas en la web, sin peticiones externas): Newsreader, JetBrains Mono y Caveat.

## Principios

- Sin rastreo: ni cookies ni analíticas de terceros.
- Cada experimento lleva una **nota de rigor**: qué es analogía y qué es física establecida.
- Los controles miden al menos 44 px y los dibujos respetan «reducir movimiento».
