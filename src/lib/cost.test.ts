import { describe, expect, it } from 'vitest';
import { carbonationCo2Kg, residualCo2Volumes, computeCost, costInputsOf, waterSaltUses, DEFAULT_COST_INPUTS, findPrice, formatMoney, type PriceBook, type RecipeCostInputs } from './cost';
import { defaultPriceBook } from './priceBook';
import { scaleRecipe } from './scale';
import type { Recipe } from './types';
import { defaultWater, NO_SALTS } from './water';

const prices = (): PriceBook => ({
  currency: 'MXN',
  fermentablesPerKg: { 'Malta Pale': 50, Caramelo: 80 },
  hopsPerKg: { Cascade: 1500 },
  yeastPerPack: { 'US-05': 100 },
  saltsPerKg: { Yeso: 200 },
  lacticAcidPerL: 1000,
  electricityPerKwh: 3,
  waterPerM3: 40,
  gasPerKg: 20,
  co2PerKg: 40,
  packages: [
    { id: 'b355', name: 'Botella 355', volumeMl: 355, containerPrice: 6, closurePrice: 0.5, labelPrice: 2 },
    { id: 'barril', name: 'Barril', volumeMl: 19000, containerPrice: 0, closurePrice: 0, labelPrice: 0 },
    { id: 'barril-20', name: 'Barril 20 L', volumeMl: 20000, containerPrice: 0, closurePrice: 0, labelPrice: 0 },
    { id: 'b500', name: 'Botella 500', volumeMl: 500, containerPrice: 8, closurePrice: 0.5, labelPrice: 1.5 },
  ],
});

const recipe = (cost?: Partial<RecipeCostInputs>): Recipe => ({
  id: 'r', name: 'Test', styleId: '18B', batchSizeL: 20, boilSizeL: 25, efficiency: 72, notes: '', updatedAt: '',
  fermentables: [
    { id: '1', name: 'Malta Pale', type: 'grain', amountKg: 4, ppg: 37, colorLovibond: 2 },
    { id: '2', name: 'Caramelo', type: 'grain', amountKg: 0.5, ppg: 34, colorLovibond: 40 },
  ],
  hops: [
    { id: 'a', name: 'Cascade', amountG: 30, alphaAcid: 5.5, timeMin: 10, use: 'boil', form: 'pellet' },
    { id: 'b', name: 'cascade ', amountG: 70, alphaAcid: 5.5, timeMin: 0, use: 'dryhop', form: 'pellet' },
  ],
  yeast: { name: 'US-05', kind: 'ale', form: 'dry', attenuation: 78, amount: 11.5, cellsPerUnitBillion: 15, viability: 100 },
  cost: { ...DEFAULT_COST_INPUTS, packageId: 'b355', packagingLossPct: 0, ...cost },
});

const run = (r: Recipe, p = prices()) => computeCost(r, costInputsOf(r), p);

describe('costeo de ingredientes', () => {
  it('maltas por kg', () => {
    expect(run(recipe()).byCategory.malta).toBeCloseTo(4 * 50 + 0.5 * 80, 6);
  });
  it('junta lúpulos con el mismo nombre (sin importar mayúsculas) y cobra por kg', () => {
    const c = run(recipe());
    const hopLines = c.lines.filter((l) => l.category === 'lupulo');
    expect(hopLines).toHaveLength(1);
    expect(hopLines[0].amount).toBe(100);
    expect(c.byCategory.lupulo).toBeCloseTo(150, 6);
  });
  it('levadura seca: sobres enteros de 11.5 g', () => {
    const r = recipe();
    expect(run(r).byCategory.levadura).toBe(100);
    r.yeast.amount = 12;
    expect(run(r).byCategory.levadura).toBe(200);
  });
  it('levadura líquida: la cantidad ya son sobres', () => {
    const r = recipe();
    r.yeast = { ...r.yeast, form: 'liquid', amount: 2 };
    expect(run(r).byCategory.levadura).toBe(200);
  });
  it('sales por kg', () => {
    expect(run(recipe({ salts: [{ name: 'Yeso', amountG: 5 }] })).byCategory.sales).toBeCloseTo(1, 6);
  });
  it('las sales de "Agua y sales" entran solas al costeo, con su precio', () => {
    const r = recipe();
    r.water = { ...defaultWater(), salts: { ...NO_SALTS, gypsum: 10, cacl2: 4 } };
    const p = { ...prices(), saltsPerKg: { 'Yeso (sulfato de calcio)': 100, 'Cloruro de calcio': 250 } };
    const c = computeCost(r, costInputsOf(r), p);
    expect(c.byCategory.sales).toBeCloseTo(10 / 1000 * 100 + 4 / 1000 * 250, 6);
    expect(c.lines.filter((l) => l.category === 'sales').map((l) => l.name)).toEqual(['Yeso (sulfato de calcio)', 'Cloruro de calcio']);
  });
  it('sales manuales con el mismo nombre que las del agua se suman en una línea', () => {
    const r = recipe({ salts: [{ name: 'Yeso (sulfato de calcio)', amountG: 2 }] });
    r.water = { ...defaultWater(), salts: { ...NO_SALTS, gypsum: 3 } };
    const lines = run(r).lines.filter((l) => l.category === 'sales');
    expect(lines).toHaveLength(1);
    expect(lines[0].amount).toBe(5);
  });
  it('el ácido láctico del agua se cobra por litro', () => {
    const r = recipe();
    r.water = { ...defaultWater(), lacticMl: 3, lacticPct: 80 };
    const line = run(r).lines.find((l) => l.name.startsWith('Ácido láctico'))!;
    expect(line.name).toBe('Ácido láctico 80 %');
    expect(line.cost).toBeCloseTo(3, 6);
    expect(line.priceField).toBe('lacticAcidPerL');
    expect(line.missingPrice).toBe(false);
  });
  it('sin ácido láctico no hay línea', () => {
    const r = recipe();
    r.water = defaultWater();
    expect(run(r).lines.some((l) => l.name.startsWith('Ácido láctico'))).toBe(false);
  });
  it('sales de agua en 0 no aparecen', () => {
    const r = recipe();
    r.water = defaultWater();
    expect(waterSaltUses(r)).toEqual([]);
  });
  it('marca los ingredientes sin precio y los cuenta como 0', () => {
    const r = recipe();
    r.hops.push({ id: 'c', name: 'Nelson Sauvin', amountG: 20, alphaAcid: 12, timeMin: 5, use: 'boil', form: 'pellet' });
    const c = run(r);
    expect(c.missingPrices).toEqual(['Nelson Sauvin']);
    expect(c.byCategory.lupulo).toBeCloseTo(150, 6);
  });
});

describe('servicios, envasado y otros', () => {
  it('energía, agua (precio por m³) y gas', () => {
    const c = run(recipe({ electricityKwh: 10, waterL: 100, gasKg: 2 }));
    expect(c.byCategory.servicios).toBeCloseTo(10 * 3 + 0.1 * 40 + 2 * 20, 6);
  });
  it('cuenta solo envases llenos', () => {
    const c = run(recipe());
    expect(c.units).toBe(56); // 20 000 mL / 355 = 56.3
    expect(c.byCategory.envasado).toBeCloseTo(56 * 8.5, 6);
  });
  it('descuenta las pérdidas al envasar', () => {
    const c = run(recipe({ packagingLossPct: 10 }));
    expect(c.availableL).toBeCloseTo(18, 6);
    expect(c.units).toBe(50); // 18 000 / 355 = 50.7
  });
  it('un barril retornable no suma costo de envase', () => {
    const c = run(recipe({ packageId: 'barril' }));
    expect(c.units).toBe(1);
    expect(c.byCategory.envasado).toBe(0);
  });
  it('reparte el lote entre barriles y botellas de varios tamaños', () => {
    const r = recipe({ fills: [{ packageId: 'barril-20', count: 0 }, { packageId: 'b355', count: 20 }, { packageId: 'b500', count: 10 }] });
    r.batchSizeL = 40;
    r.cost!.fills![0].count = 1;
    const c = run(r);
    expect(c.packagedL).toBeCloseTo(20 + 7.1 + 5, 6);
    expect(c.unassignedL).toBeCloseTo(40 - 32.1, 6);
    expect(c.units).toBe(31);
    expect(c.byCategory.envasado).toBeCloseTo(20 * 8.5 + 10 * 10, 6);
    const keg = c.formats.find((f) => f.package.id === 'barril-20')!;
    expect(keg.perUnit).toBeCloseTo(c.liquidPerLiter * 20, 6);
    const b500 = c.formats.find((f) => f.package.id === 'b500')!;
    expect(b500.perUnit).toBeCloseTo(c.liquidPerLiter * 0.5 + 10, 6);
    // Lo envasado suma el total del lote.
    expect(c.formats.reduce((s, f) => s + f.perUnit * f.count, 0)).toBeCloseTo(c.total, 6);
  });
  it('avisa con litros negativos si el plan pide más de lo que hay', () => {
    const c = run(recipe({ fills: [{ packageId: 'barril-20', count: 2 }] }));
    expect(c.unassignedL).toBeCloseTo(-20, 6);
  });
  it('sin plan de envasado no cobra envases y reparte entre los litros disponibles', () => {
    const c = run(recipe({ fills: [] }));
    expect(c.byCategory.envasado).toBe(0);
    expect(c.perLiter).toBeCloseTo(c.total / 20, 6);
  });
  it('CO₂ residual: ~0.86 vol a 20 °C y más en frío', () => {
    expect(residualCo2Volumes(20)).toBeCloseTo(0.86, 2);
    expect(residualCo2Volumes(2)).toBeGreaterThan(1.5);
  });
  it('cobra el CO₂ de carbonatar en unitanque con el factor de consumo', () => {
    const carbonation = { targetVolumes: 2.5, beerTempC: 20, usageFactor: 2 };
    const kg = carbonationCo2Kg(20, carbonation);
    expect(kg.theoreticalKg).toBeCloseTo((2.5 - residualCo2Volumes(20)) * 1.977 * 20 / 1000, 6);
    expect(kg.realKg).toBeCloseTo(kg.theoreticalKg * 2, 6);
    const c = run(recipe({ carbonation }));
    expect(c.byCategory.servicios).toBeCloseTo(kg.realKg * 40, 6);
  });
  it('sin carbonatación o ya sobrecarbonatada no cobra CO₂', () => {
    expect(run(recipe()).byCategory.servicios).toBe(0);
    expect(carbonationCo2Kg(20, { targetVolumes: 0.5, beerTempC: 20, usageFactor: 2 }).realKg).toBe(0);
  });
  it('otros gastos se suman tal cual', () => {
    expect(run(recipe({ extras: [{ name: 'CO₂', cost: 45 }] })).byCategory.otros).toBe(45);
  });
});

describe('totales', () => {
  it('total, por litro y por envase', () => {
    const c = run(recipe({ electricityKwh: 10 }));
    const expected = 240 + 150 + 100 + 30 + 56 * 8.5;
    expect(c.total).toBeCloseTo(expected, 6);
    expect(c.perLiter).toBeCloseTo(expected / (56 * 0.355), 6); // solo lo que cabe en envases llenos
    expect(c.formats[0].perUnit).toBeCloseTo((expected - 56 * 8.5) / (56 * 0.355) * 0.355 + 8.5, 6);
  });
  it('sin litros envasados no divide entre cero', () => {
    const c = run(recipe({ packagingLossPct: 100 }));
    expect(c.perLiter).toBe(0);
    expect(c.formats).toEqual([]);
  });
  it('una receta vieja sin datos de costeo usa los valores por defecto', () => {
    const r = recipe();
    delete r.cost;
    expect(costInputsOf(r)).toEqual(DEFAULT_COST_INPUTS);
    expect(() => computeCost(r, costInputsOf(r), defaultPriceBook())).not.toThrow();
  });
  it('al escalar, los ingredientes escalan y el costo de ingredientes también', () => {
    const r = recipe();
    const big = scaleRecipe(r, 40);
    expect(run(big).byCategory.malta).toBeCloseTo(2 * run(r).byCategory.malta, 6);
    expect(big.cost).toEqual(r.cost);
  });
});

describe('utilidades', () => {
  it('findPrice ignora mayúsculas y espacios', () => {
    expect(findPrice({ 'Malta Pale': 50 }, '  malta   pale ')).toBe(50);
    expect(findPrice({ 'Malta Pale': 50 }, 'Otra')).toBeUndefined();
  });
  it('formatMoney usa la moneda y no falla con un código inválido', () => {
    expect(formatMoney(1234.5, 'MXN')).toContain('1,234.50');
    expect(formatMoney(10, 'XX')).toBe('$10.00');
  });
  it('el catálogo de ejemplo tiene precio para todos los ingredientes de la receta de ejemplo', async () => {
    const { sampleRecipe } = await import('./storage');
    const r = sampleRecipe();
    expect(computeCost(r, costInputsOf(r), defaultPriceBook()).missingPrices).toEqual([]);
  });
});
