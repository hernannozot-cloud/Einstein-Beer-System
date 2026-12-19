// Catálogo de maltas del usuario: conversiones y chequeos que usa la receta.
import type { Fermentable, FermentableType, Malt, MaltCategory } from './types';
import { newId } from './id';

export const MALT_CATEGORY_LABELS: Record<MaltCategory, string> = {
  base: 'Base (Pilsner, Pale, Viena, Munich)',
  wheat: 'Trigo y otros cereales malteados',
  kilned: 'Especialidad de horno (biscuit, ámbar, melanoidina, aromática)',
  caramel: 'Caramelo / cristal',
  roasted: 'Tostada (chocolate, negra, cebada tostada)',
  acid: 'Ácida (acidulada)',
  smoked: 'Ahumada',
  adjunct: 'Adjunto sin maltear (hojuelas de avena, maíz, arroz…)',
  extract: 'Extracto de malta',
  sugar: 'Azúcar / jarabe',
};

/** Etiqueta corta para tablas. */
export const MALT_CATEGORY_SHORT: Record<MaltCategory, string> = {
  base: 'Base', wheat: 'Trigo / cereal', kilned: 'Especial de horno', caramel: 'Caramelo', roasted: 'Tostada',
  acid: 'Ácida', smoked: 'Ahumada', adjunct: 'Adjunto', extract: 'Extracto', sugar: 'Azúcar',
};

/** Malterías sugeridas en el campo "Maltería". Puedes escribir cualquier otra. */
export const KNOWN_MALTSTERS = [
  'Weyermann', 'Castle Malting (Château)', 'Briess', 'BestMalz', 'Viking Malt', 'Crisp', 'Simpsons',
  'Dingemans', 'Rahr', 'Gladfield', 'Malteurop', 'Avangard', 'Muntons', 'Thomas Fawcett', 'Swaen',
  'Bairds', 'Great Western Malting', 'Canada Malting', 'Patagonia Malt', 'Cargill', 'Genérica',
];

/** Puntos de densidad de la sacarosa pura: 1 lb en 1 gal da 1.046214. */
const SUCROSE_PPG = 46.214;

/**
 * PPG "tal cual" (con su humedad) a partir del extracto en base seca, molienda fina (FGDB).
 * Supuesto: no se resta la diferencia molienda fina / gruesa (≈1.5 %); eso queda dentro de tu eficiencia.
 */
export function maltPpg(m: Pick<Malt, 'extractPct' | 'moisturePct'>): number {
  return SUCROSE_PPG * (m.extractPct / 100) * (1 - m.moisturePct / 100);
}

/** Lovibond → SRM (conversión ASBC habitual; en maltas muy oscuras SRM ≈ °L). */
export function lovibondToSrm(l: number): number {
  if (l <= 0) return 0;
  return Math.max(0, 1.3546 * l - 0.76);
}

export function lovibondToEbc(l: number): number {
  return lovibondToSrm(l) * 1.97;
}

/** EBC → Lovibond, para cargar fichas europeas que dan el color en EBC. */
export function ebcToLovibond(ebc: number): number {
  if (ebc <= 0) return 0;
  return (ebc / 1.97 + 0.76) / 1.3546;
}

/** °Lintner → °Windisch-Kolbach (unidad europea que publican muchas malterías). */
export function lintnerToWk(l: number): number {
  return Math.max(0, 3.5 * l - 16);
}

export function fermentableTypeOf(c: MaltCategory): FermentableType {
  if (c === 'adjunct' || c === 'extract' || c === 'sugar') return c;
  return 'grain';
}

/** Copia una malta del catálogo a la receta. La receta guarda sus propios valores. */
export function maltToFermentable(m: Malt, amountKg = 1): Fermentable {
  return {
    id: newId(),
    maltId: m.id,
    name: m.name,
    type: fermentableTypeOf(m.category),
    amountKg,
    ppg: Math.round(maltPpg(m) * 10) / 10,
    colorLovibond: m.colorLovibond,
  };
}

/** Busca la malta del catálogo de un fermentable: por id y, si no tiene, por nombre exacto. */
export function findMalt(f: Fermentable, catalog: Malt[]): Malt | undefined {
  return (f.maltId && catalog.find((m) => m.id === f.maltId)) || catalog.find((m) => m.name === f.name);
}

export interface MaltCheck {
  /** Poder diastásico promedio de lo que se macera, en °Lintner. null = sin datos. */
  diastaticLintner: number | null;
  /** Nombres de maltas maceradas sin datos de poder diastásico (no están en el catálogo). */
  unknownDp: string[];
  overMaxUse: { name: string; pct: number; maxPct: number }[];
  shortStock: { name: string; needKg: number; haveKg: number }[];
  /** Costo de las maltas que tienen precio en el catálogo. */
  cost: number;
  unpriced: string[];
}

/**
 * Supuesto: con un promedio menor a 35 °Lintner el macerado puede no convertir del todo.
 * Referencia habitual: 30–40 °L; las maltas base modernas tienen 50–140 °L.
 */
export const MIN_DIASTATIC_LINTNER = 35;

export function checkMalts(fermentables: Fermentable[], catalog: Malt[]): MaltCheck {
  const total = fermentables.reduce((s, f) => s + f.amountKg, 0);
  const res: MaltCheck = { diastaticLintner: null, unknownDp: [], overMaxUse: [], shortStock: [], cost: 0, unpriced: [] };

  let dpKg = 0;
  let dpSum = 0;
  // Varias líneas pueden ser la misma malta: se suman para el stock y el % de uso.
  const byMalt = new Map<string, { malt: Malt; kg: number }>();

  for (const f of fermentables) {
    if (f.amountKg <= 0) continue;
    const m = findMalt(f, catalog);
    const mashed = f.type === 'grain' || f.type === 'adjunct';
    if (mashed) {
      if (m) { dpKg += f.amountKg; dpSum += f.amountKg * m.diastaticLintner; }
      else res.unknownDp.push(f.name);
    }
    if (m) {
      const e = byMalt.get(m.id) ?? { malt: m, kg: 0 };
      e.kg += f.amountKg;
      byMalt.set(m.id, e);
      if (m.pricePerKg > 0) res.cost += f.amountKg * m.pricePerKg;
      else res.unpriced.push(f.name);
    } else {
      res.unpriced.push(f.name);
    }
  }

  if (dpKg > 0) res.diastaticLintner = dpSum / dpKg;
  for (const { malt, kg } of byMalt.values()) {
    const pct = total > 0 ? (kg / total) * 100 : 0;
    if (malt.maxUsePct > 0 && pct > malt.maxUsePct + 0.05) res.overMaxUse.push({ name: malt.name, pct, maxPct: malt.maxUsePct });
    // Stock 0 = no llevas inventario de esa malta.
    if (malt.stockKg > 0 && kg > malt.stockKg) res.shortStock.push({ name: malt.name, needKg: kg, haveKg: malt.stockKg });
  }
  return res;
}
