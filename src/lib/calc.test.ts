import { describe, expect, it } from 'vitest';
import {
  abv, boilGravity, computeRecipe, finalGravity, hopIbu, originalGravity, sgToPlato, srmMorey,
  tinsethUtilization, yeastPitch,
} from './calc';
import { scaleRecipe } from './scale';
import { sampleRecipe } from './storage';
import { findStyle, rangeStatus } from './styles';
import type { Fermentable, Hop } from './types';

const grain = (amountKg: number, ppg = 37, colorLovibond = 2): Fermentable => ({
  id: 'x', name: 'g', type: 'grain', amountKg, ppg, colorLovibond,
});

describe('densidades y alcohol', () => {
  it('OG: 1 lb de malta de 37 PPG en 1 galón al 100 % = 1.037', () => {
    const og = originalGravity([grain(0.453592)], 3.78541, 100);
    expect(og).toBeCloseTo(1.037, 4);
  });
  it('el azúcar no depende de la eficiencia', () => {
    const sugar: Fermentable = { ...grain(1, 46, 0), type: 'sugar' };
    expect(originalGravity([sugar], 20, 50)).toBeCloseTo(originalGravity([sugar], 20, 100), 6);
  });
  it('FG y ABV', () => {
    const fg = finalGravity(1.05, 75);
    expect(fg).toBeCloseTo(1.0125, 6);
    expect(abv(1.05, fg)).toBeCloseTo(4.92, 2);
  });
  it('Plato', () => {
    expect(sgToPlato(1.04)).toBeCloseTo(10.0, 0);
    expect(sgToPlato(1.06)).toBeCloseTo(14.7, 0);
  });
});

describe('IBU Tinseth', () => {
  it('utilización de referencia: 60 min a 1.050 ≈ 0.231', () => {
    expect(tinsethUtilization(1.05, 60)).toBeCloseTo(0.231, 3);
  });
  it('28.35 g de 10 % AA en 18.93 L, 60 min, 1.050, flor ≈ 34.6 IBU', () => {
    const hop: Hop = { id: 'h', name: 'h', amountG: 28.3495, alphaAcid: 10, timeMin: 60, use: 'boil', form: 'leaf' };
    expect(hopIbu(hop, 1.05, 18.9271)).toBeCloseTo(34.6, 0);
  });
  it('pellet suma 10 % y dry hop no aporta IBU', () => {
    const hop: Hop = { id: 'h', name: 'h', amountG: 30, alphaAcid: 10, timeMin: 60, use: 'boil', form: 'leaf' };
    expect(hopIbu({ ...hop, form: 'pellet' }, 1.05, 20)).toBeCloseTo(hopIbu(hop, 1.05, 20) * 1.1, 6);
    expect(hopIbu({ ...hop, use: 'dryhop' }, 1.05, 20)).toBe(0);
  });
  it('densidad de hervor = promedio pre-hervor y OG', () => {
    expect(boilGravity(1.05, 20, 25)).toBeCloseTo((1.04 + 1.05) / 2, 6);
  });
});

describe('color Morey', () => {
  it('MCU 10 → SRM ≈ 7.2', () => {
    // 10 lb·°L/gal: 1 lb de 10 °L en 1 galón
    expect(srmMorey([grain(0.453592, 37, 10)], 3.78541)).toBeCloseTo(7.24, 1);
  });
});

describe('levadura', () => {
  it('ale 20 L a 1.050: 0.75 × 20 000 mL × 12.4 °P ≈ 186 mil millones', () => {
    const r = yeastPitch(
      { name: 'y', kind: 'ale', form: 'dry', attenuation: 75, amount: 11.5, cellsPerUnitBillion: 15, viability: 100 },
      1.05, 20,
    );
    expect(r.rate).toBe(0.75);
    expect(r.cellsNeededB).toBeCloseTo(186, -1);
    expect(r.cellsPitchedB).toBeCloseTo(172.5, 1);
  });
  it('lager usa tasa doble', () => {
    const r = yeastPitch(
      { name: 'y', kind: 'lager', form: 'liquid', attenuation: 75, amount: 1, cellsPerUnitBillion: 100, viability: 80 },
      1.048, 20,
    );
    expect(r.rate).toBe(1.5);
    expect(r.cellsPitchedB).toBeCloseTo(80, 6);
  });
});

describe('receta completa y BJCP', () => {
  it('la receta de ejemplo cae dentro de American Pale Ale (18B)', () => {
    const r = sampleRecipe();
    const s = computeRecipe(r);
    const style = findStyle('18B')!;
    expect(rangeStatus(s.og, style.og)).toBe('ok');
    expect(rangeStatus(s.fg, style.fg)).toBe('ok');
    expect(rangeStatus(s.abv, style.abv)).toBe('ok');
    expect(rangeStatus(s.ibu, style.ibu)).toBe('ok');
    expect(rangeStatus(s.srm, style.srm)).toBe('ok');
  });
  it('rangeStatus', () => {
    expect(rangeStatus(1.04, [1.045, 1.06])).toBe('low');
    expect(rangeStatus(1.07, [1.045, 1.06])).toBe('high');
    expect(rangeStatus(5, null)).toBe('n/a');
  });
});

describe('escalado', () => {
  it('escalar de 20 a 40 L conserva OG, IBU y SRM (pre-hervor a mano: se escala igual)', () => {
    const r = { ...sampleRecipe(), volumes: undefined };
    const a = computeRecipe(r);
    const b = computeRecipe(scaleRecipe(r, 40));
    expect(b.og).toBeCloseTo(a.og, 3);
    expect(b.ibu).toBeCloseTo(a.ibu, 0);
    expect(b.srm).toBeCloseTo(a.srm, 1);
  });
  it('cambiar la eficiencia ajusta los granos para conservar la OG', () => {
    const r = sampleRecipe();
    const scaled = scaleRecipe(r, 20, 60);
    expect(scaled.fermentables[0].amountKg).toBeCloseTo(4.2 * 72 / 60, 2);
    expect(computeRecipe(scaled).og).toBeCloseTo(computeRecipe(r).og, 3);
  });
});
