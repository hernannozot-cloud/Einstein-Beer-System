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
  notes: string;
  updatedAt: string;
  /** Datos de costeo del lote (energía, envase, sales, otros). Opcional: recetas viejas no lo tienen. */
  cost?: RecipeCostInputs;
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
