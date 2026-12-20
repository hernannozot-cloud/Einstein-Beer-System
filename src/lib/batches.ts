// Brewday: registro de cada lote producido (lo planeado según la receta frente a lo medido).
// Funciones puras, sin interfaz, para poder probarlas.
import type { Recipe } from './types';
import { abv, computeRecipe } from './calc';
import { computeVolumes, defaultVolumeSettings } from './volumes';
import { scaleRecipe } from './scale';
import { waterVolumes } from './water';
import { newId } from './id';

export type BatchStatus = 'planned' | 'brewing' | 'fermenting' | 'conditioning' | 'packaged' | 'done';

export const BATCH_STATUS_LABELS: Record<BatchStatus, string> = {
  planned: 'Planeado',
  brewing: 'Cocinando',
  fermenting: 'Fermentando',
  conditioning: 'Madurando',
  packaged: 'Envasado',
  done: 'Terminado',
};

export type ReadingStage =
  | 'mash' | 'sparge' | 'boil' | 'whirlpool' | 'cooling' | 'fermentation' | 'conditioning' | 'packaging' | 'other';

export const READING_STAGE_LABELS: Record<ReadingStage, string> = {
  mash: 'Macerado',
  sparge: 'Lavado',
  boil: 'Hervor',
  whirlpool: 'Whirlpool',
  cooling: 'Enfriado',
  fermentation: 'Fermentación',
  conditioning: 'Maduración',
  packaging: 'Envasado',
  other: 'Otro',
};

/** Lo que la receta dice que debería pasar, copiado al crear el lote (así no cambia si después se edita la receta). */
export interface BatchPlan {
  og: number;
  fg: number;
  abv: number;
  ibu: number;
  srm: number;
  /** Eficiencia de la receta, en %. */
  efficiency: number;
  /** Agua de macerado y de lavado, en L. */
  mashWaterL: number;
  spargeWaterL: number;
  /** pH de macerado objetivo. */
  mashPh: number;
  /** Volumen y densidad antes del hervor (caliente). */
  preBoilL: number;
  preBoilSg: number;
  boilMin: number;
  /** Volumen al final del hervor (caliente). 0 = la receta no calcula volúmenes. */
  postBoilL: number;
  /** Evaporación del brewhouse, L/h. 0 = la receta no calcula volúmenes. */
  evaporationLh: number;
  /** Litros al fermentador. */
  fermenterL: number;
}

/** Valores clave del día de cocción y del final. 0 = no medido. */
export interface BatchMeasured {
  mashWaterL: number;
  mashTempC: number;
  mashPh: number;
  mashMin: number;
  spargeWaterL: number;
  spargeTempC: number;
  preBoilL: number;
  preBoilSg: number;
  boilMin: number;
  postBoilL: number;
  og: number;
  fermenterL: number;
  pitchTempC: number;
  fg: number;
  finalPh: number;
  packagedL: number;
}

/** Una medición suelta: seguimiento de fermentación, temperaturas, pH, niveles, lo que sea. */
export interface BatchReading {
  id: string;
  /** Fecha y hora local, formato AAAA-MM-DDTHH:mm. */
  at: string;
  stage: ReadingStage;
  /** Densidad (SG, ej. 1.012). 0 = no medida. */
  sg: number;
  tempC: number;
  ph: number;
  /** Volumen o nivel, en L. */
  volumeL: number;
  note: string;
}

export interface Batch {
  id: string;
  /** Número de lote, ej. "2026-03". */
  code: string;
  /** Fecha de cocción, AAAA-MM-DD. */
  date: string;
  recipeId?: string;
  recipeName: string;
  /** Id de estilo BJCP 2021. */
  styleId: string;
  batchSizeL: number;
  status: BatchStatus;
  brewer: string;
  plan?: BatchPlan;
  measured: BatchMeasured;
  readings: BatchReading[];
  notes: string;
  updatedAt: string;
}

export function emptyMeasured(): BatchMeasured {
  return {
    mashWaterL: 0, mashTempC: 0, mashPh: 0, mashMin: 0, spargeWaterL: 0, spargeTempC: 0,
    preBoilL: 0, preBoilSg: 0, boilMin: 0, postBoilL: 0,
    og: 0, fermenterL: 0, pitchTempC: 0, fg: 0, finalPh: 0, packagedL: 0,
  };
}

const r = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** Lo planeado por la receta para un lote de `sizeL` litros (si es otro tamaño, se escala la receta). */
export function planFromRecipe(recipe: Recipe, sizeL = recipe.batchSizeL): BatchPlan {
  const rec = sizeL > 0 && recipe.batchSizeL > 0 && Math.abs(sizeL - recipe.batchSizeL) > 1e-6
    ? scaleRecipe(recipe, sizeL)
    : recipe;
  const stats = computeRecipe(rec);
  const calc = rec.volumes?.mode === 'calc';
  const vol = computeVolumes(rec, rec.volumes ?? defaultVolumeSettings(rec.batchSizeL));
  const water = rec.water ? waterVolumes(rec) : undefined;
  return {
    og: r(stats.og, 4),
    fg: r(stats.fg, 4),
    abv: r(stats.abv, 2),
    ibu: r(stats.ibu, 1),
    srm: r(stats.srm, 1),
    efficiency: rec.efficiency,
    mashWaterL: water ? r(water.mashL, 1) : 0,
    spargeWaterL: water ? r(water.spargeL, 1) : 0,
    mashPh: rec.water?.targetMashPh ?? 0,
    preBoilL: r(rec.boilSizeL, 1),
    preBoilSg: r(stats.boilSg, 4),
    boilMin: vol.boilMin,
    postBoilL: calc ? r(vol.postBoilHotL, 1) : 0,
    evaporationLh: calc ? rec.volumes!.equipment.evaporationLh : 0,
    fermenterL: rec.batchSizeL,
  };
}

/** Siguiente número de lote del año: "2026-01", "2026-02"… */
export function nextBatchCode(batches: Batch[], date: string): string {
  const year = date.slice(0, 4);
  let max = 0;
  for (const b of batches) {
    const m = new RegExp(`^${year}-(\\d+)$`).exec(b.code.trim());
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${year}-${String(max + 1).padStart(2, '0')}`;
}

/** Fecha local de hoy, AAAA-MM-DD. */
export function todayLocal(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Fecha y hora local, AAAA-MM-DDTHH:mm (formato de <input type="datetime-local">). */
export function nowLocal(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${todayLocal(now)}T${p(now.getHours())}:${p(now.getMinutes())}`;
}

export function newBatch(batches: Batch[], recipe?: Recipe, date = todayLocal()): Batch {
  return {
    id: newId(),
    code: nextBatchCode(batches, date),
    date,
    recipeId: recipe?.id,
    recipeName: recipe?.name ?? '',
    styleId: recipe?.styleId ?? '',
    batchSizeL: recipe?.batchSizeL ?? 20,
    status: 'planned',
    brewer: '',
    plan: recipe ? planFromRecipe(recipe) : undefined,
    measured: emptyMeasured(),
    readings: [],
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export function newReading(stage: ReadingStage = 'fermentation', at = nowLocal()): BatchReading {
  return { id: newId(), at, stage, sg: 0, tempC: 0, ph: 0, volumeL: 0, note: '' };
}

/** Mediciones ordenadas por fecha y hora. */
export function sortedReadings(b: Batch): BatchReading[] {
  return [...b.readings].sort((x, y) => x.at.localeCompare(y.at));
}

/** Última densidad medida después de la OG (seguimiento de fermentación). 0 = ninguna. */
export function currentGravity(b: Batch): number {
  if (b.measured.fg > 0) return b.measured.fg;
  const late: ReadingStage[] = ['fermentation', 'conditioning', 'packaging', 'other'];
  const list = sortedReadings(b).filter((x) => x.sg > 0 && late.includes(x.stage));
  return list.length ? list[list.length - 1].sg : 0;
}

export interface BatchResults {
  /** OG medida (0 = falta). */
  og: number;
  /** FG medida o, si no hay, la última densidad de fermentación. */
  gravity: number;
  /** true = `gravity` es la FG final. */
  final: boolean;
  /** ABV real (o al momento, si no hay FG). 0 = faltan datos. */
  abv: number;
  /** Atenuación aparente, %. */
  attenuation: number;
  /** Eficiencia real al fermentador, %: la de la receta corregida por los puntos de azúcar que realmente llegaron. */
  efficiency: number;
  /** Eficiencia real antes del hervor, %. */
  preBoilEfficiency: number;
  /** Evaporación real, L/h. */
  evaporationLh: number;
  /** Litros perdidos entre el fermentador y lo envasado. */
  packagingLossL: number;
}

const gu = (sg: number) => (sg > 1 ? (sg - 1) * 1000 : 0);

export function batchResults(b: Batch): BatchResults {
  const m = b.measured;
  const p = b.plan;
  const og = m.og > 1 ? m.og : 0;
  const gravity = currentGravity(b);
  const final = m.fg > 0;
  const hasAbv = og > 0 && gravity > 0 && gravity <= og;
  // Eficiencia: puntos medidos × litros contra puntos planeados × litros, escalado a la eficiencia de la receta.
  const effRatio = (sg: number, l: number, psg: number, pl: number) =>
    p && sg > 1 && l > 0 && psg > 1 && pl > 0 ? p.efficiency * (gu(sg) * l) / (gu(psg) * pl) : 0;
  const fermL = m.fermenterL > 0 ? m.fermenterL : 0;
  const boilH = (m.boilMin > 0 ? m.boilMin : p?.boilMin ?? 0) / 60;
  return {
    og,
    gravity,
    final,
    abv: hasAbv ? r(abv(og, gravity), 2) : 0,
    attenuation: hasAbv ? r(((og - gravity) / (og - 1)) * 100, 1) : 0,
    efficiency: p ? r(effRatio(og, fermL, p.og, p.fermenterL), 1) : 0,
    preBoilEfficiency: p ? r(effRatio(m.preBoilSg, m.preBoilL, p.preBoilSg, p.preBoilL), 1) : 0,
    evaporationLh: m.preBoilL > 0 && m.postBoilL > 0 && boilH > 0 ? r((m.preBoilL - m.postBoilL) / boilH, 1) : 0,
    packagingLossL: fermL > 0 && m.packagedL > 0 ? r(fermL - m.packagedL, 1) : 0,
  };
}
