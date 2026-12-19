// Guarda las recetas en el navegador (localStorage). No necesita servidor ni cuenta.
import type { Recipe } from './types';
import { newId } from './id';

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
  localStorage.setItem(KEY, JSON.stringify(recipes));
}

/** Receta de ejemplo: American Pale Ale de 20 L. */
export function sampleRecipe(): Recipe {
  return {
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
      name: 'SafAle US-05', kind: 'ale', form: 'dry', attenuation: 78, amount: 11.5,
      cellsPerUnitBillion: 15, viability: 100,
    },
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

export function blankRecipe(): Recipe {
  return { ...sampleRecipe(), name: 'Nueva receta', fermentables: [], hops: [], notes: '' };
}
