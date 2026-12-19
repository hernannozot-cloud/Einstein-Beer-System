// Modelo de datos de una receta. Todas las unidades son métricas:
// volúmenes en litros, maltas en kg, lúpulos en gramos, tiempos en minutos.
import type { RecipeCostInputs } from './cost';

/** grain = se macera (le afecta la eficiencia); extract/sugar = aportan el 100 %. */
export type FermentableType = 'grain' | 'extract' | 'sugar' | 'adjunct';

export interface Fermentable {
  id: string;
  name: string;
  type: FermentableType;
  /** Cantidad en kg. */
  amountKg: number;
  /** Rendimiento potencial en PPG (puntos por libra por galón). Ej.: malta Pilsner ≈ 37. */
  ppg: number;
  /** Color en grados Lovibond. */
  colorLovibond: number;
}

export type HopUse = 'boil' | 'whirlpool' | 'dryhop';
export type HopForm = 'pellet' | 'leaf';

export interface Hop {
  id: string;
  name: string;
  /** Cantidad en gramos. */
  amountG: number;
  /** Ácidos alfa en %. */
  alphaAcid: number;
  /** Minutos de hervor (o de whirlpool). Se ignora en dry hop. */
  timeMin: number;
  use: HopUse;
  form: HopForm;
}

export type YeastKind = 'ale' | 'lager';
export type YeastForm = 'liquid' | 'dry';

export interface Yeast {
  name: string;
  kind: YeastKind;
  form: YeastForm;
  /** Atenuación aparente esperada en %. */
  attenuation: number;
  /** Sobres/paquetes (líquida) o gramos (seca). */
  amount: number;
  /** Miles de millones de células por sobre (líquida) o por gramo (seca). */
  cellsPerUnitBillion: number;
  /** Viabilidad en % (líquida pierde ~0.7 %/día desde su fabricación). */
  viability: number;
  /** Tasa de inoculación objetivo en millones de células / mL / °Plato. Vacío = automático. */
  pitchRateOverride?: number;
}

export interface Recipe {
  id: string;
  name: string;
  /** Id de estilo BJCP 2021, ej. "21A". */
  styleId: string;
  /** Volumen que entra al fermentador, en litros. */
  batchSizeL: number;
  /** Volumen de mosto antes de hervir, en litros. */
  boilSizeL: number;
  /** Eficiencia de macerado en %. */
  efficiency: number;
  fermentables: Fermentable[];
  hops: Hop[];
  yeast: Yeast;
  /** Agua y sales. Opcional: las recetas guardadas antes de este módulo no lo tienen. */
  water?: WaterSettings;
  notes: string;
  updatedAt: string;
  /** Datos de costeo del lote (energía, envase, sales, otros). Opcional: recetas viejas no lo tienen. */
  cost?: RecipeCostInputs;
}

export type WaterSourceType = 'municipal' | 'rain' | 'spring' | 'well';

/** Iones en ppm (mg/L). */
export interface WaterProfile {
  /** Solo en los perfiles guardados por el usuario. */
  id?: string;
  name: string;
  /** Fuente del agua (solo informativo). */
  sourceType?: WaterSourceType;
  /** pH del agua según el análisis (solo informativo; el pH de macerado depende de la alcalinidad). */
  ph?: number;
  ca: number;
  mg: number;
  na: number;
  cl: number;
  so4: number;
  hco3: number;
}

export type Ion = 'ca' | 'mg' | 'na' | 'cl' | 'so4' | 'hco3';

/** Gramos de cada sal para TODA el agua del lote (macerado + lavado). */
export interface SaltAdditions {
  /** Yeso, CaSO4·2H2O. */
  gypsum: number;
  /** Cloruro de calcio dihidratado, CaCl2·2H2O. */
  cacl2: number;
  /** Sal de Epsom, MgSO4·7H2O. */
  epsom: number;
  /** Sal de mesa sin yodo, NaCl. */
  nacl: number;
  /** Bicarbonato de sodio, NaHCO3. */
  bakingSoda: number;
}

export interface WaterSettings {
  source: WaterProfile;
  target: WaterProfile;
  /** Litros de agua de macerado. 0 = automático según los kg de grano. */
  mashL: number;
  /** Litros de agua de lavado. 0 = automático según el volumen pre-hervor. */
  spargeL: number;
  salts: SaltAdditions;
  /** mL de ácido láctico, solo al macerado. */
  lacticMl: number;
  /** Concentración del ácido láctico en %, típicamente 80 u 88. */
  lacticPct: number;
  /** pH de macerado objetivo (para sugerir ácido). */
  targetMashPh: number;
}

export interface BjcpStyle {
  id: string;
  name: string;
  category: string;
  og: [number, number] | null;
  fg: [number, number] | null;
  ibu: [number, number] | null;
  srm: [number, number] | null;
  abv: [number, number] | null;
}
