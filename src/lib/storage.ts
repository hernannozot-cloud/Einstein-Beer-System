// Guarda las recetas en el navegador (localStorage). Si hay sesión iniciada, también se sincronizan con la nube.
import type { EquipmentProfile } from './volumes';
import type { Batch } from './batches';
import type { HopVariety, Malt, Recipe, WaterProfile, YeastStrain } from './types';
import { newId } from './id';
import { writeLocal } from './localStore';
import { defaultWater } from './water';
import { applyVolumes, defaultVolumeSettings } from './volumes';
import { defaultMalts } from '../data/malts';
import { defaultHops } from '../data/hops';
import { defaultYeasts } from '../data/yeasts';

const KEY = 'ebs.recipes.v1';

export function loadRecipes(): Recipe[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Recipe[]) : [];
  } catch {
    return [];
  }
}

export function saveRecipes(recipes: Recipe[]): void {
  writeLocal(KEY, recipes);
}

/** Receta de ejemplo: American Pale Ale de 20 L. */
export function sampleRecipe(): Recipe {
  return applyVolumes({
    id: newId(),
    name: 'American Pale Ale de ejemplo',
    styleId: '18B',
    batchSizeL: 20,
    boilSizeL: 25,
    efficiency: 72,
    fermentables: [
      { id: newId(), name: 'Malta Pale Ale (2 hileras)', type: 'grain', amountKg: 4.2, ppg: 37, colorLovibond: 2.5 },
      { id: newId(), name: 'Caramelo 40L', type: 'grain', amountKg: 0.3, ppg: 34, colorLovibond: 40 },
      { id: newId(), name: 'Malta Munich', type: 'grain', amountKg: 0.3, ppg: 35, colorLovibond: 9 },
    ],
    hops: [
      { id: newId(), name: 'Magnum', amountG: 15, alphaAcid: 13, timeMin: 60, use: 'boil', form: 'pellet' },
      { id: newId(), name: 'Cascade', amountG: 30, alphaAcid: 5.5, timeMin: 10, use: 'boil', form: 'pellet' },
      { id: newId(), name: 'Cascade', amountG: 40, alphaAcid: 5.5, timeMin: 0, use: 'dryhop', form: 'pellet' },
    ],
    yeast: {
      yeastId: 'base-fermentis-us-05', name: 'SafAle US-05', kind: 'ale', form: 'dry', attenuation: 80, amount: 11.5,
      cellsPerUnitBillion: 15, viability: 100, packSize: 11.5,
    },
    water: {
      ...defaultWater(),
      target: { name: 'Clara y amarga (Pale Ale / IPA)', ca: 110, mg: 18, na: 16, cl: 50, so4: 275, hco3: 0 },
    },
    notes: '',
    updatedAt: new Date().toISOString(),
    volumes: defaultVolumeSettings(20),
    sample: true,
  });
}

export function blankRecipe(): Recipe {
  return { ...sampleRecipe(), sample: undefined, name: 'Nueva receta', fermentables: [], hops: [], water: defaultWater(), notes: '' };
}

// Perfiles de agua propios del usuario (por ejemplo, el análisis de su agua de la llave).
const WATER_KEY = 'ebs.waterProfiles.v1';

export function loadWaterProfiles(): WaterProfile[] {
  try {
    const raw = localStorage.getItem(WATER_KEY);
    return raw ? (JSON.parse(raw) as WaterProfile[]) : [];
  } catch {
    return [];
  }
}

export function saveWaterProfiles(profiles: WaterProfile[]): void {
  writeLocal(WATER_KEY, profiles);
}

// Catálogo de maltas del usuario. La primera vez se llena con el catálogo base.
const MALTS_KEY = 'ebs.malts.v1';

export function loadMalts(): Malt[] {
  try {
    const raw = localStorage.getItem(MALTS_KEY);
    if (raw) return JSON.parse(raw) as Malt[];
  } catch {
    // Dato corrupto: se vuelve al catálogo base.
  }
  return defaultMalts();
}

/** Maltas del catálogo base que el usuario todavía no tiene (por id). */
export function missingBaseMalts(current: Malt[]): Malt[] {
  const have = new Set(current.map((m) => m.id));
  return defaultMalts().filter((m) => !have.has(m.id));
}

export function saveMalts(malts: Malt[]): void {
  writeLocal(MALTS_KEY, malts);
}

// Catálogo de lúpulos del usuario. La primera vez se llena con el catálogo base.
const HOPS_KEY = 'ebs.hops.v1';

export function loadHops(): HopVariety[] {
  try {
    const raw = localStorage.getItem(HOPS_KEY);
    if (raw) return JSON.parse(raw) as HopVariety[];
  } catch {
    // Dato corrupto: se vuelve al catálogo base.
  }
  return defaultHops();
}

export function missingBaseHops(current: HopVariety[]): HopVariety[] {
  const have = new Set(current.map((v) => v.id));
  return defaultHops().filter((v) => !have.has(v.id));
}

export function saveHops(hops: HopVariety[]): void {
  writeLocal(HOPS_KEY, hops);
}

// Catálogo de levaduras del usuario. La primera vez se llena con el catálogo base.
const YEASTS_KEY = 'ebs.yeasts.v1';

export function loadYeasts(): YeastStrain[] {
  try {
    const raw = localStorage.getItem(YEASTS_KEY);
    if (raw) return JSON.parse(raw) as YeastStrain[];
  } catch {
    // Dato corrupto: se vuelve al catálogo base.
  }
  return defaultYeasts();
}

export function missingBaseYeasts(current: YeastStrain[]): YeastStrain[] {
  const have = new Set(current.map((y) => y.id));
  return defaultYeasts().filter((y) => !have.has(y.id));
}

export function saveYeasts(yeasts: YeastStrain[]): void {
  writeLocal(YEASTS_KEY, yeasts);
}

// Equipos guardados por el usuario (olla, tina, enfriador) para el cálculo de volúmenes.
const EQUIPMENT_KEY = 'ebs.equipment.v1';

export function loadEquipment(): EquipmentProfile[] {
  try {
    const raw = localStorage.getItem(EQUIPMENT_KEY);
    return raw ? (JSON.parse(raw) as EquipmentProfile[]) : [];
  } catch {
    return [];
  }
}

export function saveEquipment(list: EquipmentProfile[]): void {
  writeLocal(EQUIPMENT_KEY, list);
}

// Brewday: lotes producidos.
const BATCHES_KEY = 'ebs.batches.v1';

export function loadBatches(): Batch[] {
  try {
    const raw = localStorage.getItem(BATCHES_KEY);
    return raw ? (JSON.parse(raw) as Batch[]) : [];
  } catch {
    return [];
  }
}

export function saveBatches(list: Batch[]): void {
  writeLocal(BATCHES_KEY, list);
}
