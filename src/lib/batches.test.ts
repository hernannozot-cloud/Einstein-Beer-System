import { describe, expect, it } from 'vitest';
import { batchResults, currentGravity, newBatch, newReading, nextBatchCode, planFromRecipe, type Batch } from './batches';
import { sampleRecipe } from './storage';

const base = (): Batch => {
  const b = newBatch([], sampleRecipe(), '2026-12-20');
  b.plan = { ...b.plan!, og: 1.050, preBoilSg: 1.040, preBoilL: 25, fermenterL: 20, efficiency: 72, boilMin: 60 };
  return b;
};

describe('nextBatchCode', () => {
  it('numera por año', () => {
    const b = base();
    expect(nextBatchCode([], '2026-12-20')).toBe('2026-01');
    expect(nextBatchCode([{ ...b, code: '2026-07' }, { ...b, code: '2025-12' }], '2026-12-20')).toBe('2026-08');
    expect(nextBatchCode([{ ...b, code: '2025-12' }], '2027-01-03')).toBe('2027-01');
  });
});

describe('planFromRecipe', () => {
  it('copia los valores de la receta', () => {
    const rec = sampleRecipe();
    const p = planFromRecipe(rec);
    expect(p.fermenterL).toBe(20);
    expect(p.og).toBeGreaterThan(1.04);
    expect(p.preBoilL).toBeCloseTo(rec.boilSizeL, 1);
    expect(p.mashWaterL).toBeGreaterThan(0);
  });
  it('escala si el lote es de otro tamaño (misma OG)', () => {
    const rec = sampleRecipe();
    const p20 = planFromRecipe(rec);
    const p40 = planFromRecipe(rec, 40);
    expect(p40.fermenterL).toBe(40);
    expect(p40.og).toBeCloseTo(p20.og, 3);
  });
});

describe('batchResults', () => {
  it('sin mediciones no calcula nada', () => {
    const r = batchResults(base());
    expect(r.abv).toBe(0);
    expect(r.efficiency).toBe(0);
  });

  it('ABV y atenuación con OG y FG', () => {
    const b = base();
    b.measured.og = 1.050;
    b.measured.fg = 1.010;
    const r = batchResults(b);
    expect(r.final).toBe(true);
    expect(r.abv).toBeCloseTo(5.25, 1);
    expect(r.attenuation).toBeCloseTo(80, 1);
  });

  it('eficiencia real: más litros a la misma OG = más eficiencia', () => {
    const b = base();
    b.measured.og = 1.050;
    b.measured.fermenterL = 22;
    expect(batchResults(b).efficiency).toBeCloseTo(72 * 22 / 20, 1);
    b.measured.og = 1.045;
    b.measured.fermenterL = 20;
    expect(batchResults(b).efficiency).toBeCloseTo(72 * 45 / 50, 1);
  });

  it('eficiencia pre-hervor y evaporación real', () => {
    const b = base();
    b.measured.preBoilSg = 1.040;
    b.measured.preBoilL = 25;
    b.measured.postBoilL = 21;
    b.measured.boilMin = 60;
    const r = batchResults(b);
    expect(r.preBoilEfficiency).toBeCloseTo(72, 1);
    expect(r.evaporationLh).toBeCloseTo(4, 1);
  });

  it('sin FG usa la última densidad de fermentación', () => {
    const b = base();
    b.measured.og = 1.050;
    b.readings = [
      { ...newReading('fermentation', '2026-12-23T09:00'), sg: 1.020 },
      { ...newReading('fermentation', '2026-12-21T09:00'), sg: 1.035 },
      { ...newReading('boil', '2026-12-24T09:00'), sg: 1.060 },
    ];
    expect(currentGravity(b)).toBe(1.020);
    const r = batchResults(b);
    expect(r.final).toBe(false);
    expect(r.abv).toBeCloseTo(3.94, 1);
  });
});
