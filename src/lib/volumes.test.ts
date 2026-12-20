import { describe, expect, it } from 'vitest';
import { applyVolumes, computeVolumes, defaultEquipment, effectiveBoilMin, kettleHopKg, type VolumeSettings } from './volumes';
import { sampleRecipe } from './storage';
import { scaleRecipe } from './scale';
import { waterVolumes } from './water';
import type { Recipe } from './types';

const eq = { ...defaultEquipment(500), evaporationLh: 40, kettleLossL: 15, transferLossL: 10, hopAbsorptionLkg: 10, coolingShrinkPct: 4, mashTunDeadspaceL: 12, grainAbsorptionLkg: 1 };
const settings: VolumeSettings = { mode: 'calc', boilMin: 60, equipment: eq };

function batch500(): Recipe {
  const r = sampleRecipe();
  return {
    ...r, batchSizeL: 500, volumes: settings,
    fermentables: [{ id: 'a', name: 'Pale', type: 'grain', amountKg: 100, ppg: 37, colorLovibond: 3 }],
    hops: [
      { id: 'h1', name: 'Magnum', amountG: 1000, alphaAcid: 13, timeMin: 60, use: 'boil', form: 'pellet' },
      { id: 'h2', name: 'Citra', amountG: 1000, alphaAcid: 12, timeMin: 0, use: 'whirlpool', form: 'pellet' },
      { id: 'h3', name: 'Citra', amountG: 2000, alphaAcid: 12, timeMin: 0, use: 'dryhop', form: 'pellet' },
      { id: 'h4', name: 'Extracto', amountG: 500, alphaAcid: 50, timeMin: 60, use: 'boil', form: 'co2extract' },
    ],
  };
}

describe('volúmenes de atrás para adelante', () => {
  it('suma pérdidas, contracción y evaporación desde el neto al fermentador', () => {
    const b = computeVolumes(batch500());
    expect(b.kettleOutL).toBe(510);
    expect(b.hopKg).toBe(2); // hervor + whirlpool; sin dry hop ni extracto
    expect(b.hopLossL).toBe(20);
    expect(b.postBoilColdL).toBe(545);
    expect(b.postBoilHotL).toBeCloseTo(566.8, 5);
    expect(b.evaporationL).toBe(40);
    expect(b.preBoilHotL).toBeCloseTo(606.8, 5);
    expect(b.dryHopLossL).toBe(20);
  });

  it('agua total = pre-hervor en frío + absorción del grano + fondo de la tina', () => {
    const b = computeVolumes(batch500());
    expect(b.totalWaterL).toBeCloseTo(606.8 / 1.04 + 100 + 12, 5);
  });

  it('el tiempo de hervor escala la evaporación; 0 = el lúpulo más largo o 60', () => {
    const r = batch500();
    expect(computeVolumes(r, { ...settings, boilMin: 90 }).evaporationL).toBe(60);
    expect(effectiveBoilMin(r, { ...settings, boilMin: 0 })).toBe(60);
    expect(effectiveBoilMin({ ...r, hops: [{ ...r.hops[0], timeMin: 75 }] }, { ...settings, boilMin: 0 })).toBe(75);
    expect(effectiveBoilMin({ ...r, hops: [] }, { ...settings, boilMin: 0 })).toBe(60);
  });

  it('applyVolumes solo escribe boilSizeL en modo calc', () => {
    const r = batch500();
    expect(applyVolumes(r).boilSizeL).toBe(606.8);
    const manual = { ...r, boilSizeL: 580, volumes: { ...settings, mode: 'manual' as const } };
    expect(applyVolumes(manual).boilSizeL).toBe(580);
    const old = { ...r, boilSizeL: 580, volumes: undefined };
    expect(applyVolumes(old).boilSizeL).toBe(580);
  });

  it('el agua de lavado automática usa los datos del equipo', () => {
    const r = applyVolumes(batch500());
    const w = waterVolumes(r);
    expect(w.totalL).toBeCloseTo(computeVolumes(r).totalWaterL, 5);
  });

  it('al escalar se recalcula el pre-hervor con el mismo equipo', () => {
    const r = applyVolumes(batch500());
    const s = scaleRecipe(r, 250);
    expect(s.boilSizeL).toBe(applyVolumes(s).boilSizeL);
    expect(s.boilSizeL).toBeCloseTo(((250 + 10 + 15 + 10) * 1.04 + 40), 0);
  });

  it('la receta de ejemplo queda cerca de sus 25 L de siempre', () => {
    expect(sampleRecipe().boilSizeL).toBeGreaterThan(24);
    expect(sampleRecipe().boilSizeL).toBeLessThan(26.5);
    expect(kettleHopKg(sampleRecipe().hops)).toBeCloseTo(0.045, 5);
  });
});
