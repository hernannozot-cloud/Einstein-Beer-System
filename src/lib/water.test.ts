import { describe, expect, it } from 'vitest';
import {
  applySalts, computeWater, ionBalance, defaultWater, estimateMashPh, lacticMeqPerMl, lacticNeeded, maltClass, NO_SALTS,
  residualAlkalinity, splitSalts, suggestSalts, sulfateChlorideRatio, waterVolumes,
} from './water';
import { sampleRecipe } from './storage';
import { scaleRecipe } from './scale';
import type { Fermentable, WaterProfile } from './types';

const RO: WaterProfile = { name: 'RO', ca: 0, mg: 0, na: 0, cl: 0, so4: 0, hco3: 0 };
const malt = (name: string, amountKg: number, colorLovibond: number, type: Fermentable['type'] = 'grain'): Fermentable => ({
  id: name, name, type, amountKg, ppg: 37, colorLovibond,
});

describe('aporte de sales', () => {
  it('1 g de yeso en 1 L aporta ≈ 233 ppm de Ca y ≈ 558 ppm de SO4', () => {
    const r = applySalts(RO, { ...NO_SALTS, gypsum: 1 }, 1);
    expect(r.ca).toBeCloseTo(232.8, 1);
    expect(r.so4).toBeCloseTo(557.9, 1);
  });
  it('1 g de CaCl2·2H2O en 20 L ≈ 13.6 ppm Ca y 24.1 ppm Cl', () => {
    const r = applySalts(RO, { ...NO_SALTS, cacl2: 1 }, 20);
    expect(r.ca).toBeCloseTo(13.63, 1);
    expect(r.cl).toBeCloseTo(24.1, 1);
  });
  it('suma al agua de partida', () => {
    const src = { ...RO, ca: 20, hco3: 100 };
    const r = applySalts(src, { ...NO_SALTS, bakingSoda: 2 }, 10);
    expect(r.ca).toBe(20);
    expect(r.hco3).toBeCloseTo(100 + 145.3, 1);
    expect(r.na).toBeCloseTo(54.7, 1);
  });
});

describe('sales sugeridas', () => {
  it('desde agua destilada alcanza Mg, Na, SO4 y Cl del objetivo', () => {
    const target = { ...RO, ca: 60, mg: 10, na: 15, cl: 75, so4: 80 };
    const salts = suggestSalts(RO, target, 30);
    const res = applySalts(RO, salts, 30);
    // Redondeo a 0.01 g → tolerancia de ~1 ppm
    expect(res.mg).toBeCloseTo(10, 0);
    expect(res.na).toBeCloseTo(15, 0);
    expect(Math.abs(res.so4 - 80)).toBeLessThan(1);
    expect(Math.abs(res.cl - 75)).toBeLessThan(1);
    expect(res.ca).toBeGreaterThan(40); // el Ca queda como resultado
    expect(salts.bakingSoda).toBe(0);
  });
  it('nunca sugiere cantidades negativas si el agua ya supera el objetivo', () => {
    const hard = { ...RO, ca: 200, mg: 50, na: 100, cl: 200, so4: 300, hco3: 300 };
    const s = suggestSalts(hard, { ...RO, name: 'suave' }, 20);
    expect(Object.values(s).every((g) => g === 0)).toBe(true);
  });
  it('bicarbonato cuando el objetivo pide más HCO3', () => {
    const s = suggestSalts(RO, { ...RO, hco3: 120 }, 20);
    expect(s.bakingSoda).toBeCloseTo((120 / 726.4) * 20, 2);
  });
});

describe('reparto y ratio', () => {
  it('reparte por volumen', () => {
    const { mash, sparge } = splitSalts({ ...NO_SALTS, gypsum: 6 }, 15, 15);
    expect(mash.gypsum).toBe(3);
    expect(sparge.gypsum).toBe(3);
  });
  it('ratio sulfato/cloruro', () => {
    expect(sulfateChlorideRatio({ ...RO, so4: 150, cl: 50 })).toBe(3);
    expect(sulfateChlorideRatio({ ...RO, so4: 10 })).toBe(Infinity);
    expect(sulfateChlorideRatio(RO)).toBe(0);
  });
});

describe('volúmenes automáticos', () => {
  it('macerado 3 L/kg y lavado hasta el pre-hervor', () => {
    const r = { ...sampleRecipe(), boilSizeL: 25, volumes: undefined }; // 4.8 kg de grano, 25 L pre-hervor
    const v = waterVolumes(r, defaultWater());
    expect(v.mashL).toBeCloseTo(14.4, 6);
    expect(v.spargeL).toBeCloseTo(25 + 4.8 - 14.4, 6);
  });
  it('respeta volúmenes manuales', () => {
    const r = sampleRecipe();
    const v = waterVolumes(r, { ...defaultWater(), mashL: 12, spargeL: 18 });
    expect(v.totalL).toBe(30);
  });
});

describe('pH de macerado', () => {
  it('clasifica maltas por nombre y color', () => {
    expect(maltClass(malt('Caramelo 40L', 1, 40))).toBe('crystal');
    expect(maltClass(malt('Carapils / Dextrina', 1, 1.5))).toBe('base');
    expect(maltClass(malt('Malta Chocolate', 1, 350))).toBe('roast');
    expect(maltClass(malt('Malta Pilsner', 1, 1.6))).toBe('base');
    expect(maltClass(malt('Avena en hojuelas', 1, 1, 'adjunct'))).toBe('adjunct');
  });
  it('alcalinidad residual de Kolbach', () => {
    expect(residualAlkalinity({ ...RO, hco3: 61 })).toBeCloseTo(50, 6);
    expect(residualAlkalinity({ ...RO, ca: 70 })).toBeCloseTo(-50, 6);
  });
  it('Pilsner pura en agua destilada ≈ 5.68', () => {
    const r = estimateMashPh([malt('Malta Pilsner', 5, 1.6)], RO, 15)!;
    expect(r.ph).toBeCloseTo(5.68, 2);
  });
  it('maltas oscuras bajan el pH; la alcalinidad lo sube; el calcio lo baja', () => {
    const pale = [malt('Malta Pale', 5, 2.5)];
    const dark = [...pale, malt('Cebada Tostada', 0.5, 300)];
    const base = estimateMashPh(pale, RO, 15)!.ph;
    expect(estimateMashPh(dark, RO, 15)!.ph).toBeLessThan(base);
    expect(estimateMashPh(pale, { ...RO, hco3: 200 }, 15)!.ph).toBeGreaterThan(base);
    expect(estimateMashPh(pale, { ...RO, ca: 100 }, 15)!.ph).toBeLessThan(base);
  });
  it('APA de ejemplo con agua destilada queda en un rango razonable (5.4–5.8)', () => {
    const rep = computeWater({ ...sampleRecipe(), water: defaultWater() });
    expect(rep.mashPh!.ph).toBeGreaterThan(5.4);
    expect(rep.mashPh!.ph).toBeLessThan(5.8);
  });
  it('sin maltas maceradas no hay estimación', () => {
    expect(estimateMashPh([malt('DME', 2, 4, 'extract')], RO, 10)).toBeNull();
  });
  it('láctico 88 % ≈ 11.5 mEq/mL a pH 5.4', () => {
    expect(lacticMeqPerMl(88, 5.4)).toBeCloseTo(11.5, 0);
  });
  it('el ácido sugerido lleva el pH al objetivo', () => {
    const malts = [malt('Malta Pale', 5, 2.5)];
    const water = { ...RO, hco3: 250, ca: 30 };
    const before = estimateMashPh(malts, water, 15)!;
    const ml = lacticNeeded(before, 5.4, 88);
    expect(ml).toBeGreaterThan(0);
    const after = estimateMashPh(malts, water, 15, ml, 88)!;
    expect(after.ph).toBeCloseTo(5.4, 1);
    expect(lacticNeeded({ ...before, phWithoutAcid: 5.3 }, 5.4, 88)).toBe(0);
  });
});

describe('integración con la receta', () => {
  it('recetas guardadas sin agua usan el perfil por defecto', () => {
    const r = { ...sampleRecipe(), water: undefined };
    const rep = computeWater(r);
    expect(rep.result.ca).toBe(0);
    expect(rep.mashPh).not.toBeNull();
  });
  it('escalar con el equipo calculado ajusta las sales al agua nueva', () => {
    const r = sampleRecipe();
    r.water = { ...defaultWater(), salts: { ...NO_SALTS, gypsum: 5, cacl2: 2 }, lacticMl: 2 };
    const big = scaleRecipe(r, 40);
    expect(big.water!.salts.gypsum).not.toBe(10);
    expect(computeWater(big).result.so4).toBeCloseTo(computeWater(r).result.so4, 0);
  });
  it('escalar mantiene la concentración de sales', () => {
    const r = { ...sampleRecipe(), volumes: undefined };
    r.water = { ...defaultWater(), salts: { ...NO_SALTS, gypsum: 5, cacl2: 2 }, lacticMl: 2 };
    const big = scaleRecipe(r, 40);
    expect(big.water!.salts.gypsum).toBe(10);
    expect(big.water!.lacticMl).toBe(4);
    expect(computeWater(big).result.so4).toBeCloseTo(computeWater(r).result.so4, 0);
  });
});

describe('balance iónico', () => {
  it('un agua de solo yeso está balanceada', () => {
    const w = applySalts(RO, { ...NO_SALTS, gypsum: 1 }, 10);
    const b = ionBalance(w);
    expect(b.cations).toBeCloseTo(b.anions, 2);
    expect(b.errorPct).toBeLessThan(0.5);
  });
  it('detecta un análisis incompleto', () => {
    expect(ionBalance({ ...RO, ca: 80 }).errorPct).toBe(100);
    expect(ionBalance(RO).errorPct).toBe(0);
  });
});
