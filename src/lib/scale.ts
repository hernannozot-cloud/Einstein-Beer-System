import type { Recipe } from './types';
import { newId } from './id';

/**
 * Escala una receta a un nuevo tamaño de lote (y opcionalmente a otra eficiencia).
 * - Todas las cantidades se multiplican por (lote nuevo / lote original), así OG, IBU y SRM se mantienen.
 * - Si cambia la eficiencia, los granos se corrigen por (eficiencia original / nueva) para conservar la OG.
 * - Supuesto: la utilización de lúpulo no cambia con el tamaño del equipo.
 */
export function scaleRecipe(recipe: Recipe, newBatchSizeL: number, newEfficiency = recipe.efficiency): Recipe {
  if (newBatchSizeL <= 0 || recipe.batchSizeL <= 0) throw new Error('El tamaño de lote debe ser mayor a 0');
  const factor = newBatchSizeL / recipe.batchSizeL;
  const effFactor = newEfficiency > 0 ? recipe.efficiency / newEfficiency : 1;
  const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
  return {
    ...recipe,
    id: newId(),
    name: `${recipe.name} (${round(newBatchSizeL, 1)} L)`,
    batchSizeL: newBatchSizeL,
    boilSizeL: round(recipe.boilSizeL * factor, 2),
    efficiency: newEfficiency,
    fermentables: recipe.fermentables.map((f) => ({
      ...f,
      id: newId(),
      amountKg: round(f.amountKg * factor * (f.type === 'grain' || f.type === 'adjunct' ? effFactor : 1), 3),
    })),
    hops: recipe.hops.map((h) => ({ ...h, id: newId(), amountG: round(h.amountG * factor, 1) })),
    yeast: { ...recipe.yeast, amount: round(recipe.yeast.amount * factor, 1) },
    updatedAt: new Date().toISOString(),
  };
}
