// Catálogo de levaduras del usuario: etiquetas, copia a la receta y chequeos.
import type { Flocculation, Yeast, YeastForm, YeastKind, YeastStrain } from './types';
import { yeastPitch } from './calc';

export const YEAST_KIND_LABELS: Record<YeastKind, string> = {
  ale: 'Ale', lager: 'Lager', wheat: 'Trigo (weizen / wit)', belgian: 'Belga / saison', kveik: 'Kveik',
  wild: 'Salvaje / Brett', wine: 'Vino / sidra / hidromiel',
};

export const YEAST_FORM_LABELS: Record<YeastForm, string> = {
  dry: 'Seca', liquid: 'Líquida', slurry: 'Slurry (cosechada)',
};

export const FLOCCULATION_LABELS: Record<Flocculation, string> = {
  low: 'Baja', medium: 'Media', 'medium-high': 'Media-alta', high: 'Alta', 'very-high': 'Muy alta',
};

/** Unidad en que se mide la cantidad en la receta según el formato. */
export const YEAST_UNIT: Record<YeastForm, string> = { dry: 'g', liquid: 'sobres', slurry: 'mL' };
/** "Mil millones de células por …" según el formato. */
export const YEAST_CELLS_PER: Record<YeastForm, string> = { dry: 'gramo', liquid: 'sobre', slurry: 'mL' };

/** Supuestos por formato cuando no hay dato del laboratorio. */
export const FORM_DEFAULTS: Record<YeastForm, { cells: number; packSize: number }> = {
  dry: { cells: 15, packSize: 11.5 },
  liquid: { cells: 100, packSize: 1 },
  slurry: { cells: 1, packSize: 1000 },
};

/** Nombre que lleva la receta: "SafAle US-05", "White Labs WLP001 California Ale", "LalBrew Voss Kveik". */
export function yeastLabel(s: Pick<YeastStrain, 'lab' | 'code' | 'name'>): string {
  if (!s.code || s.name.includes(s.code)) return s.name;
  return `${s.lab} ${s.code} ${s.name}`.trim();
}

/** Atenuación que va a la receta: el promedio del rango. */
export function midAttenuation(s: YeastStrain): number {
  return Math.round((s.attenuationMin + s.attenuationMax) / 2);
}

/** Busca la cepa del catálogo: por id y, si no tiene, por nombre. */
export function findYeast(y: Yeast, catalog: YeastStrain[]): YeastStrain | undefined {
  return (y.yeastId && catalog.find((s) => s.id === y.yeastId))
    || catalog.find((s) => yeastLabel(s) === y.name || s.name === y.name);
}

/**
 * Copia la cepa a la receta. La cantidad se calcula para llegar a la tasa de inoculación del formato:
 * seca en sobres enteros (g), líquida en sobres enteros, slurry en mL redondeados a 10.
 */
export function yeastToRecipe(s: YeastStrain, prev: Yeast, og: number, batchSizeL: number): Yeast {
  const y: Yeast = {
    yeastId: s.id, name: yeastLabel(s), kind: s.kind, form: s.form, attenuation: midAttenuation(s),
    amount: 0, cellsPerUnitBillion: s.cellsPerUnitBillion || FORM_DEFAULTS[s.form].cells,
    viability: prev.viability || 100, pitchRateOverride: prev.pitchRateOverride,
    packSize: s.packSize || FORM_DEFAULTS[s.form].packSize,
    bulk: s.form === 'dry' && s.bulk ? true : undefined,
  };
  return { ...y, amount: suggestedAmount(y, og, batchSizeL) };
}

export function suggestedAmount(y: Yeast, og: number, batchSizeL: number): number {
  const need = yeastPitch(y, og, batchSizeL).unitsNeeded;
  if (!Number.isFinite(need) || need <= 0) return 0;
  if (y.form === 'dry' && y.bulk) return Math.ceil(need);
  if (y.form === 'dry') {
    const pack = y.packSize || FORM_DEFAULTS.dry.packSize;
    return Math.max(1, Math.ceil(need / pack - 0.05)) * pack;
  }
  if (y.form === 'liquid') return Math.max(1, Math.ceil(need - 0.05));
  return Math.ceil(need / 10) * 10;
}

/** Tamaño de ladrillo por defecto al elegir esa presentación, en g. */
export const DRY_BRICK_G = 500;

/** Cómo se describe el envase: "sobre de 11.5 g", "ladrillo de 500 g", "paquete", "1000 mL". */
export function packLabel(y: Pick<YeastStrain, 'form' | 'packSize' | 'bulk'>): string {
  const n = (v: number) => (Math.round(v * 10) / 10).toString();
  if (y.form === 'dry') return `${y.bulk ? 'ladrillo' : 'sobre'} de ${n(y.packSize)} g`;
  if (y.form === 'slurry') return `${Math.round(y.packSize)} mL`;
  return 'paquete';
}

/** Avisos de la cepa para la receta: alcohol por encima de su tolerancia. */
export function yeastWarnings(s: YeastStrain | undefined, abv: number): string[] {
  const out: string[] = [];
  if (s && s.alcoholTolerancePct > 0 && abv > s.alcoholTolerancePct) {
    out.push(`La receta da ${abv.toFixed(1)} % ABV y ${yeastLabel(s)} tolera ~${s.alcoholTolerancePct} %: puede quedarse corta.`);
  }
  return out;
}
