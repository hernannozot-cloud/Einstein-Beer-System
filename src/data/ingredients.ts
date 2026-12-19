// Catálogo inicial de lúpulos y levaduras con valores TÍPICOS de referencia (las maltas están en
// malts.ts). Cada productor publica los suyos en su ficha técnica: edítalos si tu lote es distinto.
import type { Hop, Yeast } from '../lib/types';

export type HopTemplate = Pick<Hop, 'name' | 'alphaAcid'>;
export type YeastTemplate = Omit<Yeast, 'amount' | 'viability' | 'pitchRateOverride'>;

export const HOPS: HopTemplate[] = [
  { name: 'Amarillo', alphaAcid: 9 },
  { name: 'Cascade', alphaAcid: 5.5 },
  { name: 'Centennial', alphaAcid: 10 },
  { name: 'Chinook', alphaAcid: 13 },
  { name: 'Citra', alphaAcid: 12 },
  { name: 'Columbus (CTZ)', alphaAcid: 15 },
  { name: 'East Kent Goldings', alphaAcid: 5 },
  { name: 'Fuggle', alphaAcid: 4.5 },
  { name: 'Hallertau Mittelfrüh', alphaAcid: 4 },
  { name: 'Magnum', alphaAcid: 13 },
  { name: 'Mosaic', alphaAcid: 12 },
  { name: 'Saaz', alphaAcid: 3.5 },
  { name: 'Simcoe', alphaAcid: 13 },
];

export const YEASTS: YeastTemplate[] = [
  { name: 'SafAle US-05', kind: 'ale', form: 'dry', attenuation: 78, cellsPerUnitBillion: 15 },
  { name: 'SafAle S-04', kind: 'ale', form: 'dry', attenuation: 75, cellsPerUnitBillion: 15 },
  { name: 'Lallemand Nottingham', kind: 'ale', form: 'dry', attenuation: 78, cellsPerUnitBillion: 15 },
  { name: 'SafLager W-34/70', kind: 'lager', form: 'dry', attenuation: 82, cellsPerUnitBillion: 15 },
  { name: 'Wyeast 1056 American Ale', kind: 'ale', form: 'liquid', attenuation: 75, cellsPerUnitBillion: 100 },
  { name: 'White Labs WLP001 California Ale', kind: 'ale', form: 'liquid', attenuation: 76, cellsPerUnitBillion: 100 },
  { name: 'Wyeast 2124 Bohemian Lager', kind: 'lager', form: 'liquid', attenuation: 75, cellsPerUnitBillion: 100 },
];
