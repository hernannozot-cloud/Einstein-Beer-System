import { describe, expect, it } from 'vitest';
import { defaultYeasts } from '../data/yeasts';
import { computeCost, costInputsOf, type PriceBook } from './cost';
import { finalGravity } from './calc';
import { sampleRecipe } from './storage';
import { findYeast, yeastLabel, yeastToRecipe, yeastWarnings } from './yeasts';

const cat = defaultYeasts();
const byId = (id: string) => cat.find((y) => y.id === id)!;

describe('catálogo de levaduras', () => {
  it('ids únicos y rangos coherentes', () => {
    expect(new Set(cat.map((y) => y.id)).size).toBe(cat.length);
    expect(cat.length).toBeGreaterThan(150);
    for (const y of cat) {
      expect(y.attenuationMax).toBeGreaterThanOrEqual(y.attenuationMin);
      expect(y.tempMaxC).toBeGreaterThan(y.tempMinC);
    }
  });
  it('nombres compatibles con la lista de precios', () => {
    expect(yeastLabel(byId('base-fermentis-us-05'))).toBe('SafAle US-05');
    expect(yeastLabel(byId('base-white-labs-wlp001'))).toBe('White Labs WLP001 California Ale');
    expect(yeastLabel(byId('base-wyeast-1056'))).toBe('Wyeast 1056 American Ale');
  });
  it('la receta de ejemplo encuentra su cepa', () => {
    expect(findYeast(sampleRecipe().yeast, cat)?.code).toBe('US-05');
  });
});

describe('levadura en la receta', () => {
  const prev = sampleRecipe().yeast;
  it('usa la atenuación promedio para la FG', () => {
    const y = yeastToRecipe(byId('base-fermentis-us-05'), prev, 1.05, 20);
    expect(y.attenuation).toBe(80);
    expect(finalGravity(1.05, y.attenuation)).toBeCloseTo(1.01, 3);
  });
  it('seca en sobres enteros, líquida en sobres, slurry en mL', () => {
    const dry = yeastToRecipe(byId('base-fermentis-us-05'), prev, 1.05, 20);
    expect(dry.amount % 11.5).toBe(0);
    const lager = yeastToRecipe(byId('base-fermentis-w-34-70'), prev, 1.05, 20);
    expect(lager.amount).toBeGreaterThan(dry.amount); // lager pide más células
    const liquid = yeastToRecipe(byId('base-wyeast-1056'), prev, 1.05, 20);
    expect(Number.isInteger(liquid.amount)).toBe(true);
    const slurry = yeastToRecipe(byId('base-cosecha-propia-slurry-de-ale-cosechado'), prev, 1.05, 20);
    expect(slurry.form).toBe('slurry');
    expect(slurry.amount % 10).toBe(0);
    expect(slurry.amount).toBeGreaterThan(100);
  });
  it('ladrillo: cantidad sugerida en gramos, no en sobres enteros', () => {
    const brick = { ...byId('base-fermentis-us-05'), packSize: 500, bulk: true };
    const y = yeastToRecipe(brick, prev, 1.05, 20);
    expect(y.bulk).toBe(true);
    expect(Number.isInteger(y.amount)).toBe(true);
    expect(y.amount % 11.5).not.toBe(0);
  });
  it('avisa si el ABV pasa la tolerancia', () => {
    expect(yeastWarnings(byId('base-wyeast-1968'), 10)).toHaveLength(1);
    expect(yeastWarnings(byId('base-wyeast-1968'), 5)).toHaveLength(0);
  });
});

describe('costeo de levadura', () => {
  const prices = { yeastPerPack: { X: 100 }, fermentablesPerKg: {}, hopsPerKg: {}, saltsPerKg: {} } as unknown as PriceBook;
  const run = (patch: object) => {
    const r = { ...sampleRecipe(), fermentables: [], hops: [], water: undefined, cost: undefined };
    r.yeast = { ...r.yeast, name: 'X', ...patch };
    const p = { ...prices, packages: [], lacticAcidPerL: 0 } as unknown as PriceBook;
    return computeCost(r, costInputsOf(r), p).byCategory.levadura;
  };
  it('usa el tamaño de sobre de la cepa', () => {
    expect(run({ form: 'dry', amount: 20, packSize: 10 })).toBe(200);
    expect(run({ form: 'dry', amount: 20, packSize: 11.5 })).toBe(200);
    expect(run({ form: 'dry', amount: 10, packSize: 10 })).toBe(100);
  });
  it('ladrillo de 500 g: solo los gramos usados', () => {
    expect(run({ form: 'dry', amount: 11.5, packSize: 500, bulk: true })).toBeCloseTo(2.3, 6);
    expect(run({ form: 'dry', amount: 25, packSize: 500, bulk: true })).toBeCloseTo(5, 6);
  });
  it('slurry proporcional a los mL', () => {
    expect(run({ form: 'slurry', amount: 500, packSize: 1000 })).toBe(50);
  });
});
