// Química del agua: aporte de sales, sales sugeridas para un perfil objetivo,
// ratio sulfato/cloruro y estimación del pH de macerado. Funciones puras.
import type { Fermentable, Ion, Recipe, SaltAdditions, WaterProfile, WaterSettings, WaterSourceType } from './types';
import { computeVolumes } from './volumes';

export type Salt = keyof SaltAdditions;

/**
 * ppm que aporta 1 g de cada sal disuelta en 1 L (= mg de ion por g de sal).
 * Calculado con las masas molares de las formas hidratadas que se venden para cerveza.
 */
export const SALT_PPM_PER_G_L: Record<Salt, Partial<Record<Ion, number>>> = {
  gypsum: { ca: 232.8, so4: 557.9 }, // CaSO4·2H2O, 172.17 g/mol
  cacl2: { ca: 272.6, cl: 482.3 }, // CaCl2·2H2O, 147.01 g/mol
  epsom: { mg: 98.6, so4: 389.6 }, // MgSO4·7H2O, 246.47 g/mol
  nacl: { na: 393.4, cl: 606.6 }, // NaCl, 58.44 g/mol
  bakingSoda: { na: 273.7, hco3: 726.4 }, // NaHCO3, 84.01 g/mol
};

export const SALT_NAMES: Record<Salt, string> = {
  gypsum: 'Yeso (CaSO₄·2H₂O)',
  cacl2: 'Cloruro de calcio (CaCl₂·2H₂O)',
  epsom: 'Sal de Epsom (MgSO₄·7H₂O)',
  nacl: 'Sal de mesa sin yodo (NaCl)',
  bakingSoda: 'Bicarbonato de sodio (NaHCO₃)',
};

export const IONS: Ion[] = ['ca', 'mg', 'na', 'cl', 'so4', 'hco3'];
export const ION_LABELS: Record<Ion, string> = {
  ca: 'Ca', mg: 'Mg', na: 'Na', cl: 'Cl', so4: 'SO₄', hco3: 'HCO₃',
};

export const SOURCE_TYPE_LABELS: Record<WaterSourceType, string> = {
  municipal: 'Red municipal', rain: 'Agua de lluvia', spring: 'Manantial', well: 'Pozo',
};

/** Peso equivalente (mg por mEq) de cada ion. */
const EQ_WEIGHT: Record<Ion, number> = { ca: 20.04, mg: 12.15, na: 22.99, cl: 35.45, so4: 48.03, hco3: 61.02 };

/**
 * Balance iónico: cationes y aniones en mEq/L. Un análisis completo y correcto
 * suele tener menos de ~10 % de diferencia; mucho más indica un dato mal cargado o faltante.
 */
export function ionBalance(w: WaterProfile) {
  const meq = (ion: Ion) => (w[ion] || 0) / EQ_WEIGHT[ion];
  const cations = meq('ca') + meq('mg') + meq('na');
  const anions = meq('cl') + meq('so4') + meq('hco3');
  const total = cations + anions;
  return { cations, anions, errorPct: total > 0 ? (Math.abs(cations - anions) / total) * 100 : 0 };
}

export const NO_SALTS: SaltAdditions = { gypsum: 0, cacl2: 0, epsom: 0, nacl: 0, bakingSoda: 0 };

/** Supuesto: macerado de 3 L por kg de grano. */
export const DEFAULT_MASH_THICKNESS_L_KG = 3;
/** Supuesto: el grano retiene 1 L de agua por kg. */
export const GRAIN_ABSORPTION_L_KG = 1;

export function defaultWater(): WaterSettings {
  return {
    source: { name: 'Destilada / ósmosis inversa', ca: 0, mg: 0, na: 0, cl: 0, so4: 0, hco3: 0 },
    target: { name: 'Balanceada', ca: 60, mg: 10, na: 15, cl: 75, so4: 80, hco3: 0 },
    mashL: 0,
    spargeL: 0,
    salts: { ...NO_SALTS },
    lacticMl: 0,
    lacticPct: 88,
    targetMashPh: 5.4,
  };
}

/** kg que se maceran (granos y adjuntos; extractos y azúcares no). */
export function mashedGrainKg(fermentables: Fermentable[]): number {
  return fermentables.filter((f) => f.type === 'grain' || f.type === 'adjunct').reduce((s, f) => s + f.amountKg, 0);
}

/** Volúmenes efectivos: si vienen en 0 se estiman a partir del grano y el volumen pre-hervor. */
export function waterVolumes(r: Recipe, w: WaterSettings = r.water ?? defaultWater()) {
  const grainKg = mashedGrainKg(r.fermentables);
  const mashL = w.mashL > 0 ? w.mashL : grainKg * DEFAULT_MASH_THICKNESS_L_KG;
  // Lo que falta para llegar al pre-hervor, sumando lo que el grano se queda.
  // Con el cálculo de volúmenes activo se usan los datos del equipo (absorción del grano, fondo muerto de la tina).
  const totalNeeded = r.volumes?.mode === 'calc'
    ? computeVolumes(r, r.volumes).totalWaterL
    : r.boilSizeL + grainKg * GRAIN_ABSORPTION_L_KG;
  const autoSparge = Math.max(0, totalNeeded - mashL);
  const spargeL = w.spargeL > 0 ? w.spargeL : autoSparge;
  return { mashL, spargeL, totalL: mashL + spargeL, mashAuto: !(w.mashL > 0), spargeAuto: !(w.spargeL > 0) };
}

/** Perfil resultante de agregar las sales (gramos) a un volumen de agua de partida. */
export function applySalts(source: WaterProfile, salts: SaltAdditions, volumeL: number): WaterProfile {
  const out: WaterProfile = { ...source, name: 'Resultante' };
  if (volumeL <= 0) return out;
  for (const salt of Object.keys(SALT_PPM_PER_G_L) as Salt[]) {
    const gPerL = (salts[salt] || 0) / volumeL;
    for (const [ion, ppm] of Object.entries(SALT_PPM_PER_G_L[salt]) as [Ion, number][]) {
      out[ion] += gPerL * ppm;
    }
  }
  return out;
}

/**
 * Sales sugeridas (g para el volumen dado) para acercarse al perfil objetivo.
 * Método secuencial, sin sobrepasar ningún ion si se puede evitar:
 *  1. Epsom cubre el Mg que falta.
 *  2. Bicarbonato cubre el HCO3 que falta (solo sube, nunca baja).
 *  3. NaCl cubre el Na que falta tras el bicarbonato.
 *  4. Yeso cubre el SO4 que falta tras el Epsom.
 *  5. CaCl2 cubre el Cl que falta tras el NaCl.
 * El Ca queda como resultado: puede quedar arriba o abajo del objetivo; se informa la diferencia.
 * Las sales no pueden BAJAR un ion: para eso hay que diluir con agua destilada.
 */
export function suggestSalts(source: WaterProfile, target: WaterProfile, volumeL: number): SaltAdditions {
  if (volumeL <= 0) return { ...NO_SALTS };
  const p = SALT_PPM_PER_G_L;
  const pos = (n: number) => Math.max(0, n);
  const epsomGL = pos(target.mg - source.mg) / p.epsom.mg!;
  const sodaGL = pos(target.hco3 - source.hco3) / p.bakingSoda.hco3!;
  const naclGL = pos(target.na - source.na - sodaGL * p.bakingSoda.na!) / p.nacl.na!;
  const gypsumGL = pos(target.so4 - source.so4 - epsomGL * p.epsom.so4!) / p.gypsum.so4!;
  const cacl2GL = pos(target.cl - source.cl - naclGL * p.nacl.cl!) / p.cacl2.cl!;
  const g = (gl: number) => Math.round(gl * volumeL * 100) / 100;
  return { gypsum: g(gypsumGL), cacl2: g(cacl2GL), epsom: g(epsomGL), nacl: g(naclGL), bakingSoda: g(sodaGL) };
}

/** Reparte las sales entre macerado y lavado en proporción a los volúmenes. */
export function splitSalts(salts: SaltAdditions, mashL: number, spargeL: number) {
  const total = mashL + spargeL;
  const f = total > 0 ? mashL / total : 1;
  const part = (k: number) => {
    const o = {} as SaltAdditions;
    for (const s of Object.keys(salts) as Salt[]) o[s] = salts[s] * k;
    return o;
  };
  return { mash: part(f), sparge: part(1 - f) };
}

/** Ratio sulfato/cloruro. Infinity si no hay cloruro. */
export function sulfateChlorideRatio(w: WaterProfile): number {
  if (w.cl <= 0) return w.so4 > 0 ? Infinity : 0;
  return w.so4 / w.cl;
}

export function ratioDescription(ratio: number): string {
  if (ratio === 0) return 'Sin sulfato ni cloruro';
  if (ratio < 0.4) return 'Muy maltosa';
  if (ratio < 0.8) return 'Maltosa';
  if (ratio <= 1.5) return 'Balanceada';
  if (ratio <= 3) return 'Amarga / seca';
  return 'Muy amarga / seca';
}

/** Alcalinidad total como CaCO3 (ppm) a partir del bicarbonato. */
export function alkalinityAsCaCO3(w: WaterProfile): number {
  return w.hco3 * (50 / 61);
}

/** Alcalinidad residual de Kolbach, como CaCO3 (ppm). */
export function residualAlkalinity(w: WaterProfile): number {
  return alkalinityAsCaCO3(w) - w.ca / 1.4 - w.mg / 1.7;
}

export type MaltClass = 'base' | 'crystal' | 'roast' | 'adjunct';

/**
 * Clasifica un fermentable para el modelo de pH. Por nombre y color (no hay un campo explícito).
 * Supuesto: "Cara…/Caramelo/Crystal" = caramelo; chocolate/tostada/black/roast o > 200 °L = tostada.
 */
export function maltClass(f: Fermentable): MaltClass {
  const n = f.name.toLowerCase();
  if (f.type === 'adjunct') return 'adjunct';
  if (/chocolate|tostad|black|roast|negra|carafa/.test(n) || f.colorLovibond > 200) return 'roast';
  if (/carapils|dextrin/.test(n)) return 'base';
  if (/caramel|crystal|cara/.test(n)) return 'crystal';
  return 'base';
}

/**
 * pH en agua destilada y capacidad buffer (mEq / kg / unidad de pH) de cada malta.
 * Valores aproximados basados en las mediciones publicadas por Kai Troester:
 *  - base: pH ≈ 5.72 − 0.023 × °L (Pilsner ≈ 5.68, Munich 9 °L ≈ 5.51)
 *  - caramelo: pH ≈ 5.22 − 0.00504 × °L
 *  - tostadas: pH ≈ 4.71
 */
export function maltPhData(f: Fermentable): { diPh: number; buffer: number } {
  switch (maltClass(f)) {
    case 'roast':
      return { diPh: 4.71, buffer: 40 };
    case 'crystal':
      return { diPh: 5.22 - 0.00504 * f.colorLovibond, buffer: 45 };
    case 'adjunct':
      return { diPh: 6.0, buffer: 25 };
    default:
      return { diPh: Math.max(5.3, 5.72 - 0.023 * f.colorLovibond), buffer: 40 };
  }
}

/** mEq de acidez por mL de ácido láctico, considerando su disociación al pH de macerado. */
export function lacticMeqPerMl(pct: number, mashPh = 5.4): number {
  if (pct <= 0) return 0;
  const density = 1 + 0.00237 * pct; // 88 % ≈ 1.209 g/mL
  const mmolPerMl = (density * (pct / 100) * 1000) / 90.08;
  const dissociated = 1 / (1 + 10 ** (3.86 - mashPh)); // pKa 3.86
  return mmolPerMl * dissociated;
}

export interface MashPhResult {
  /** pH del grano en agua destilada (promedio ponderado por buffer). */
  diPh: number;
  /** Capacidad buffer total del macerado (mEq / pH). */
  bufferMeqPerPh: number;
  /** Alcalinidad residual del agua de macerado (ppm como CaCO3). */
  residualAlkalinity: number;
  /** pH estimado con el agua, las sales y el ácido. */
  ph: number;
  /** pH estimado sin contar el ácido láctico. */
  phWithoutAcid: number;
}

/**
 * Estimación del pH de macerado (modelo lineal simplificado, tipo Troester):
 *   pH = pH_DI + (alcalinidad residual en mEq − ácido en mEq) / buffer total
 * Se espera un error de ±0.1–0.2. Medir con pHmetro sigue siendo lo correcto.
 */
export function estimateMashPh(
  fermentables: Fermentable[], mashWater: WaterProfile, mashL: number, lacticMl = 0, lacticPct = 88,
): MashPhResult | null {
  const malts = fermentables.filter((f) => (f.type === 'grain' || f.type === 'adjunct') && f.amountKg > 0);
  if (!malts.length || mashL <= 0) return null;
  let buffer = 0;
  let weighted = 0;
  for (const f of malts) {
    const d = maltPhData(f);
    const b = f.amountKg * d.buffer;
    buffer += b;
    weighted += b * d.diPh;
  }
  const diPh = weighted / buffer;
  const ra = residualAlkalinity(mashWater);
  const raMeq = (ra / 50) * mashL; // ppm CaCO3 → mEq/L × L
  const phWithoutAcid = diPh + raMeq / buffer;
  const acidMeq = lacticMl * lacticMeqPerMl(lacticPct, phWithoutAcid);
  return { diPh, bufferMeqPerPh: buffer, residualAlkalinity: ra, phWithoutAcid, ph: phWithoutAcid - acidMeq / buffer };
}

/** mL de ácido láctico para bajar del pH sin ácido al objetivo (0 si ya está por debajo). */
export function lacticNeeded(result: MashPhResult, targetPh: number, lacticPct: number): number {
  const deltaMeq = (result.phWithoutAcid - targetPh) * result.bufferMeqPerPh;
  const perMl = lacticMeqPerMl(lacticPct, targetPh);
  if (deltaMeq <= 0 || perMl <= 0) return 0;
  return Math.round((deltaMeq / perMl) * 10) / 10;
}

export interface WaterReport {
  settings: WaterSettings;
  mashL: number;
  spargeL: number;
  totalL: number;
  mashAuto: boolean;
  spargeAuto: boolean;
  /** Perfil del agua con las sales (igual en macerado y lavado, porque se reparten por volumen). */
  result: WaterProfile;
  saltsMash: SaltAdditions;
  saltsSparge: SaltAdditions;
  ratio: number;
  mashPh: MashPhResult | null;
  /** mL de ácido láctico sugeridos para el pH objetivo. */
  lacticSuggestedMl: number;
}

export function computeWater(r: Recipe): WaterReport {
  const w = r.water ?? defaultWater();
  const vol = waterVolumes(r, w);
  const result = applySalts(w.source, w.salts, vol.totalL);
  const split = splitSalts(w.salts, vol.mashL, vol.spargeL);
  const mashPh = estimateMashPh(r.fermentables, result, vol.mashL, w.lacticMl, w.lacticPct);
  return {
    settings: w,
    ...vol,
    result,
    saltsMash: split.mash,
    saltsSparge: split.sparge,
    ratio: sulfateChlorideRatio(result),
    mashPh,
    lacticSuggestedMl: mashPh ? lacticNeeded(mashPh, w.targetMashPh, w.lacticPct) : 0,
  };
}
