/** Constantes y conversiones reales del espectro electromagnético (compartidas por los experimentos). */

/** h·c expresado en eV·nm: E(eV) = HC_EV_NM / λ(nm). */
export const HC_EV_NM = 1239.84193;

/** Velocidad de la luz en km/s. */
export const C_KM_S = 299_792.458;

/** Frecuencia en reposo de la línea del hidrógeno neutro, en MHz. */
export const HYDROGEN_LINE_MHZ = 1420.405751;

/** Longitud de onda en reposo de Hα, en nm. */
export const H_ALPHA_NM = 656.281;

export function photonEnergyEv(wavelengthNm: number): number {
  return HC_EV_NM / wavelengthNm;
}

export function wavelengthFromEnergyNm(energyEv: number): number {
  return HC_EV_NM / energyEv;
}

export function formatWavelength(nm: number): string {
  if (nm >= 1e9) return `${(nm / 1e9).toPrecision(3)} m`;
  if (nm >= 1e6) return `${(nm / 1e6).toPrecision(3)} mm`;
  if (nm >= 1e3) return `${(nm / 1e3).toPrecision(3)} µm`;
  if (nm >= 1) return `${nm.toPrecision(4)} nm`;
  return `${(nm * 1000).toPrecision(3)} pm`;
}

export function formatEnergy(ev: number): string {
  if (ev >= 1e6) return `${(ev / 1e6).toPrecision(3)} MeV`;
  if (ev >= 1e3) return `${(ev / 1e3).toPrecision(3)} keV`;
  if (ev >= 1) return `${ev.toPrecision(3)} eV`;
  if (ev >= 1e-3) return `${(ev * 1e3).toPrecision(3)} meV`;
  return `${ev.toExponential(2)} eV`;
}

export function bandForWavelength(nm: number): string {
  if (nm < 0.01) return "Rayos gamma";
  if (nm < 10) return "Rayos X";
  if (nm < 380) return "Ultravioleta";
  if (nm <= 780) return "Luz visible";
  if (nm < 1e6) return "Infrarrojo";
  if (nm < 1e9) return "Microondas";
  return "Ondas de radio";
}

/**
 * Aproximación de longitud de onda visible a RGB. Fuera de 380–780 nm
 * devuelve un gris neutro, porque esa radiación no tiene color perceptible.
 */
export function wavelengthToRgb(nm: number): [number, number, number] {
  if (nm < 380 || nm > 780) {
    const shade = nm < 380 ? 96 : 88;
    return [shade, shade, shade + (nm < 380 ? 18 : -14)];
  }

  let r = 0;
  let g = 0;
  let b = 0;

  if (nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
  } else {
    r = 1;
  }

  // Atenuación en los extremos, donde la sensibilidad del ojo cae.
  let factor = 1;
  if (nm < 420) factor = 0.3 + (0.7 * (nm - 380)) / (420 - 380);
  else if (nm > 700) factor = 0.3 + (0.7 * (780 - nm)) / (780 - 700);

  const gamma = 0.8;
  const channel = (value: number) => Math.round(255 * Math.pow(Math.max(value, 0) * factor, gamma));

  return [channel(r), channel(g), channel(b)];
}

export function rgbCss([r, g, b]: [number, number, number], alpha = 1): string {
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function colorForWavelength(nm: number, alpha = 1): string {
  return rgbCss(wavelengthToRgb(nm), alpha);
}

/** Velocidad de recesión relativista a partir del redshift, en km/s. */
export function velocityFromRedshift(z: number): number {
  const factor = (1 + z) ** 2;
  return C_KM_S * ((factor - 1) / (factor + 1));
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString("es-ES", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
