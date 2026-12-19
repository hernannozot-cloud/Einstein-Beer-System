// Catálogo de lúpulos del usuario: etiquetas, copia a la receta y chequeos.
import type { Hop, HopForm, HopPurpose, HopVariety } from './types';
import { newId } from './id';

export const HOP_FORM_LABELS: Record<HopForm, string> = {
  pellet: 'Pellet T90',
  pellet45: 'Pellet T45 (enriquecido)',
  cryo: 'Cryo / LupuLN2 / Lupomax',
  leaf: 'Flor / cono entero',
  co2extract: 'Extracto CO2 (HopShot)',
  oil: 'Aceite / extracto de aroma',
  other: 'Otra presentación',
};

export const HOP_PURPOSE_LABELS: Record<HopPurpose, string> = {
  bittering: 'Amargor', aroma: 'Aroma', dual: 'Doble propósito',
};

/** % de alfa que se usa en la receta: el del lote si lo cargaste, si no el promedio del rango. */
export function lotAlpha(v: HopVariety): number {
  if (v.alphaLot > 0) return v.alphaLot;
  return Math.round(((v.alphaMin + v.alphaMax) / 2) * 10) / 10;
}

export function hopToRecipe(v: HopVariety): Hop {
  return {
    id: newId(), hopId: v.id, name: v.name, amountG: 20, alphaAcid: lotAlpha(v),
    timeMin: 60, use: 'boil', form: v.form,
  };
}

/** Busca la variedad del catálogo: por id y, si no tiene, por nombre exacto. */
export function findHop(h: Hop, catalog: HopVariety[]): HopVariety | undefined {
  return (h.hopId && catalog.find((v) => v.id === h.hopId)) || catalog.find((v) => v.name === h.name);
}

/** true si el % de alfa está fuera del rango típico de la variedad (con 1 punto de tolerancia). */
export function alphaOutOfRange(h: Hop, v: HopVariety | undefined): boolean {
  if (!v || v.alphaMax <= 0 || h.alphaAcid <= 0) return false;
  return h.alphaAcid < v.alphaMin - 1 || h.alphaAcid > v.alphaMax + 1;
}

export interface HopCheck {
  outOfRange: { name: string; alpha: number; min: number; max: number }[];
  shortStock: { name: string; needG: number; haveG: number }[];
  cost: number;
  unpriced: string[];
}

export function checkHops(hops: Hop[], catalog: HopVariety[]): HopCheck {
  const res: HopCheck = { outOfRange: [], shortStock: [], cost: 0, unpriced: [] };
  const byVariety = new Map<string, { v: HopVariety; g: number }>();
  for (const h of hops) {
    if (h.amountG <= 0) continue;
    const v = findHop(h, catalog);
    if (!v) { res.unpriced.push(h.name); continue; }
    if (alphaOutOfRange(h, v) && !res.outOfRange.some((o) => o.name === h.name && o.alpha === h.alphaAcid)) {
      res.outOfRange.push({ name: h.name, alpha: h.alphaAcid, min: v.alphaMin, max: v.alphaMax });
    }
    const e = byVariety.get(v.id) ?? { v, g: 0 };
    e.g += h.amountG;
    byVariety.set(v.id, e);
    if (v.pricePerKg > 0) res.cost += (h.amountG / 1000) * v.pricePerKg;
    else res.unpriced.push(h.name);
  }
  for (const { v, g } of byVariety.values()) {
    if (v.stockG > 0 && g > v.stockG) res.shortStock.push({ name: v.name, needG: g, haveG: v.stockG });
  }
  res.unpriced = [...new Set(res.unpriced)];
  return res;
}
