import type { Recipe } from './types';
import { newId } from './id';
import { applyVolumes } from './volumes';
import { waterVolumes } from './water';

/**
 * Escala una receta a un nuevo tamaño de lote (y opcionalmente a otra eficiencia).
 * - Todas las cantidades se multiplican por (lote nuevo / lote original), así OG, IBU y SRM se mantienen.
 * - Si cambia la eficiencia, los granos se corrigen por (eficiencia original / nueva) para conservar la OG.
 * - Las sales, el ácido y los volúmenes de agua se escalan igual (misma concentración).
 * - Supuesto: la utilización de lúpulo no cambia con el tamaño del equipo.
 */
export function scaleRecipe(recipe: Recipe, newBatchSizeL: number, newEfficiency = recipe.efficiency): Recipe {
  if (newBatchSizeL <= 0 || recipe.batchSizeL <= 0) throw new Error('El tamaño de lote debe ser mayor a 0');
  const factor = newBatchSizeL / recipe.batchSizeL;
  const effFactor = newEfficiency > 0 ? recipe.efficiency / newEfficiency : 1;
  const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
  const scaled: Recipe = applyVolumes({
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
    water: recipe.water && {
      ...recipe.water,
      // 0 = automático: se deja así para que se recalcule con el nuevo grano.
      mashL: round(recipe.water.mashL * factor, 1),
      spargeL: round(recipe.water.spargeL * factor, 1),
      salts: Object.fromEntries(
        Object.entries(recipe.water.salts).map(([k, g]) => [k, round(g * factor, 2)]),
      ) as unknown as typeof recipe.water.salts,
      lacticMl: round(recipe.water.lacticMl * factor, 1),
    },
    updatedAt: new Date().toISOString(),
  });
  // Con el cálculo de volúmenes activo, el pre-hervor sale del equipo (las pérdidas no crecen con el lote),
  // así que el agua total no cambia en la misma proporción: las sales se ajustan al agua nueva.
  if (recipe.volumes?.mode !== 'calc' || !recipe.water || !scaled.water) return scaled;
  const before = waterVolumes(recipe).totalL;
  const after = waterVolumes(scaled).totalL;
  if (before <= 0 || after <= 0) return scaled;
  const k = after / before;
  return {
    ...scaled,
    water: {
      ...scaled.water,
      salts: Object.fromEntries(
        Object.entries(recipe.water.salts).map(([s, g]) => [s, round(g * k, 2)]),
      ) as unknown as typeof recipe.water.salts,
      lacticMl: round(recipe.water.lacticMl * k, 1),
    },
  };
}
