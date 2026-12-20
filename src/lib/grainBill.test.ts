import { describe, expect, it } from 'vitest';
import { abv, computeRecipe, finalGravity, originalGravity } from './calc';
import { applyGrainTarget, kgForTarget, ogForAbv, pctFromKg, targetOg } from './grainBill';
import { sampleRecipe } from './storage';
import { midAttenuation, yeastToRecipe } from './yeasts';
import { defaultYeasts } from '../data/yeasts';
import type { Fermentable, Recipe } from './types';

const f = (pct: number, ppg = 37, type: Fermentable['type'] = 'grain'): Fermentable => ({
  id: String(Math.random()), name: 'm', type, amountKg: 0, ppg, colorLovibond: 2, pct,
});

const targetRecipe = (patch: Partial<Recipe> = {}): Recipe => ({
  ...sampleRecipe(),
  fermentables: [f(90, 37), f(10, 34)],
  grainBill: { mode: 'target', targetType: 'og', targetValue: 1.05 },
  ...patch,
});

describe('molienda por objetivo', () => {
  it('ABV → OG es la inversa de la fórmula de alcohol', () => {
    const og = ogForAbv(5.5, 78);
    expect(abv(og, finalGravity(og, 78))).toBeCloseTo(5.5, 6);
  });

  it('los kg calculados dan exactamente la OG objetivo', () => {
    const fs = [f(85, 37), f(10, 35), f(5, 46, 'sugar')];
    const kg = kgForTarget(fs, 1.06, 20, 72)!;
    const og = originalGravity(fs.map((x, i) => ({ ...x, amountKg: kg[i] })), 20, 72);
    expect(og).toBeCloseTo(1.06, 3);
    // Respeta las proporciones
    expect(kg[0] / (kg[0] + kg[1] + kg[2])).toBeCloseTo(0.85, 2);
  });

  it('caso a mano: 20 L, 72 %, 100 % malta de 37 PPG, OG 1.050 ≈ 4.5 kg', () => {
    // 50 puntos × 20 L / (37 × 8.3454 × 0.72) = 4.50 kg
    expect(kgForTarget([f(100)], 1.05, 20, 72)![0]).toBeCloseTo(4.5, 1);
  });

  it('si los % no suman 100 se reparten en proporción', () => {
    expect(kgForTarget([f(45), f(5)], 1.05, 20, 72)).toEqual(kgForTarget([f(90), f(10)], 1.05, 20, 72));
  });

  it('applyGrainTarget con ABV usa la atenuación de la levadura', () => {
    const r = applyGrainTarget(targetRecipe({ grainBill: { mode: 'target', targetType: 'abv', targetValue: 6 } }));
    expect(computeRecipe(r).abv).toBeCloseTo(6, 1);
  });

  it('objetivo en 0 = punto medio BJCP del estilo (18B: OG 1.045–1.060 → 1.0525; ABV 4.5–6.2 → 5.35)', () => {
    const og = targetRecipe({ grainBill: { mode: 'target', targetType: 'og', targetValue: 0 } });
    expect(targetOg(og, og.grainBill!)).toBeCloseTo(1.0525, 4);
    const a = applyGrainTarget(targetRecipe({ grainBill: { mode: 'target', targetType: 'abv', targetValue: 0 } }));
    expect(computeRecipe(a).abv).toBeCloseTo(5.35, 1);
  });

  it('estilo sin rangos y sin objetivo propio: no toca la receta', () => {
    const r = targetRecipe({ styleId: '34A', grainBill: { mode: 'target', targetType: 'og', targetValue: 0 } });
    expect(applyGrainTarget(r)).toBe(r);
  });

  it('modo manual no cambia los kg', () => {
    const r = sampleRecipe();
    expect(applyGrainTarget({ ...r, grainBill: { mode: 'manual', targetType: 'og', targetValue: 1.07 } }).fermentables)
      .toEqual(r.fermentables);
  });

  it('subir el lote o bajar la eficiencia sube los kg', () => {
    const base = applyGrainTarget(targetRecipe());
    const bigger = applyGrainTarget(targetRecipe({ batchSizeL: 40 }));
    const lowEff = applyGrainTarget(targetRecipe({ efficiency: 60 }));
    expect(bigger.fermentables[0].amountKg).toBeCloseTo(base.fermentables[0].amountKg * 2, 2);
    expect(lowEff.fermentables[0].amountKg).toBeGreaterThan(base.fermentables[0].amountKg);
  });

  it('pctFromKg conserva la proporción de la receta manual', () => {
    const fs = pctFromKg([{ ...f(0), amountKg: 4 }, { ...f(0), amountKg: 1 }]);
    expect(fs.map((x) => x.pct)).toEqual([80, 20]);
  });

  it('pctFromKg siempre suma 100 aunque el redondeo no cuadre', () => {
    const fs = pctFromKg([{ ...f(0), amountKg: 4.14 }, { ...f(0), amountKg: 0.3 }, { ...f(0), amountKg: 0.3 }]);
    expect(fs.reduce((s, x) => s + x.pct!, 0)).toBeCloseTo(100, 6);
  });

  it('con una cepa del catálogo usa su atenuación: más atenuación = menos malta para el mismo ABV', () => {
    const strains = [...defaultYeasts()].sort((a, b) => midAttenuation(a) - midAttenuation(b));
    const low = strains[0], high = strains[strains.length - 1];
    const gb = { mode: 'target' as const, targetType: 'abv' as const, targetValue: 6 };
    const withYeast = (s: typeof low) => {
      const r0 = targetRecipe({ grainBill: gb });
      return applyGrainTarget({ ...r0, yeast: yeastToRecipe(s, r0.yeast, 1.05, r0.batchSizeL) });
    };
    const a = withYeast(low), b = withYeast(high);
    expect(a.yeast.attenuation).toBe(midAttenuation(low));
    expect(computeRecipe(a).abv).toBeCloseTo(6, 1);
    expect(computeRecipe(b).abv).toBeCloseTo(6, 1);
    expect(computeRecipe(b).totalGrainKg).toBeLessThan(computeRecipe(a).totalGrainKg);
  });
});
