import { describe, expect, it } from 'vitest';
import { effectiveHopMinutes, hopIbu, resolveWhirlpool, subBoilUtilization, tinsethUtilization } from './calc';
import type { Hop } from './types';

const hop = (use: Hop['use'], timeMin: number): Hop =>
  ({ id: 'h', name: 'h', amountG: 30, alphaAcid: 10, timeMin, use, form: 'leaf' });

describe('whirlpool', () => {
  it('utilización relativa según Hosom/Malowicki', () => {
    expect(subBoilUtilization(100)).toBeCloseTo(1, 2);
    expect(subBoilUtilization(90)).toBeCloseTo(0.49, 2);
    expect(subBoilUtilization(80)).toBeCloseTo(0.23, 2);
    expect(subBoilUtilization(70)).toBeCloseTo(0.10, 2);
    expect(subBoilUtilization(0)).toBe(0);
  });

  it('el whirlpool amarga menos que hervir los mismos minutos', () => {
    const wp = { minutes: 20, tempC: 80 };
    expect(hopIbu(hop('whirlpool', 20), 1.05, 20, wp)).toBeCloseTo(
      tinsethUtilization(1.05, 20 * subBoilUtilization(80)) * 150, 6);
    expect(hopIbu(hop('whirlpool', 20), 1.05, 20, wp)).toBeLessThan(hopIbu(hop('boil', 20), 1.05, 20));
  });

  it('los lúpulos del hervor siguen amargando durante el reposo', () => {
    const wp = { minutes: 30, tempC: 90 };
    expect(effectiveHopMinutes(hop('boil', 60), wp)).toBeCloseTo(60 + 30 * subBoilUtilization(90), 6);
    expect(hopIbu(hop('boil', 0), 1.05, 20, wp)).toBeGreaterThan(0);
    expect(hopIbu(hop('boil', 0), 1.05, 20, { minutes: 0, tempC: 90 })).toBe(0);
  });

  it('el reposo dura al menos la adición de whirlpool más larga; recetas viejas = 0 min a 80 °C', () => {
    expect(resolveWhirlpool({ hops: [hop('whirlpool', 25)] })).toEqual({ minutes: 25, tempC: 80 });
    expect(resolveWhirlpool({ hops: [], whirlpool: { minutes: 10, tempC: 85 } })).toEqual({ minutes: 10, tempC: 85 });
  });
});
