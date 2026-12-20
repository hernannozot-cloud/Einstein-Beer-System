// Motor de cálculos cerveceros. Funciones puras, sin dependencias de la interfaz,
// para que se puedan probar y reutilizar (por ejemplo en el módulo de costeo).
import type { Fermentable, Hop, HopForm, Recipe, WhirlpoolSettings, Yeast } from './types';

const LB_PER_KG = 2.20462;
const GAL_PER_L = 0.264172;
/** 1 PPG (punto/lb/gal) expresado en puntos por kg por litro. */
export const PPG_TO_PKL = LB_PER_KG / GAL_PER_L; // ≈ 8.3454

/** Puntos de densidad que aporta un fermentable al volumen dado. */
export function fermentablePoints(f: Fermentable, volumeL: number, efficiencyPct: number): number {
  if (volumeL <= 0) return 0;
  // Solo los granos macerados dependen de la eficiencia; extractos y azúcares aportan el 100 %.
  const eff = f.type === 'grain' || f.type === 'adjunct' ? efficiencyPct / 100 : 1;
  return (f.amountKg * f.ppg * PPG_TO_PKL * eff) / volumeL;
}

/** Densidad original (OG) en gravedad específica, ej. 1.052. */
export function originalGravity(fermentables: Fermentable[], batchSizeL: number, efficiencyPct: number): number {
  const points = fermentables.reduce((sum, f) => sum + fermentablePoints(f, batchSizeL, efficiencyPct), 0);
  return 1 + points / 1000;
}

/** Densidad final (FG) a partir de la atenuación aparente de la levadura. */
export function finalGravity(og: number, attenuationPct: number): number {
  return 1 + (og - 1) * (1 - attenuationPct / 100);
}

/** Alcohol por volumen (%), fórmula estándar (OG − FG) × 131.25. */
export function abv(og: number, fg: number): number {
  return (og - fg) * 131.25;
}

/** Gravedad específica → grados Plato (polinomio de ASBC). */
export function sgToPlato(sg: number): number {
  return -616.868 + 1111.14 * sg - 630.272 * sg ** 2 + 135.997 * sg ** 3;
}

/** Densidad aproximada durante el hervor: promedio entre la de pre-hervor y la OG. */
export function boilGravity(og: number, batchSizeL: number, boilSizeL: number): number {
  if (boilSizeL <= 0) return og;
  const preBoil = 1 + ((og - 1) * batchSizeL) / boilSizeL;
  return (preBoil + og) / 2;
}

/** Utilización de Tinseth (fracción 0–1) para una densidad de hervor y minutos de hervor. */
export function tinsethUtilization(boilSg: number, minutes: number): number {
  const bigness = 1.65 * Math.pow(0.000125, boilSg - 1);
  const timeFactor = (1 - Math.exp(-0.04 * minutes)) / 4.15;
  return bigness * timeFactor;
}

/**
 * Factor de utilización por presentación, relativo a la flor (Tinseth se midió con flor).
 * Pellets T90/T45 y Cryo: +10 % (el % de alfa del empaque ya refleja que Cryo está concentrado).
 * Extracto CO2: +10 %, supuesto (se disuelve bien en el hervor). Aceites/extractos de aroma: sin amargor.
 */
export const HOP_FORM_UTILIZATION: Record<HopForm, number> = {
  pellet: 1.1, pellet45: 1.1, cryo: 1.1, leaf: 1, co2extract: 1.1, oil: 0, other: 1,
};

export const DEFAULT_WHIRLPOOL: WhirlpoolSettings = { minutes: 0, tempC: 80 };

/**
 * Utilización relativa al hervor (100 °C = 1) para lúpulo en mosto por debajo del hervor.
 * Ajuste de J-P Hosom sobre la cinética de isomerización de Malowicki (2005, Oregon State):
 * U = 2.39e11 · e^(−9773 / T[K]). Da ≈ 0.49 a 90 °C, 0.23 a 80 °C y 0.10 a 70 °C.
 */
export function subBoilUtilization(tempC: number): number {
  if (!(tempC > 0)) return 0;
  return Math.min(1, 2.39e11 * Math.exp(-9773 / (tempC + 273.15)));
}

/**
 * Whirlpool efectivo de la receta. El reposo dura al menos lo que la adición de whirlpool más larga,
 * porque esos minutos de contacto también son minutos con el mosto caliente.
 */
export function resolveWhirlpool(r: Pick<Recipe, 'hops' | 'whirlpool'>): WhirlpoolSettings {
  const wp = { ...DEFAULT_WHIRLPOOL, ...r.whirlpool };
  const longest = Math.max(0, ...r.hops.filter((h) => h.use === 'whirlpool').map((h) => h.timeMin));
  return { minutes: Math.max(wp.minutes, longest), tempC: wp.tempC };
}

/**
 * Minutos equivalentes de hervor de una adición. Hervor: sus minutos + el reposo caliente (sigue amargando
 * después de apagar). Whirlpool: sus minutos de contacto, reducidos según la temperatura.
 */
export function effectiveHopMinutes(hop: Hop, wp: WhirlpoolSettings): number {
  const f = subBoilUtilization(wp.tempC);
  if (hop.use === 'boil') return hop.timeMin + wp.minutes * f;
  if (hop.use === 'whirlpool') return hop.timeMin * f;
  return 0;
}

/** IBU que aporta una adición de lúpulo (Tinseth), con el % de alfa del lote. Dry hop = 0. */
export function hopIbu(hop: Hop, boilSg: number, batchSizeL: number, wp: WhirlpoolSettings = DEFAULT_WHIRLPOOL): number {
  if (hop.use === 'dryhop' || batchSizeL <= 0) return 0;
  const mgPerL = ((hop.alphaAcid / 100) * hop.amountG * 1000) / batchSizeL;
  const formFactor = HOP_FORM_UTILIZATION[hop.form] ?? 1;
  return tinsethUtilization(boilSg, effectiveHopMinutes(hop, wp)) * mgPerL * formFactor;
}

export function totalIbu(hops: Hop[], boilSg: number, batchSizeL: number, wp: WhirlpoolSettings = DEFAULT_WHIRLPOOL): number {
  return hops.reduce((sum, h) => sum + hopIbu(h, boilSg, batchSizeL, wp), 0);
}

/** Color SRM por la ecuación de Morey. */
export function srmMorey(fermentables: Fermentable[], batchSizeL: number): number {
  if (batchSizeL <= 0) return 0;
  const mcu =
    fermentables.reduce((sum, f) => sum + f.amountKg * LB_PER_KG * f.colorLovibond, 0) / (batchSizeL * GAL_PER_L);
  return mcu <= 0 ? 0 : 1.4922 * Math.pow(mcu, 0.6859);
}

export function srmToEbc(srm: number): number {
  return srm * 1.97;
}

/** Tasa de inoculación por defecto (millones de células / mL / °P). */
export function defaultPitchRate(kind: Yeast['kind'], og: number): number {
  if (kind === 'lager') return og > 1.06 ? 2.0 : 1.5;
  return og > 1.06 ? 1.0 : 0.75;
}

export interface PitchResult {
  /** Tasa usada (M células / mL / °P). */
  rate: number;
  /** Células necesarias, en miles de millones. */
  cellsNeededB: number;
  /** Células que aporta la cantidad indicada, en miles de millones. */
  cellsPitchedB: number;
  /** Sobres o gramos necesarios para llegar a la tasa objetivo. */
  unitsNeeded: number;
}

export function yeastPitch(yeast: Yeast, og: number, batchSizeL: number): PitchResult {
  const rate = yeast.pitchRateOverride && yeast.pitchRateOverride > 0 ? yeast.pitchRateOverride : defaultPitchRate(yeast.kind, og);
  const plato = sgToPlato(og);
  // millones/mL/°P × mL × °P = millones → /1000 = miles de millones
  const cellsNeededB = (rate * batchSizeL * 1000 * plato) / 1000;
  const perUnit = yeast.cellsPerUnitBillion * (yeast.viability / 100);
  const cellsPitchedB = yeast.amount * perUnit;
  const unitsNeeded = perUnit > 0 ? cellsNeededB / perUnit : Infinity;
  return { rate, cellsNeededB, cellsPitchedB, unitsNeeded };
}

export interface RecipeStats {
  og: number;
  fg: number;
  abv: number;
  ibu: number;
  srm: number;
  ebc: number;
  boilSg: number;
  buGu: number;
  pitch: PitchResult;
  totalGrainKg: number;
}

export function computeRecipe(r: Recipe): RecipeStats {
  const og = originalGravity(r.fermentables, r.batchSizeL, r.efficiency);
  const fg = finalGravity(og, r.yeast.attenuation);
  const boilSg = boilGravity(og, r.batchSizeL, r.boilSizeL);
  const ibu = totalIbu(r.hops, boilSg, r.batchSizeL, resolveWhirlpool(r));
  const srm = srmMorey(r.fermentables, r.batchSizeL);
  const gu = (og - 1) * 1000;
  return {
    og,
    fg,
    abv: abv(og, fg),
    ibu,
    srm,
    ebc: srmToEbc(srm),
    boilSg,
    buGu: gu > 0 ? ibu / gu : 0,
    pitch: yeastPitch(r.yeast, og, r.batchSizeL),
    totalGrainKg: r.fermentables.reduce((s, f) => s + f.amountKg, 0),
  };
}

/** Color aproximado en pantalla para un valor SRM (tabla de referencia común). */
export function srmToHex(srm: number): string {
  const table = [
    '#FFE699', '#FFD878', '#FFCA5A', '#FFBF42', '#FBB123', '#F8A600', '#F39C00', '#EA8F00', '#E58500', '#DE7C00',
    '#D77200', '#CF6900', '#CB6200', '#C35900', '#BB5100', '#B54C00', '#B04500', '#A63E00', '#A13700', '#9B3200',
    '#952D00', '#8E2900', '#882300', '#821E00', '#7B1A00', '#771900', '#701400', '#6A0E00', '#660D00', '#5E0B00',
    '#5A0A02', '#600903', '#520907', '#4C0505', '#470606', '#440607', '#3F0708', '#3B0607', '#3A070B', '#36080A',
  ];
  const i = Math.min(table.length - 1, Math.max(0, Math.round(srm) - 1));
  return table[i];
}
