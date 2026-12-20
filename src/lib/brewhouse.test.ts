import { describe, expect, it } from 'vitest';
import { checkBrewhouse, kettleUsableL, maxBatchByKettle } from './brewhouse';
import { applyVolumes, computeVolumes, defaultEquipment, type VolumeSettings } from './volumes';
import { sampleRecipe } from './storage';
import { defaultWater } from './water';
import type { Recipe } from './types';

const eq = {
  ...defaultEquipment(500), evaporationLh: 40, kettleLossL: 15, transferLossL: 10, hopAbsorptionLkg: 10,
  coolingShrinkPct: 4, mashTunDeadspaceL: 12, grainAbsorptionLkg: 1,
  hltCapacityL: 500, mashTunCapacityL: 500, kettleCapacityL: 500, kettleHeadspacePct: 10, grainDisplacementLkg: 0.67,
};
const settings: VolumeSettings = { mode: 'calc', boilMin: 60, equipment: eq };

function brew(batchSizeL: number, grainKg: number): Recipe {
  return applyVolumes({
    ...sampleRecipe(), batchSizeL, volumes: settings, water: defaultWater(),
    fermentables: [{ id: 'a', name: 'Pale', type: 'grain', amountKg: grainKg, ppg: 37, colorLovibond: 3 }],
    hops: [{ id: 'h', name: 'Magnum', amountG: 3000, alphaAcid: 13, timeMin: 60, use: 'boil', form: 'pellet' }],
  });
}

describe('brewhouse', () => {
  it('olla útil = capacidad menos el espacio libre', () => {
    expect(kettleUsableL(eq)).toBe(450);
  });

  it('500 L netos no entran en una olla de 500 L', () => {
    const rep = checkBrewhouse(brew(500, 100));
    const kettle = rep.checks.find((c) => c.label.startsWith('Olla'))!;
    expect(kettle.ok).toBe(false);
    expect(kettle.needL).toBeCloseTo((500 + 10 + 15 + 30) * 1.04 + 40, 5);
  });

  it('el lote máximo por la olla deja el pre-hervor justo en la capacidad útil', () => {
    const r = brew(500, 100);
    const max = maxBatchByKettle(r, eq, 60)!;
    expect(max).toBeCloseTo((450 - 40) / 1.04 - 55, 5);
    expect(computeVolumes({ ...r, batchSizeL: max }).preBoilHotL).toBeCloseTo(450, 5);
  });

  it('HLT: macerado y lavado se revisan por separado; macerador suma el volumen del grano', () => {
    const r = brew(330, 80);
    const rep = checkBrewhouse(r);
    const mash = rep.checks.find((c) => c.label.startsWith('Macerador'))!;
    expect(mash.needL).toBeCloseTo(80 * 3 + 80 * 0.67, 5);
    expect(mash.ok).toBe(true);
    const hlt = rep.checks.filter((c) => c.label.startsWith('HLT'));
    expect(hlt).toHaveLength(2);
    expect(hlt.every((c) => c.ok)).toBe(true);
    expect(rep.checks.every((c) => c.ok)).toBe(true);
  });

  it('macerado espeso que no entra en el macerador', () => {
    const rep = checkBrewhouse(brew(400, 140));
    expect(rep.checks.find((c) => c.label.startsWith('Macerador'))!.ok).toBe(false);
  });

  it('sin capacidades cargadas no revisa nada (equipos viejos)', () => {
    const r = sampleRecipe();
    const old = { ...r, volumes: { ...r.volumes!, equipment: { ...defaultEquipment(20), hltCapacityL: undefined, mashTunCapacityL: undefined, kettleCapacityL: undefined } } };
    const rep = checkBrewhouse(old);
    expect(rep.configured).toBe(false);
    expect(rep.checks).toHaveLength(0);
    expect(rep.maxBatchByKettleL).toBeNull();
  });
});

describe('fondo muerto del HLT y tuberías', () => {
  it('ocupa lugar en cada llenado y se suma una vez al agua a calentar', () => {
    const base = brew(330, 80);
    const r = { ...base, volumes: { ...base.volumes!, equipment: { ...base.volumes!.equipment, hltDeadspaceL: 10 } } };
    const before = checkBrewhouse(base);
    const after = checkBrewhouse(r);
    const need = (rep: typeof after, s: string) => rep.checks.find((c) => c.label.includes(s))!.needL;
    expect(need(after, 'macerado') - need(before, 'macerado')).toBeCloseTo(10, 5);
    expect(need(after, 'lavado') - need(before, 'lavado')).toBeCloseTo(10, 5);
    expect(after.waterToHeatL - before.waterToHeatL).toBeCloseTo(10, 5);
    // No cambia el volumen de mosto ni el agua que entra al macerado.
    expect(computeVolumes(r).preBoilHotL).toBeCloseTo(computeVolumes(base).preBoilHotL, 5);
    expect(computeVolumes(r).totalWaterL).toBeCloseTo(computeVolumes(base).totalWaterL, 5);
  });

  it('puede hacer que el sparge ya no entre en el HLT', () => {
    const base = brew(330, 80);
    const sparge = checkBrewhouse(base).checks.find((c) => c.label.includes('lavado'))!;
    const dead = 500 - sparge.needL + 1;
    const r = { ...base, volumes: { ...base.volumes!, equipment: { ...base.volumes!.equipment, hltDeadspaceL: dead } } };
    expect(checkBrewhouse(r).checks.find((c) => c.label.includes('lavado'))!.ok).toBe(false);
  });
});
