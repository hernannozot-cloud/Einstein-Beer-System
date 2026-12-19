// Catálogo inicial de levaduras con valores TÍPICOS de referencia (maltas en malts.ts, lúpulos en
// hops.ts). Cada productor publica los suyos en su ficha técnica: edítalos si tu lote es distinto.
import type { Yeast } from '../lib/types';

export type YeastTemplate = Omit<Yeast, 'amount' | 'viability' | 'pitchRateOverride'>;

export const YEASTS: YeastTemplate[] = [
  { name: 'SafAle US-05', kind: 'ale', form: 'dry', attenuation: 78, cellsPerUnitBillion: 15 },
  { name: 'SafAle S-04', kind: 'ale', form: 'dry', attenuation: 75, cellsPerUnitBillion: 15 },
  { name: 'Lallemand Nottingham', kind: 'ale', form: 'dry', attenuation: 78, cellsPerUnitBillion: 15 },
  { name: 'SafLager W-34/70', kind: 'lager', form: 'dry', attenuation: 82, cellsPerUnitBillion: 15 },
  { name: 'Wyeast 1056 American Ale', kind: 'ale', form: 'liquid', attenuation: 75, cellsPerUnitBillion: 100 },
  { name: 'White Labs WLP001 California Ale', kind: 'ale', form: 'liquid', attenuation: 76, cellsPerUnitBillion: 100 },
  { name: 'Wyeast 2124 Bohemian Lager', kind: 'lager', form: 'liquid', attenuation: 75, cellsPerUnitBillion: 100 },
];
