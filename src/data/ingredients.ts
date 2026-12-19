// Catálogo inicial con valores TÍPICOS de referencia. Cada maltería/productor publica
// los suyos en su ficha técnica: edítalos en la receta si tu lote es distinto.
import type { Fermentable, Hop, Yeast } from '../lib/types';

export type FermentableTemplate = Omit<Fermentable, 'id' | 'amountKg'>;
export type HopTemplate = Pick<Hop, 'name' | 'alphaAcid'>;
export type YeastTemplate = Omit<Yeast, 'amount' | 'viability' | 'pitchRateOverride'>;

export const FERMENTABLES: FermentableTemplate[] = [
  { name: 'Malta Pilsner', type: 'grain', ppg: 37, colorLovibond: 1.6 },
  { name: 'Malta Pale Ale (2 hileras)', type: 'grain', ppg: 37, colorLovibond: 2.5 },
  { name: 'Maris Otter', type: 'grain', ppg: 38, colorLovibond: 3 },
  { name: 'Malta Viena', type: 'grain', ppg: 35, colorLovibond: 3.5 },
  { name: 'Malta Munich', type: 'grain', ppg: 35, colorLovibond: 9 },
  { name: 'Malta de Trigo', type: 'grain', ppg: 37, colorLovibond: 2 },
  { name: 'Carapils / Dextrina', type: 'grain', ppg: 33, colorLovibond: 1.5 },
  { name: 'Caramelo 40L', type: 'grain', ppg: 34, colorLovibond: 40 },
  { name: 'Caramelo 60L', type: 'grain', ppg: 34, colorLovibond: 60 },
  { name: 'Caramelo 120L', type: 'grain', ppg: 33, colorLovibond: 120 },
  { name: 'Malta Chocolate', type: 'grain', ppg: 28, colorLovibond: 350 },
  { name: 'Cebada Tostada', type: 'grain', ppg: 25, colorLovibond: 300 },
  { name: 'Malta Black Patent', type: 'grain', ppg: 25, colorLovibond: 500 },
  { name: 'Avena en hojuelas', type: 'adjunct', ppg: 33, colorLovibond: 1 },
  { name: 'Extracto seco claro (DME)', type: 'extract', ppg: 44, colorLovibond: 4 },
  { name: 'Extracto líquido claro (LME)', type: 'extract', ppg: 36, colorLovibond: 4 },
  { name: 'Azúcar de mesa (sacarosa)', type: 'sugar', ppg: 46, colorLovibond: 0 },
];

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
