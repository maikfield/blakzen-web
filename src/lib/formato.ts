const corta = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const larga = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** «27 jul 2026» */
export const fechaCorta = (d: Date) => corta.format(d).replace('.', '');
/** «27 de julio de 2026» */
export const fechaLarga = (d: Date) => larga.format(d);
