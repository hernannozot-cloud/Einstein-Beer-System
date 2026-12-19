// Catálogo base de maltas.
//
// IMPORTANTE: son valores TÍPICOS y APROXIMADOS tomados de los rangos que publican las malterías en
// sus fichas técnicas (color al centro del rango). Cada lote trae su propia hoja de análisis:
// cuando compres un costal, corrige aquí color, extracto, humedad y poder diastásico.
// Donde la maltería no publica un dato se usa el típico de su tipo (ver DEFAULTS).
// Los precios solo vienen en las maltas genéricas y son EJEMPLOS en pesos mexicanos.
import type { Malt, MaltCategory } from '../lib/types';

/** Extracto FGDB (%) y humedad (%) típicos por tipo, cuando la ficha no se cargó. */
const DEFAULTS: Record<MaltCategory, [extract: number, moisture: number]> = {
  base: [81, 4.5],
  wheat: [83, 5],
  kilned: [78, 3.5],
  caramel: [75, 5.5],
  roasted: [68, 4.5],
  acid: [76, 6],
  smoked: [80, 5],
  adjunct: [75, 9],
  extract: [97, 2],
  sugar: [100, 0],
};

type Row = [
  maltster: string, origin: string, name: string, category: MaltCategory, lovibond: number,
  diastaticLintner: number, maxUsePct: number, extractPct?: number, moisturePct?: number, pricePerKg?: number,
];

const ROWS: Row[] = [
  // Genéricas (los nombres coinciden con la lista de precios del costeo)
  ['Genérica', '', 'Malta Pilsner', 'base', 1.6, 110, 100, , , 45],
  ['Genérica', '', 'Malta Pale Ale (2 hileras)', 'base', 2.5, 120, 100, , 4, 48],
  ['Genérica', '', 'Maris Otter', 'base', 3, 60, 100, 81.5, 3.5, 75],
  ['Genérica', '', 'Malta Viena', 'base', 3.5, 90, 100, 80, 4, 55],
  ['Genérica', '', 'Malta Munich', 'base', 9, 40, 100, 80, 4, 55],
  ['Genérica', '', 'Malta de Trigo', 'wheat', 2, 120, 60, , , 55],
  ['Genérica', '', 'Carapils / Dextrina', 'caramel', 1.5, 0, 10, , , 70],
  ['Genérica', '', 'Caramelo 40L', 'caramel', 40, 0, 20, , , 70],
  ['Genérica', '', 'Caramelo 60L', 'caramel', 60, 0, 15, , , 70],
  ['Genérica', '', 'Caramelo 120L', 'caramel', 120, 0, 10, 72, , 75],
  ['Genérica', '', 'Malta Chocolate', 'roasted', 350, 0, 10, 65, , 85],
  ['Genérica', '', 'Cebada Tostada', 'roasted', 300, 0, 10, 60, , 85],
  ['Genérica', '', 'Malta Black Patent', 'roasted', 500, 0, 5, 58, , 85],
  ['Genérica', '', 'Avena en hojuelas', 'adjunct', 1, 0, 30, 70, , 50],
  ['Genérica', '', 'Extracto seco claro (DME)', 'extract', 4, 0, 100, , , 250],
  ['Genérica', '', 'Extracto líquido claro (LME)', 'extract', 4, 0, 100, , 20, 180],
  ['Genérica', '', 'Azúcar de mesa (sacarosa)', 'sugar', 0, 0, 20, , , 30],

  // Weyermann (Alemania)
  ['Weyermann', 'Alemania', 'Weyermann Pilsner', 'base', 1.8, 75, 100],
  ['Weyermann', 'Alemania', 'Weyermann Pale Ale', 'base', 2.8, 70, 100],
  ['Weyermann', 'Alemania', 'Weyermann Vienna', 'base', 3.3, 65, 100],
  ['Weyermann', 'Alemania', 'Weyermann Munich Tipo I', 'base', 6, 45, 100],
  ['Weyermann', 'Alemania', 'Weyermann Munich Tipo II', 'base', 8.5, 35, 100],
  ['Weyermann', 'Alemania', 'Weyermann Trigo Claro (Pale Wheat)', 'wheat', 2, 75, 80, 83],
  ['Weyermann', 'Alemania', 'Weyermann Trigo Oscuro (Dark Wheat)', 'wheat', 7, 40, 50],
  ['Weyermann', 'Alemania', 'Weyermann Centeno (Rye)', 'wheat', 3, 60, 50],
  ['Weyermann', 'Alemania', 'Weyermann Carapils', 'caramel', 1.7, 0, 40, 76],
  ['Weyermann', 'Alemania', 'Weyermann Carahell', 'caramel', 10, 0, 30],
  ['Weyermann', 'Alemania', 'Weyermann Carared', 'caramel', 20, 0, 25],
  ['Weyermann', 'Alemania', 'Weyermann Caraamber', 'caramel', 27, 0, 20],
  ['Weyermann', 'Alemania', 'Weyermann Caramunich Tipo I', 'caramel', 34, 0, 10],
  ['Weyermann', 'Alemania', 'Weyermann Caramunich Tipo II', 'caramel', 46, 0, 10],
  ['Weyermann', 'Alemania', 'Weyermann Caramunich Tipo III', 'caramel', 57, 0, 5],
  ['Weyermann', 'Alemania', 'Weyermann Carawheat', 'caramel', 46, 0, 15],
  ['Weyermann', 'Alemania', 'Weyermann Caraaroma', 'caramel', 130, 0, 15],
  ['Weyermann', 'Alemania', 'Weyermann Melanoidin', 'kilned', 27, 0, 20],
  ['Weyermann', 'Alemania', 'Weyermann Abbey', 'kilned', 17, 0, 50],
  ['Weyermann', 'Alemania', 'Weyermann Acidulada', 'acid', 2, 0, 10],
  ['Weyermann', 'Alemania', 'Weyermann Ahumada (Beech Smoked)', 'smoked', 2.5, 70, 100],
  ['Weyermann', 'Alemania', 'Weyermann Carafa Special I', 'roasted', 340, 0, 5],
  ['Weyermann', 'Alemania', 'Weyermann Carafa Special II', 'roasted', 430, 0, 5],
  ['Weyermann', 'Alemania', 'Weyermann Carafa Special III', 'roasted', 525, 0, 5],
  ['Weyermann', 'Alemania', 'Weyermann Trigo Chocolate', 'roasted', 340, 0, 5],
  ['Weyermann', 'Alemania', 'Weyermann Cebada Tostada', 'roasted', 450, 0, 5],

  // Castle Malting / Château (Bélgica)
  ['Castle Malting (Château)', 'Bélgica', 'Château Pilsen 2RS', 'base', 1.7, 90, 100],
  ['Castle Malting (Château)', 'Bélgica', 'Château Pale Ale', 'base', 3, 80, 100],
  ['Castle Malting (Château)', 'Bélgica', 'Château Vienna', 'base', 2.7, 70, 100],
  ['Castle Malting (Château)', 'Bélgica', 'Château Munich Light', 'base', 6, 45, 100],
  ['Castle Malting (Château)', 'Bélgica', 'Château Munich', 'base', 9, 35, 100],
  ['Castle Malting (Château)', 'Bélgica', 'Château Wheat Blanc', 'wheat', 1.7, 80, 60],
  ['Castle Malting (Château)', 'Bélgica', 'Château Biscuit', 'kilned', 22, 0, 25],
  ['Castle Malting (Château)', 'Bélgica', 'Château Melano', 'kilned', 30, 0, 20],
  ['Castle Malting (Château)', 'Bélgica', 'Château Cara Clair', 'caramel', 2.5, 0, 20],
  ['Castle Malting (Château)', 'Bélgica', 'Château Cara Blond', 'caramel', 8, 0, 20],
  ['Castle Malting (Château)', 'Bélgica', 'Château Cara Ruby', 'caramel', 20, 0, 20],
  ['Castle Malting (Château)', 'Bélgica', 'Château Cara Gold', 'caramel', 45, 0, 15],
  ['Castle Malting (Château)', 'Bélgica', 'Château Arôme', 'kilned', 100, 0, 10],
  ['Castle Malting (Château)', 'Bélgica', 'Château Special B', 'caramel', 113, 0, 10],
  ['Castle Malting (Château)', 'Bélgica', 'Château Acid', 'acid', 1.5, 0, 10],
  ['Castle Malting (Château)', 'Bélgica', 'Château Chocolat', 'roasted', 340, 0, 10],
  ['Castle Malting (Château)', 'Bélgica', 'Château Black', 'roasted', 500, 0, 5],

  // Briess (EE.UU.)
  ['Briess', 'EE.UU.', 'Briess Pilsen', 'base', 1.2, 140, 100],
  ['Briess', 'EE.UU.', 'Briess 2-Row Brewers Malt', 'base', 1.8, 140, 100],
  ['Briess', 'EE.UU.', 'Briess Pale Ale', 'base', 3.5, 85, 100],
  ['Briess', 'EE.UU.', 'Briess Bonlander Munich 10L', 'base', 10, 40, 100],
  ['Briess', 'EE.UU.', 'Briess Aromatic Munich 20L', 'kilned', 20, 20, 50],
  ['Briess', 'EE.UU.', 'Briess Victory', 'kilned', 28, 0, 25],
  ['Briess', 'EE.UU.', 'Briess Special Roast', 'kilned', 50, 0, 15],
  ['Briess', 'EE.UU.', 'Briess Trigo Blanco (White Wheat)', 'wheat', 2.3, 160, 60],
  ['Briess', 'EE.UU.', 'Briess Carapils', 'caramel', 1.5, 0, 5],
  ['Briess', 'EE.UU.', 'Briess Caramel 10L', 'caramel', 10, 0, 25],
  ['Briess', 'EE.UU.', 'Briess Caramel 20L', 'caramel', 20, 0, 20],
  ['Briess', 'EE.UU.', 'Briess Caramel 40L', 'caramel', 40, 0, 15],
  ['Briess', 'EE.UU.', 'Briess Caramel 60L', 'caramel', 60, 0, 15],
  ['Briess', 'EE.UU.', 'Briess Caramel 80L', 'caramel', 80, 0, 10],
  ['Briess', 'EE.UU.', 'Briess Caramel 120L', 'caramel', 120, 0, 10],
  ['Briess', 'EE.UU.', 'Briess Extra Special Malt', 'caramel', 130, 0, 10],
  ['Briess', 'EE.UU.', 'Briess Ahumada Cherrywood', 'smoked', 5, 60, 100],
  ['Briess', 'EE.UU.', 'Briess Chocolate', 'roasted', 350, 0, 10],
  ['Briess', 'EE.UU.', 'Briess Black Malt', 'roasted', 500, 0, 5],
  ['Briess', 'EE.UU.', 'Briess Cebada Tostada', 'roasted', 300, 0, 10],
  ['Briess', 'EE.UU.', 'Briess Midnight Wheat', 'roasted', 550, 0, 5],
  ['Briess', 'EE.UU.', 'Briess Hojuelas de Maíz Amarillo', 'adjunct', 0.5, 0, 40, 80],
  ['Briess', 'EE.UU.', 'Briess Hojuelas de Arroz', 'adjunct', 1, 0, 40, 82],

  // BestMalz (Alemania)
  ['BestMalz', 'Alemania', 'Best Pilsen', 'base', 1.8, 80, 100],
  ['BestMalz', 'Alemania', 'Best Heidelberg', 'base', 1.3, 80, 100],
  ['BestMalz', 'Alemania', 'Best Pale Ale', 'base', 2.7, 70, 100],
  ['BestMalz', 'Alemania', 'Best Vienna', 'base', 3.3, 65, 100],
  ['BestMalz', 'Alemania', 'Best Munich', 'base', 6.5, 45, 100],
  ['BestMalz', 'Alemania', 'Best Red X', 'kilned', 12, 30, 100],
  ['BestMalz', 'Alemania', 'Best Trigo Claro', 'wheat', 2, 75, 80],
  ['BestMalz', 'Alemania', 'Best Caramel Pils', 'caramel', 2.5, 0, 20],
  ['BestMalz', 'Alemania', 'Best Caramel Hell', 'caramel', 10, 0, 20],
  ['BestMalz', 'Alemania', 'Best Caramel Munich II', 'caramel', 47, 0, 10],
  ['BestMalz', 'Alemania', 'Best Acidulada', 'acid', 2, 0, 10],
  ['BestMalz', 'Alemania', 'Best Ahumada', 'smoked', 2.5, 70, 100],
  ['BestMalz', 'Alemania', 'Best Chocolate', 'roasted', 400, 0, 5],

  // Viking Malt (Finlandia)
  ['Viking Malt', 'Finlandia', 'Viking Pilsner', 'base', 1.6, 80, 100],
  ['Viking Malt', 'Finlandia', 'Viking Pale Ale', 'base', 2.7, 70, 100],
  ['Viking Malt', 'Finlandia', 'Viking Vienna', 'base', 3.6, 60, 100],
  ['Viking Malt', 'Finlandia', 'Viking Munich Light', 'base', 7, 40, 100],
  ['Viking Malt', 'Finlandia', 'Viking Caramel 50', 'caramel', 19.5, 0, 20],
  ['Viking Malt', 'Finlandia', 'Viking Caramel 150', 'caramel', 57, 0, 10],

  // Crisp (Inglaterra)
  ['Crisp', 'Inglaterra', 'Crisp Maris Otter', 'base', 3, 60, 100, 82, 3.5],
  ['Crisp', 'Inglaterra', 'Crisp Best Ale', 'base', 3, 60, 100],
  ['Crisp', 'Inglaterra', 'Crisp Amber', 'kilned', 27, 0, 20],
  ['Crisp', 'Inglaterra', 'Crisp Brown', 'kilned', 65, 0, 10],
  ['Crisp', 'Inglaterra', 'Crisp Crystal Light 45L', 'caramel', 45, 0, 15],
  ['Crisp', 'Inglaterra', 'Crisp Crystal 77L', 'caramel', 77, 0, 10],
  ['Crisp', 'Inglaterra', 'Crisp Pale Chocolate', 'roasted', 225, 0, 10],
  ['Crisp', 'Inglaterra', 'Crisp Chocolate', 'roasted', 420, 0, 8],
  ['Crisp', 'Inglaterra', 'Crisp Black Malt', 'roasted', 600, 0, 5],
  ['Crisp', 'Inglaterra', 'Crisp Cebada Tostada', 'roasted', 600, 0, 8],

  // Simpsons (Inglaterra)
  ['Simpsons', 'Inglaterra', 'Simpsons Golden Promise', 'base', 2.5, 60, 100],
  ['Simpsons', 'Inglaterra', 'Simpsons Maris Otter', 'base', 3, 60, 100],
  ['Simpsons', 'Inglaterra', 'Simpsons Crystal Medium', 'caramel', 55, 0, 15],
  ['Simpsons', 'Inglaterra', 'Simpsons Crystal Dark', 'caramel', 80, 0, 10],
  ['Simpsons', 'Inglaterra', 'Simpsons Double Roasted Crystal', 'caramel', 120, 0, 10],
  ['Simpsons', 'Inglaterra', 'Simpsons Chocolate', 'roasted', 430, 0, 8],
  ['Simpsons', 'Inglaterra', 'Simpsons Black Malt', 'roasted', 550, 0, 5],
  ['Simpsons', 'Inglaterra', 'Simpsons Cebada Tostada', 'roasted', 550, 0, 8],

  // Dingemans (Bélgica)
  ['Dingemans', 'Bélgica', 'Dingemans Pilsen', 'base', 1.6, 90, 100],
  ['Dingemans', 'Bélgica', 'Dingemans Pale', 'base', 3.5, 75, 100],
  ['Dingemans', 'Bélgica', 'Dingemans Aromatic', 'kilned', 20, 10, 20],
  ['Dingemans', 'Bélgica', 'Dingemans Biscuit', 'kilned', 23, 0, 15],
  ['Dingemans', 'Bélgica', 'Dingemans Cara 8', 'caramel', 8, 0, 20],
  ['Dingemans', 'Bélgica', 'Dingemans Cara 20', 'caramel', 20, 0, 20],
  ['Dingemans', 'Bélgica', 'Dingemans Cara 45', 'caramel', 45, 0, 15],
  ['Dingemans', 'Bélgica', 'Dingemans Special B', 'caramel', 147, 0, 10],

  // Rahr (EE.UU.)
  ['Rahr', 'EE.UU.', 'Rahr 2-Row', 'base', 1.8, 140, 100],
  ['Rahr', 'EE.UU.', 'Rahr Premium Pilsner', 'base', 1.6, 120, 100],
  ['Rahr', 'EE.UU.', 'Rahr Pale Ale', 'base', 3.5, 90, 100],
  ['Rahr', 'EE.UU.', 'Rahr Trigo Blanco', 'wheat', 2.5, 140, 60],

  // Gladfield (Nueva Zelanda)
  ['Gladfield', 'Nueva Zelanda', 'Gladfield Pilsner', 'base', 1.8, 100, 100],
  ['Gladfield', 'Nueva Zelanda', 'Gladfield Ale', 'base', 2.7, 80, 100],
  ['Gladfield', 'Nueva Zelanda', 'Gladfield Vienna', 'base', 3.8, 60, 100],
  ['Gladfield', 'Nueva Zelanda', 'Gladfield Munich', 'base', 7.5, 40, 100],

  // Malteurop (Francia / global)
  ['Malteurop', 'Francia', 'Malteurop Pilsen', 'base', 1.8, 90, 100],
  ['Malteurop', 'Francia', 'Malteurop Pale Ale', 'base', 3, 75, 100],

  // Avangard (Alemania)
  ['Avangard', 'Alemania', 'Avangard Pilsner', 'base', 1.8, 80, 100],
  ['Avangard', 'Alemania', 'Avangard Pale Ale', 'base', 2.7, 70, 100],
  ['Avangard', 'Alemania', 'Avangard Vienna', 'base', 3.5, 65, 100],
  ['Avangard', 'Alemania', 'Avangard Munich Dark', 'base', 9, 35, 100],
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const SEED_NOTE = 'Valores típicos aproximados de catálogo. Corrígelos con la hoja de análisis de tu lote.';

/** Catálogo base. Los ids son fijos para que las recetas sigan encontrando su malta. */
export function defaultMalts(): Malt[] {
  return ROWS.map(([maltster, origin, name, category, lovibond, diastaticLintner, maxUsePct, extractPct, moisturePct, pricePerKg]) => ({
    id: `base-${slug(name)}`,
    name, maltster, origin, category,
    colorLovibond: lovibond,
    extractPct: extractPct ?? DEFAULTS[category][0],
    moisturePct: moisturePct ?? DEFAULTS[category][1],
    diastaticLintner, maxUsePct,
    pricePerKg: pricePerKg ?? 0,
    stockKg: 0,
    notes: maltster === 'Genérica' ? 'Valores genéricos de referencia.' : SEED_NOTE,
  }));
}
