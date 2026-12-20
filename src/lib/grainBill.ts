// Cálculo de la molienda "por objetivo": el usuario elige las maltas y el % de cada una,
// fija una OG o un % de alcohol, y la app calcula los kg con el lote, la eficiencia y el PPG.
import { PPG_TO_PKL } from './calc';
import { findStyle } from './styles';
import type { Fermentable, Recipe } from './types';

export type GrainBillMode = 'manual' | 'target';
export type GrainTargetType = 'og' | 'abv';

export interface GrainBillSettings {
  mode: GrainBillMode;
  /** Qué se fija como objetivo: densidad original o % de alcohol. */
  targetType: GrainTargetType;
  /** OG (ej. 1.050) o ABV en % (ej. 5.2). 0 = punto medio del rango BJCP del estilo. */
  targetValue: number;
}

export const DEFAULT_GRAIN_BILL: GrainBillSettings = { mode: 'manual', targetType: 'abv', targetValue: 0 };

/** OG necesaria para llegar a un ABV con la atenuación aparente de la levadura (inversa de abv/finalGravity). */
export function ogForAbv(abvPct: number, attenuationPct: number): number {
  if (abvPct <= 0 || attenuationPct <= 0) return 1;
  return 1 + abvPct / (131.25 * (attenuationPct / 100));
}

const mid = (r: [number, number] | null) => (r ? (r[0] + r[1]) / 2 : null);

/** Valor objetivo efectivo: el que puso el usuario o, si es 0, el punto medio del estilo. null = no hay con qué calcular. */
export function effectiveTarget(r: Recipe, g: GrainBillSettings): { value: number; fromStyle: boolean } | null {
  if (g.targetValue > 0) return { value: g.targetValue, fromStyle: false };
  const style = findStyle(r.styleId);
  const m = g.targetType === 'og' ? mid(style?.og ?? null) : mid(style?.abv ?? null);
  return m ? { value: m, fromStyle: true } : null;
}

/** OG objetivo de la receta, o null si no se puede determinar. */
export function targetOg(r: Recipe, g: GrainBillSettings): number | null {
  const t = effectiveTarget(r, g);
  if (!t) return null;
  if (g.targetType === 'og') return t.value > 1 ? t.value : null;
  const og = ogForAbv(t.value, r.yeast.attenuation);
  return og > 1 ? og : null;
}

export const pctSum = (fs: Fermentable[]) => fs.reduce((s, f) => s + (f.pct ?? 0), 0);

/**
 * kg de cada fermentable para llegar a la OG objetivo.
 * Total de kg T tal que Σ(T·pᵢ·PPGᵢ·k·efᵢ)/V = puntos objetivo, con pᵢ = %ᵢ / Σ% (si los % no
 * suman 100 se reparten en proporción). Granos y adjuntos usan la eficiencia; extractos y azúcares el 100 %.
 */
export function kgForTarget(fs: Fermentable[], og: number, batchSizeL: number, efficiencyPct: number): number[] | null {
  const sum = pctSum(fs);
  const points = (og - 1) * 1000;
  if (sum <= 0 || points <= 0 || batchSizeL <= 0) return null;
  const perKg = fs.reduce((s, f) => {
    const eff = f.type === 'grain' || f.type === 'adjunct' ? efficiencyPct / 100 : 1;
    return s + ((f.pct ?? 0) / sum) * f.ppg * PPG_TO_PKL * eff;
  }, 0);
  if (perKg <= 0) return null;
  const totalKg = (points * batchSizeL) / perKg;
  return fs.map((f) => Math.round(totalKg * ((f.pct ?? 0) / sum) * 1000) / 1000);
}

/**
 * Si la receta está en modo "por objetivo", reescribe los kg de cada malta.
 * Se guarda el resultado en amountKg para que costeo, agua, color e IBU sigan funcionando igual.
 */
export function applyGrainTarget(r: Recipe): Recipe {
  const g = r.grainBill;
  if (!g || g.mode !== 'target') return r;
  const og = targetOg(r, g);
  if (!og) return r;
  const kg = kgForTarget(r.fermentables, og, r.batchSizeL, r.efficiency);
  if (!kg) return r;
  if (kg.every((k, i) => k === r.fermentables[i].amountKg)) return r;
  return { ...r, fermentables: r.fermentables.map((f, i) => ({ ...f, amountKg: kg[i] })) };
}

/** % de cada malta según sus kg actuales (para pasar de manual a objetivo sin perder la receta). */
export function pctFromKg(fs: Fermentable[]): Fermentable[] {
  const total = fs.reduce((s, f) => s + f.amountKg, 0);
  if (total <= 0) return fs.map((f) => ({ ...f, pct: fs.length ? Math.round((100 / fs.length) * 10) / 10 : 0 }));
  const pcts = fs.map((f) => Math.round((f.amountKg / total) * 1000) / 10);
  // El redondeo puede dejar 99.9 o 100.1: la diferencia se la lleva la malta con más %.
  const big = pcts.indexOf(Math.max(...pcts));
  pcts[big] = Math.round((pcts[big] + 100 - pcts.reduce((s, x) => s + x, 0)) * 10) / 10;
  return fs.map((f, i) => ({ ...f, pct: pcts[i] }));
}
