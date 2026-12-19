import { describe, expect, it } from 'vitest';
import { alphaOutOfRange, checkHops, hopToRecipe, lotAlpha } from './hops';
import { hopIbu } from './calc';
import { defaultHops } from '../data/hops';
import type { Hop, HopVariety } from './types';

const variety = (p: Partial<HopVariety>): HopVariety => ({
  id: 'v', name: 'Citra', origin: 'EE.UU.', purpose: 'dual', alphaMin: 11, alphaMax: 13, alphaLot: 0, form: 'pellet',
  aroma: '', pricePerKg: 0, stockG: 0, notes: '', ...p,
});
const hop: Hop = { id: 'h', name: 'h', amountG: 30, alphaAcid: 10, timeMin: 60, use: 'boil', form: 'leaf' };

describe('lúpulos', () => {
  it('usa el % del lote y si no hay, el promedio del rango', () => {
    expect(lotAlpha(variety({}))).toBe(12);
    expect(lotAlpha(variety({ alphaLot: 13.8 }))).toBe(13.8);
    expect(hopToRecipe(variety({ alphaLot: 13.8, form: 'cryo' }))).toMatchObject({ hopId: 'v', alphaAcid: 13.8, form: 'cryo' });
  });

  it('ajusta la utilización según la presentación', () => {
    const leaf = hopIbu(hop, 1.05, 20);
    expect(hopIbu({ ...hop, form: 'pellet45' }, 1.05, 20)).toBeCloseTo(leaf * 1.1, 6);
    expect(hopIbu({ ...hop, form: 'cryo' }, 1.05, 20)).toBeCloseTo(leaf * 1.1, 6);
    expect(hopIbu({ ...hop, form: 'oil' }, 1.05, 20)).toBe(0);
  });

  it('avisa alfa fuera de rango, stock corto y suma costo', () => {
    const v = variety({ pricePerKg: 2000, stockG: 50 });
    expect(alphaOutOfRange({ ...hop, alphaAcid: 15 }, v)).toBe(true);
    expect(alphaOutOfRange({ ...hop, alphaAcid: 13.5 }, v)).toBe(false);
    const r = checkHops([{ ...hopToRecipe(v), amountG: 40, alphaAcid: 16 }, { ...hopToRecipe(v), amountG: 20 }], [v]);
    expect(r.outOfRange).toHaveLength(1);
    expect(r.shortStock).toEqual([{ name: 'Citra', needG: 60, haveG: 50 }]);
    expect(r.cost).toBeCloseTo(120, 6);
  });

  it('catálogo base: ids únicos y las variedades de la receta de ejemplo existen', () => {
    const all = defaultHops();
    expect(new Set(all.map((v) => v.id)).size).toBe(all.length);
    for (const n of ['Magnum', 'Cascade']) expect(all.some((v) => v.name === n)).toBe(true);
    expect(all.every((v) => v.alphaMin <= v.alphaMax)).toBe(true);
  });
});
