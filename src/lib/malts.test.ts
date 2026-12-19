import { describe, expect, it } from 'vitest';
import { checkMalts, ebcToLovibond, lovibondToEbc, maltPpg, maltToFermentable } from './malts';
import { defaultMalts } from '../data/malts';
import type { Malt } from './types';

const malt = (p: Partial<Malt>): Malt => ({
  id: 'x', name: 'X', maltster: '', origin: '', category: 'base', colorLovibond: 2, extractPct: 81, moisturePct: 4.5,
  diastaticLintner: 100, maxUsePct: 100, pricePerKg: 0, stockKg: 0, notes: '', ...p,
});

describe('maltas', () => {
  it('PPG a partir del extracto FGDB y la humedad', () => {
    expect(maltPpg({ extractPct: 100, moisturePct: 0 })).toBeCloseTo(46.214, 3);
    expect(maltPpg({ extractPct: 81, moisturePct: 4.5 })).toBeCloseTo(35.75, 1);
  });

  it('convierte °L ↔ EBC de ida y vuelta', () => {
    expect(lovibondToEbc(40)).toBeCloseTo(105.2, 0);
    expect(ebcToLovibond(lovibondToEbc(40))).toBeCloseTo(40, 5);
  });

  it('copia la malta a la receta con su tipo y color en °L', () => {
    const f = maltToFermentable(malt({ id: 'm1', category: 'caramel', colorLovibond: 60 }), 0.5);
    expect(f).toMatchObject({ maltId: 'm1', type: 'grain', colorLovibond: 60, amountKg: 0.5 });
    expect(maltToFermentable(malt({ category: 'adjunct' })).type).toBe('adjunct');
  });

  it('avisa uso máximo, stock, poder diastásico bajo y suma el costo', () => {
    const base = malt({ id: 'b', name: 'Base', diastaticLintner: 30, pricePerKg: 50, stockKg: 3 });
    const cara = malt({ id: 'c', name: 'Cara', category: 'caramel', diastaticLintner: 0, maxUsePct: 10, pricePerKg: 70 });
    const r = checkMalts([
      { ...maltToFermentable(base, 4) },
      { ...maltToFermentable(cara, 1) },
    ], [base, cara]);
    expect(r.overMaxUse).toEqual([{ name: 'Cara', pct: 20, maxPct: 10 }]);
    expect(r.shortStock).toEqual([{ name: 'Base', needKg: 4, haveKg: 3 }]);
    expect(r.diastaticLintner).toBeCloseTo(24, 5);
    expect(r.cost).toBe(270);
  });

  it('encuentra la malta por nombre en recetas viejas sin maltId', () => {
    const r = checkMalts([{ id: '1', name: 'Malta Pilsner', type: 'grain', amountKg: 1, ppg: 37, colorLovibond: 1.6 }], defaultMalts());
    expect(r.cost).toBe(45);
    expect(r.unknownDp).toEqual([]);
  });

  it('catálogo base: ids únicos y fijos', () => {
    const a = defaultMalts();
    expect(new Set(a.map((m) => m.id)).size).toBe(a.length);
    expect(defaultMalts()[5].id).toBe(a[5].id);
  });
});
