// Catálogo base de variedades de lúpulo.
//
// IMPORTANTE: los rangos de alfa ácidos son TÍPICOS y APROXIMADOS (los que suelen publicar los
// productores y distribuidores). Cada cosecha y cada lote es distinto: el % de alfa que va al cálculo
// es el que viene impreso en tu empaque, y se carga por lote en el catálogo o directo en la receta.
// Los precios solo vienen en las variedades que ya estaban en la lista de precios, y son EJEMPLOS en MXN.
import type { HopPurpose, HopVariety } from '../lib/types';

type Row = [name: string, origin: string, purpose: HopPurpose, alphaMin: number, alphaMax: number, aroma: string, pricePerKg?: number];

const ROWS: Row[] = [
  // EE.UU.
  ['Ahtanum', 'EE.UU.', 'aroma', 5.7, 6.3, 'floral, cítrico, terroso'],
  ['Amarillo', 'EE.UU.', 'dual', 8, 11, 'naranja, toronja, floral', 2200],
  ['Apollo', 'EE.UU.', 'bittering', 15, 19, 'resina, toronja'],
  ['Azacca', 'EE.UU.', 'dual', 14, 16, 'mango, piña, cítrico'],
  ['Bravo', 'EE.UU.', 'bittering', 14, 17, 'frutal, floral'],
  ['Cascade', 'EE.UU.', 'aroma', 4.5, 7, 'toronja, floral, especiado', 1500],
  ['Cashmere', 'EE.UU.', 'aroma', 7.7, 9.1, 'melón, limón, coco'],
  ['Centennial', 'EE.UU.', 'dual', 9.5, 11.5, 'limón, floral, pino', 1800],
  ['Chinook', 'EE.UU.', 'dual', 12, 14, 'pino, toronja, especiado', 1600],
  ['Citra', 'EE.UU.', 'dual', 11, 13, 'maracuyá, lima, mango', 2500],
  ['Cluster', 'EE.UU.', 'dual', 5.5, 8.5, 'floral, especiado, grosella'],
  ['Columbus (CTZ)', 'EE.UU.', 'bittering', 14, 18, 'resina, pimienta, cítrico', 1500],
  ['Comet', 'EE.UU.', 'dual', 9.5, 12, 'toronja, herbal'],
  ['Crystal', 'EE.UU.', 'aroma', 3.5, 5.5, 'floral, especiado, madera'],
  ['Ekuanot', 'EE.UU.', 'dual', 13, 15.5, 'melón, lima, papaya, pimiento verde'],
  ['El Dorado', 'EE.UU.', 'dual', 14, 16, 'pera, sandía, dulce de fruta'],
  ['Eureka', 'EE.UU.', 'bittering', 17, 20, 'grosella negra, menta, resina'],
  ['Galena', 'EE.UU.', 'bittering', 11, 13.5, 'grosella, frutal'],
  ['Glacier', 'EE.UU.', 'dual', 5.5, 7.5, 'durazno, pera, cítrico'],
  ['Horizon', 'EE.UU.', 'bittering', 11, 13, 'floral, especiado'],
  ['Idaho 7', 'EE.UU.', 'dual', 12, 14, 'fruta tropical, pino, té negro'],
  ['Liberty', 'EE.UU.', 'aroma', 3, 5, 'especiado, floral (tipo Hallertau)'],
  ['Loral', 'EE.UU.', 'dual', 11, 13, 'floral, limón, frutos oscuros'],
  ['Magnum (EE.UU.)', 'EE.UU.', 'bittering', 12, 14, 'limpio, leve cítrico'],
  ['Mosaic', 'EE.UU.', 'dual', 11.5, 13.5, 'arándano, mango, pino', 2500],
  ['Mount Hood', 'EE.UU.', 'aroma', 4, 6, 'herbal, especiado (tipo Hallertau)'],
  ['Northern Brewer (EE.UU.)', 'EE.UU.', 'dual', 8, 10, 'menta, pino, madera'],
  ['Nugget', 'EE.UU.', 'bittering', 12, 14.5, 'herbal, especiado'],
  ['Palisade', 'EE.UU.', 'aroma', 5.5, 9.5, 'chabacano, pasto, floral'],
  ['Sabro', 'EE.UU.', 'dual', 12, 16, 'coco, mandarina, fruta tropical'],
  ['Santiam', 'EE.UU.', 'aroma', 5.5, 7, 'floral, especiado, herbal'],
  ['Simcoe', 'EE.UU.', 'dual', 12, 14, 'maracuyá, pino, tierra', 2300],
  ['Sterling', 'EE.UU.', 'aroma', 6, 9, 'especiado, herbal, cítrico'],
  ['Strata', 'EE.UU.', 'dual', 11, 13, 'maracuyá, fresa, cannabis'],
  ['Summit', 'EE.UU.', 'bittering', 16, 18, 'mandarina, toronja, cebolla'],
  ['Talus', 'EE.UU.', 'aroma', 8.7, 9.5, 'toronja rosa, pino, flor seca'],
  ['Vanguard', 'EE.UU.', 'aroma', 4.4, 6, 'herbal, madera (tipo Hallertau)'],
  ['Warrior', 'EE.UU.', 'bittering', 15, 17, 'limpio, resina suave'],
  ['Willamette', 'EE.UU.', 'aroma', 4, 6, 'floral, terroso, especiado'],
  ['Zeus', 'EE.UU.', 'bittering', 14, 16, 'pungente, especiado, resina'],
  // Alemania
  ['Callista', 'Alemania', 'aroma', 2, 5, 'maracuyá, chabacano, frutos rojos'],
  ['Hallertau Blanc', 'Alemania', 'aroma', 9, 12, 'uva blanca, maracuyá, grosella'],
  ['Hallertau Mittelfrüh', 'Alemania', 'aroma', 3, 5.5, 'floral, especiado, herbal', 1800],
  ['Hallertau Tradition', 'Alemania', 'aroma', 5, 7, 'floral, herbal'],
  ['Hersbrucker', 'Alemania', 'aroma', 2, 5, 'floral, frutal, especiado'],
  ['Herkules', 'Alemania', 'bittering', 12, 17, 'especiado, pino, frutos negros'],
  ['Huell Melon', 'Alemania', 'aroma', 6.9, 7.5, 'melón, fresa, chabacano'],
  ['Magnum', 'Alemania', 'bittering', 11, 16, 'limpio, leve frutal', 1400],
  ['Mandarina Bavaria', 'Alemania', 'aroma', 7, 10, 'mandarina, cítrico'],
  ['Merkur', 'Alemania', 'dual', 12, 16, 'terroso, especiado, cítrico'],
  ['Northern Brewer (Alemania)', 'Alemania', 'dual', 6, 10, 'menta, pino'],
  ['Opal', 'Alemania', 'dual', 5, 8, 'pimienta, cítrico, herbal'],
  ['Perle', 'Alemania', 'dual', 4, 9, 'menta, especiado, floral'],
  ['Polaris', 'Alemania', 'bittering', 18, 23, 'menta, hielo, piña'],
  ['Saphir', 'Alemania', 'aroma', 2, 4.5, 'mandarina, floral, especiado'],
  ['Smaragd', 'Alemania', 'aroma', 4, 6, 'frutal, floral, especiado'],
  ['Spalt', 'Alemania', 'aroma', 2.5, 5.5, 'especiado, madera'],
  ['Spalter Select', 'Alemania', 'aroma', 3, 6.5, 'especiado, floral'],
  ['Taurus', 'Alemania', 'bittering', 12, 17, 'chocolate, plátano, especiado'],
  ['Tettnang', 'Alemania', 'aroma', 2.5, 5.5, 'floral, herbal, especiado'],
  // Reino Unido
  ['Admiral', 'Reino Unido', 'bittering', 13, 16, 'naranja, resina, herbal'],
  ['Bramling Cross', 'Reino Unido', 'aroma', 5, 7.8, 'grosella negra, limón, especiado'],
  ['Challenger', 'Reino Unido', 'dual', 6.5, 9, 'cedro, té verde, especiado'],
  ['East Kent Goldings', 'Reino Unido', 'aroma', 4.5, 6.5, 'miel, lavanda, tierra', 1800],
  ['First Gold', 'Reino Unido', 'dual', 6.5, 8.5, 'mandarina, mermelada, especiado'],
  ['Fuggle', 'Reino Unido', 'aroma', 3.5, 5.5, 'madera, menta, tierra', 1600],
  ['Jester', 'Reino Unido', 'aroma', 7, 9, 'toronja, lichi, grosella'],
  ['Northdown', 'Reino Unido', 'dual', 7.5, 9.5, 'cedro, pino, floral'],
  ['Olicana', 'Reino Unido', 'aroma', 6, 8, 'mango, maracuyá, toronja'],
  ['Phoenix', 'Reino Unido', 'dual', 8, 10, 'chocolate, melaza, especiado'],
  ['Pilgrim', 'Reino Unido', 'dual', 9, 12, 'limón, pera, especiado'],
  ['Progress', 'Reino Unido', 'aroma', 5, 7, 'menta, hierba, floral'],
  ['Target', 'Reino Unido', 'bittering', 9.5, 12.5, 'salvia, especiado, cítrico'],
  // República Checa
  ['Saaz', 'República Checa', 'aroma', 2.5, 4.5, 'especiado, terroso, herbal', 1700],
  ['Agnus', 'República Checa', 'bittering', 9, 14, 'especiado, herbal'],
  ['Kazbek', 'República Checa', 'aroma', 5, 8, 'limón, especiado'],
  ['Premiant', 'República Checa', 'dual', 7, 10, 'floral, especiado suave'],
  ['Sládek', 'República Checa', 'aroma', 4.5, 8.5, 'frutal, floral'],
  // Eslovenia
  ['Styrian Golding (Savinjski)', 'Eslovenia', 'aroma', 2.8, 6, 'terroso, floral, limón'],
  ['Styrian Aurora', 'Eslovenia', 'dual', 7, 9, 'floral, pino'],
  ['Styrian Bobek', 'Eslovenia', 'aroma', 3.5, 7, 'pino, floral, limón'],
  ['Styrian Celeia', 'Eslovenia', 'aroma', 3, 6, 'floral, limón'],
  ['Styrian Wolf', 'Eslovenia', 'dual', 10, 18, 'mango, maracuyá, violeta'],
  // Francia y Polonia
  ['Strisselspalt', 'Francia', 'aroma', 1.5, 4, 'floral, especiado, cítrico suave'],
  ['Lublin (Lubelski)', 'Polonia', 'aroma', 3, 5, 'floral, magnolia, lavanda'],
  ['Marynka', 'Polonia', 'dual', 9, 12, 'terroso, herbal, toronja'],
  // Nueva Zelanda
  ['Green Bullet', 'Nueva Zelanda', 'bittering', 11, 14, 'uva pasa, pino, especiado'],
  ['Motueka', 'Nueva Zelanda', 'aroma', 6.5, 7.5, 'lima, limón, fruta tropical'],
  ['Moutere', 'Nueva Zelanda', 'dual', 17, 20, 'toronja, maracuyá, pino'],
  ['Nectaron', 'Nueva Zelanda', 'dual', 10.5, 12.5, 'piña, durazno, maracuyá'],
  ['Nelson Sauvin', 'Nueva Zelanda', 'dual', 12, 13, 'uva blanca (sauvignon blanc), grosella'],
  ['Pacific Gem', 'Nueva Zelanda', 'bittering', 13, 15, 'zarzamora, roble'],
  ['Pacific Jade', 'Nueva Zelanda', 'bittering', 12, 14, 'cítrico, pimienta negra'],
  ['Pacifica', 'Nueva Zelanda', 'aroma', 5, 6, 'mermelada de naranja, floral'],
  ['Rakau', 'Nueva Zelanda', 'dual', 10, 11, 'durazno, chabacano, pino'],
  ['Riwaka', 'Nueva Zelanda', 'aroma', 4.5, 6.5, 'toronja, maracuyá'],
  ['Southern Cross', 'Nueva Zelanda', 'dual', 11, 14, 'limón, pino, especiado'],
  ['Wai-iti', 'Nueva Zelanda', 'aroma', 2.5, 3.5, 'mandarina, durazno, lima'],
  ['Waimea', 'Nueva Zelanda', 'dual', 16, 19, 'mandarina, pino, toronja'],
  ['Wakatu', 'Nueva Zelanda', 'aroma', 6.5, 8.5, 'floral, lima'],
  // Australia
  ['Ella', 'Australia', 'dual', 13.3, 16.3, 'anís, floral, fruta tropical'],
  ['Enigma', 'Australia', 'dual', 13, 16.5, 'frutos rojos, uva blanca'],
  ['Galaxy', 'Australia', 'dual', 13, 15, 'maracuyá, durazno, cítrico'],
  ['Pride of Ringwood', 'Australia', 'bittering', 7, 10, 'cedro, roble, herbal'],
  ['Summer', 'Australia', 'aroma', 4, 7, 'chabacano, melón'],
  ['Sylva', 'Australia', 'aroma', 4.5, 7, 'floral, especiado (tipo Saaz)'],
  ['Topaz', 'Australia', 'bittering', 15, 18, 'lichi, resina, pasto'],
  ['Vic Secret', 'Australia', 'dual', 14, 17, 'piña, maracuyá, pino'],
  // Otros
  ['Sorachi Ace', 'Japón', 'dual', 11, 16, 'limón, eneldo, coco'],
  ['African Queen', 'Sudáfrica', 'dual', 9.5, 13, 'frutos rojos, chile, frutas de hueso'],
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Catálogo base. Los ids son fijos para que las recetas sigan encontrando su lúpulo. */
export function defaultHops(): HopVariety[] {
  return ROWS.map(([name, origin, purpose, alphaMin, alphaMax, aroma, pricePerKg]) => ({
    id: `base-${slug(name)}`,
    name, origin, purpose, alphaMin, alphaMax, alphaLot: 0, form: 'pellet', aroma,
    pricePerKg: pricePerKg ?? 0, stockG: 0,
    notes: 'Rango de alfa típico aproximado. Carga el % de tu lote.',
  }));
}
