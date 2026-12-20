// Modelo de datos de una receta. Todas las unidades son métricas:
// volúmenes en litros, maltas en kg, lúpulos en gramos, tiempos en minutos.
import type { RecipeCostInputs } from './cost';
import type { GrainBillSettings } from './grainBill';
import type { VolumeSettings } from './volumes';

/** grain = se macera (le afecta la eficiencia); extract/sugar = aportan el 100 %. */
export type FermentableType = 'grain' | 'extract' | 'sugar' | 'adjunct';

export interface Fermentable {
  id: string;
  /** Malta del catálogo de la que se copió (opcional: las recetas viejas no lo tienen). */
  maltId?: string;
  name: string;
  type: FermentableType;
  /** Cantidad en kg. */
  amountKg: number;
  /** Rendimiento potencial en PPG (puntos por libra por galón). Ej.: malta Pilsner ≈ 37. */
  ppg: number;
  /** Color en grados Lovibond. */
  colorLovibond: number;
  /** % de la molienda (por peso). Solo se usa en el modo "por objetivo". */
  pct?: number;
}

export type MaltCategory =
  | 'base' | 'wheat' | 'kilned' | 'caramel' | 'roasted' | 'acid' | 'smoked' | 'adjunct' | 'extract' | 'sugar';

/** Malta (o fermentable) del catálogo del usuario, con los datos de la ficha técnica de la maltería. */
export interface Malt {
  id: string;
  name: string;
  /** Maltería o marca, ej. Weyermann, Castle, Briess. */
  maltster: string;
  /** País de origen. */
  origin: string;
  category: MaltCategory;
  /** Color en grados Lovibond (la app muestra también SRM y EBC). */
  colorLovibond: number;
  /** Extracto en base seca, molienda fina (FGDB), en %. */
  extractPct: number;
  /** Humedad en %. */
  moisturePct: number;
  /** Poder diastásico en °Lintner (0 en caramelo, tostadas, extractos y azúcares). */
  diastaticLintner: number;
  /** Uso máximo recomendado en % del total de fermentables. */
  maxUsePct: number;
  /** Precio por kg en tu moneda. 0 = sin precio. */
  pricePerKg: number;
  /** kg que tienes en bodega. 0 = no llevas inventario de esta malta. */
  stockKg: number;
  notes: string;
}

export type HopUse = 'boil' | 'whirlpool' | 'dryhop';
/**
 * Presentación del lúpulo. 'pellet' = pellet T90 (se conserva el nombre por las recetas ya guardadas).
 * Cryo = polvo de lupulina concentrado (Cryo Hops, LupuLN2, Lupomax).
 */
export type HopForm = 'pellet' | 'pellet45' | 'cryo' | 'leaf' | 'co2extract' | 'oil' | 'other';

export type HopPurpose = 'bittering' | 'aroma' | 'dual';

/** Variedad de lúpulo del catálogo del usuario. */
export interface HopVariety {
  id: string;
  name: string;
  /** País de origen. */
  origin: string;
  purpose: HopPurpose;
  /** Rango típico de alfa ácidos de la variedad, en %. */
  alphaMin: number;
  alphaMax: number;
  /** % de alfa ácidos del lote que tienes (viene en el empaque). 0 = usar el promedio del rango. */
  alphaLot: number;
  /** Presentación en que lo compras normalmente. */
  form: HopForm;
  /** Descriptores de aroma. */
  aroma: string;
  /** Precio por kg en tu moneda. 0 = sin precio. */
  pricePerKg: number;
  /** Gramos en bodega. 0 = no llevas inventario. */
  stockG: number;
  notes: string;
}

export interface Hop {
  id: string;
  /** Variedad del catálogo de la que se copió (opcional). */
  hopId?: string;
  name: string;
  /** Cantidad en gramos. */
  amountG: number;
  /** Ácidos alfa en %. */
  alphaAcid: number;
  /** Hervor: minutos antes del final del hervor. Whirlpool: minutos de contacto. Se ignora en dry hop. */
  timeMin: number;
  use: HopUse;
  form: HopForm;
}

/** Tipo de levadura. Solo 'lager' usa la tasa de inoculación de lager; el resto, la de ale. */
export type YeastKind = 'ale' | 'lager' | 'wheat' | 'belgian' | 'kveik' | 'wild' | 'wine';
/** Formato: seca (se mide en g), líquida (sobres o paquetes) o slurry cosechado (mL). */
export type YeastForm = 'liquid' | 'dry' | 'slurry';

export type Flocculation = 'low' | 'medium' | 'medium-high' | 'high' | 'very-high';

/** Cepa de levadura del catálogo del usuario, con los datos de la ficha técnica del laboratorio. */
export interface YeastStrain {
  id: string;
  /** Laboratorio o marca, ej. Fermentis, White Labs. */
  lab: string;
  /** Código del laboratorio, ej. US-05, WLP001, 1056. Vacío si la cepa solo tiene nombre. */
  code: string;
  name: string;
  kind: YeastKind;
  form: YeastForm;
  /** Atenuación aparente típica, en %. */
  attenuationMin: number;
  attenuationMax: number;
  /** Rango de temperatura de fermentación, en °C. */
  tempMinC: number;
  tempMaxC: number;
  flocculation: Flocculation;
  /** Tolerancia al alcohol en % ABV. */
  alcoholTolerancePct: number;
  /** Miles de millones de células por gramo (seca), por paquete (líquida) o por mL (slurry). */
  cellsPerUnitBillion: number;
  /** Tamaño del paquete: g por sobre (seca), 1 (líquida) o mL que cuenta como "paquete" (slurry). */
  packSize: number;
  /** Solo seca: true = ladrillo o granel (ej. 500 g); el costeo cobra solo los gramos usados. */
  bulk?: boolean;
  /** Precio por paquete en tu moneda (slurry: por los mL de packSize). 0 = sin precio. */
  pricePerPack: number;
  notes: string;
}

export interface Yeast {
  /** Cepa del catálogo de la que se copió (opcional: las recetas viejas no lo tienen). */
  yeastId?: string;
  name: string;
  kind: YeastKind;
  form: YeastForm;
  /** Atenuación aparente esperada en %. */
  attenuation: number;
  /** Gramos (seca), sobres (líquida) o mL (slurry). */
  amount: number;
  /** Miles de millones de células por gramo (seca), por sobre (líquida) o por mL (slurry). */
  cellsPerUnitBillion: number;
  /** Viabilidad en % (líquida pierde ~0.7 %/día desde su fabricación). */
  viability: number;
  /** Tasa de inoculación objetivo en millones de células / mL / °Plato. Vacío = automático. */
  pitchRateOverride?: number;
  /** g por sobre (seca) o mL por paquete (slurry), para el costeo. Vacío = 11.5 g / 1000 mL. */
  packSize?: number;
  /** Seca en ladrillo o granel: se cobran solo los gramos usados, no envases enteros. */
  bulk?: boolean;
}

/** Reposo caliente después de apagar el fuego (whirlpool / hop stand), antes de enfriar. */
export interface WhirlpoolSettings {
  /** Minutos que el mosto queda caliente antes de enfriar. 0 = se enfría al apagar. */
  minutes: number;
  /** Temperatura promedio del mosto durante ese reposo, en °C. */
  tempC: number;
}

export interface Recipe {
  id: string;
  name: string;
  /** Id de estilo BJCP 2021, ej. "21A". */
  styleId: string;
  /** Volumen que entra al fermentador, en litros. */
  batchSizeL: number;
  /** Volumen de mosto antes de hervir (caliente), en litros. Si `volumes.mode` es 'calc', lo calcula la app. */
  boilSizeL: number;
  /** Equipo y pérdidas para calcular el volumen pre-hervor desde el neto al fermentador. Opcional (recetas viejas = manual). */
  volumes?: VolumeSettings;
  /** Eficiencia de macerado en %. */
  efficiency: number;
  fermentables: Fermentable[];
  /** Cómo se definen los kg de malta: a mano o calculados desde una OG/ABV objetivo. Opcional (recetas viejas = manual). */
  grainBill?: GrainBillSettings;
  hops: Hop[];
  /** Whirlpool. Opcional: recetas viejas = sin reposo y 80 °C para las adiciones de whirlpool. */
  whirlpool?: WhirlpoolSettings;
  yeast: Yeast;
  /** Agua y sales. Opcional: las recetas guardadas antes de este módulo no lo tienen. */
  water?: WaterSettings;
  notes: string;
  updatedAt: string;
  /** Datos de costeo del lote (energía, envase, sales, otros). Opcional: recetas viejas no lo tienen. */
  cost?: RecipeCostInputs;
  /** Receta de ejemplo sin tocar: no se sube a la nube si la cuenta ya tiene recetas. */
  sample?: boolean;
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
