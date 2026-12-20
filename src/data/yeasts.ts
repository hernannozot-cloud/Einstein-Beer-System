// Catálogo base de cepas de levadura.
//
// IMPORTANTE: atenuación, temperatura, floculación y tolerancia al alcohol son valores TÍPICOS y
// APROXIMADOS, tomados de lo que suelen publicar los laboratorios en sus fichas; cambian entre
// lotes y los laboratorios los revisan. Antes de un lote importante revisa la ficha actual.
// Células por unidad (supuestos): seca 15 mil millones/g, líquida 100 mil millones/paquete
// (Imperial 200, Omega 150), slurry espeso 1 mil millones/mL.
// Los precios solo vienen en las cepas que ya estaban en la lista de precios, y son EJEMPLOS en MXN.
import type { Flocculation, YeastForm, YeastKind, YeastStrain } from '../lib/types';

type F = 'L' | 'M' | 'MH' | 'H' | 'VH';
type Row = [
  code: string, name: string, kind: YeastKind, attMin: number, attMax: number,
  tMin: number, tMax: number, floc: F, alcohol: number, price?: number,
];

const FLOC: Record<F, Flocculation> = { L: 'low', M: 'medium', MH: 'medium-high', H: 'high', VH: 'very-high' };

interface Lab { lab: string; form: YeastForm; cells: number; packSize: number; rows: Row[] }

const LABS: Lab[] = [
  {
    lab: 'Fermentis', form: 'dry', cells: 15, packSize: 11.5, rows: [
      ['US-05', 'SafAle US-05', 'ale', 78, 82, 18, 26, 'M', 11, 110],
      ['S-04', 'SafAle S-04', 'ale', 74, 82, 15, 20, 'H', 11, 110],
      ['S-33', 'SafAle S-33', 'ale', 68, 72, 15, 20, 'M', 11],
      ['K-97', 'SafAle K-97', 'ale', 80, 84, 12, 25, 'M', 11],
      ['HA-18', 'SafAle HA-18 (alta densidad)', 'ale', 98, 102, 25, 35, 'M', 18],
      ['WB-06', 'SafAle WB-06', 'wheat', 86, 90, 18, 24, 'L', 11],
      ['T-58', 'SafAle T-58', 'belgian', 72, 78, 15, 24, 'M', 11],
      ['BE-256', 'SafAle BE-256', 'belgian', 82, 86, 15, 25, 'H', 11],
      ['BE-134', 'SafAle BE-134 (Saison, diastaticus)', 'belgian', 89, 93, 18, 28, 'L', 11],
      ['W-34/70', 'SafLager W-34/70', 'lager', 80, 84, 12, 18, 'H', 11, 150],
      ['S-23', 'SafLager S-23', 'lager', 80, 84, 12, 18, 'M', 11],
      ['S-189', 'SafLager S-189', 'lager', 80, 84, 12, 18, 'H', 11],
      ['E-30', 'SafLager E-30', 'lager', 80, 84, 12, 18, 'H', 11],
    ],
  },
  {
    lab: 'Lallemand', form: 'dry', cells: 15, packSize: 11, rows: [
      ['', 'LalBrew Nottingham', 'ale', 78, 84, 10, 22, 'H', 14, 110],
      ['', 'LalBrew Windsor', 'ale', 65, 72, 15, 22, 'L', 12],
      ['', 'LalBrew BRY-97 West Coast', 'ale', 78, 84, 15, 22, 'H', 13],
      ['', 'LalBrew Verdant IPA', 'ale', 75, 82, 18, 23, 'MH', 12],
      ['', 'LalBrew New England', 'ale', 78, 83, 18, 22, 'M', 9],
      ['', 'LalBrew London ESB', 'ale', 65, 72, 18, 22, 'L', 9],
      ['', 'LalBrew Köln', 'ale', 75, 83, 12, 20, 'M', 9],
      ['', 'LalBrew Munich Classic', 'wheat', 76, 83, 17, 22, 'L', 12],
      ['', 'LalBrew Wit', 'wheat', 75, 82, 17, 25, 'L', 12],
      ['', 'LalBrew Abbaye', 'belgian', 77, 83, 17, 25, 'M', 14],
      ['', 'LalBrew Belle Saison', 'belgian', 86, 94, 15, 35, 'L', 15],
      ['', 'LalBrew Farmhouse', 'belgian', 77, 82, 20, 30, 'L', 12],
      ['', 'LalBrew Voss Kveik', 'kveik', 76, 82, 25, 40, 'VH', 12],
      ['', 'LalBrew Diamond Lager', 'lager', 77, 83, 10, 15, 'H', 13],
      ['', 'LalBrew NovaLager', 'lager', 78, 84, 10, 20, 'M', 13],
      ['', 'WildBrew Philly Sour (produce ácido láctico)', 'wild', 82, 86, 20, 25, 'MH', 9],
    ],
  },
  {
    lab: 'White Labs', form: 'liquid', cells: 100, packSize: 1, rows: [
      ['WLP001', 'California Ale', 'ale', 73, 85, 18, 23, 'M', 12, 320],
      ['WLP002', 'English Ale', 'ale', 63, 70, 18, 20, 'VH', 10],
      ['WLP004', 'Irish Ale', 'ale', 69, 74, 18, 20, 'MH', 10],
      ['WLP005', 'British Ale', 'ale', 67, 74, 18, 21, 'H', 10],
      ['WLP007', 'Dry English Ale', 'ale', 70, 80, 18, 21, 'MH', 12],
      ['WLP013', 'London Ale', 'ale', 67, 75, 19, 22, 'M', 10],
      ['WLP023', 'Burton Ale', 'ale', 69, 75, 20, 23, 'M', 10],
      ['WLP028', 'Edinburgh Scottish Ale', 'ale', 70, 75, 18, 21, 'M', 12],
      ['WLP029', 'German Ale / Kölsch', 'ale', 72, 78, 18, 21, 'M', 10],
      ['WLP036', 'Düsseldorf Alt', 'ale', 65, 72, 18, 21, 'M', 10],
      ['WLP051', 'California Ale V', 'ale', 70, 75, 19, 21, 'MH', 10],
      ['WLP066', 'London Fog Ale', 'ale', 75, 82, 18, 22, 'M', 10],
      ['WLP090', 'San Diego Super', 'ale', 76, 83, 18, 20, 'MH', 12],
      ['WLP095', 'Burlington Ale', 'ale', 73, 80, 19, 21, 'M', 10],
      ['WLP300', 'Hefeweizen Ale', 'wheat', 72, 76, 20, 22, 'L', 10],
      ['WLP320', 'American Hefeweizen', 'wheat', 70, 75, 18, 21, 'L', 10],
      ['WLP400', 'Belgian Wit Ale', 'wheat', 74, 78, 19, 23, 'L', 10],
      ['WLP500', 'Monastery Ale', 'belgian', 75, 80, 18, 22, 'M', 15],
      ['WLP530', 'Abbey Ale', 'belgian', 75, 80, 19, 22, 'MH', 12],
      ['WLP550', 'Belgian Ale', 'belgian', 78, 85, 20, 26, 'M', 12],
      ['WLP565', 'Belgian Saison I', 'belgian', 65, 75, 20, 24, 'M', 12],
      ['WLP570', 'Belgian Golden Ale', 'belgian', 73, 78, 20, 24, 'L', 15],
      ['WLP590', 'French Saison', 'belgian', 73, 80, 20, 24, 'M', 12],
      ['WLP518', 'Opshaug Kveik', 'kveik', 75, 82, 25, 35, 'M', 12],
      ['WLP650', 'Brettanomyces bruxellensis', 'wild', 80, 90, 18, 24, 'L', 12],
      ['WLP653', 'Brettanomyces lambicus', 'wild', 80, 90, 18, 24, 'L', 12],
      ['WLP655', 'Belgian Sour Mix I', 'wild', 80, 90, 18, 24, 'L', 12],
      ['WLP715', 'Champagne', 'wine', 75, 80, 21, 24, 'L', 17],
      ['WLP720', 'Sweet Mead / Wine', 'wine', 70, 75, 21, 24, 'L', 15],
      ['WLP775', 'English Cider', 'wine', 80, 90, 20, 24, 'M', 12],
      ['WLP800', 'Pilsner Lager', 'lager', 72, 77, 10, 13, 'MH', 10],
      ['WLP802', 'Czech Budejovice Lager', 'lager', 75, 80, 10, 13, 'M', 10],
      ['WLP820', 'Oktoberfest / Märzen Lager', 'lager', 65, 73, 11, 14, 'M', 10],
      ['WLP830', 'German Lager', 'lager', 74, 79, 10, 13, 'M', 10],
      ['WLP833', 'German Bock Lager', 'lager', 70, 76, 9, 13, 'M', 10],
      ['WLP838', 'Southern German Lager', 'lager', 68, 76, 10, 13, 'MH', 10],
      ['WLP840', 'American Lager', 'lager', 75, 80, 10, 13, 'M', 10],
      ['WLP920', 'Old Bavarian Lager', 'lager', 66, 73, 10, 13, 'M', 10],
      ['WLP940', 'Mexican Lager', 'lager', 70, 78, 10, 13, 'M', 10],
    ],
  },
  {
    lab: 'Wyeast', form: 'liquid', cells: 100, packSize: 1, rows: [
      ['1007', 'German Ale', 'ale', 73, 77, 13, 20, 'L', 11],
      ['1028', 'London Ale', 'ale', 73, 77, 15, 22, 'M', 11],
      ['1056', 'American Ale', 'ale', 73, 77, 15, 22, 'M', 11, 320],
      ['1084', 'Irish Ale', 'ale', 71, 75, 16, 22, 'M', 12],
      ['1098', 'British Ale', 'ale', 73, 75, 18, 22, 'M', 10],
      ['1272', 'American Ale II', 'ale', 72, 76, 15, 22, 'MH', 10],
      ['1318', 'London Ale III', 'ale', 71, 75, 18, 23, 'H', 10],
      ['1332', 'Northwest Ale', 'ale', 67, 71, 18, 24, 'H', 10],
      ['1335', 'British Ale II', 'ale', 73, 76, 17, 22, 'H', 10],
      ['1450', "Denny's Favorite 50", 'ale', 74, 76, 16, 21, 'L', 10],
      ['1469', 'West Yorkshire Ale', 'ale', 67, 71, 18, 22, 'H', 9],
      ['1728', 'Scottish Ale', 'ale', 69, 73, 13, 24, 'H', 12],
      ['1968', 'London ESB Ale', 'ale', 67, 71, 18, 22, 'VH', 9],
      ['2565', 'Kölsch', 'ale', 73, 77, 13, 21, 'L', 10],
      ['1010', 'American Wheat', 'wheat', 74, 78, 14, 23, 'L', 10],
      ['3056', 'Bavarian Wheat Blend', 'wheat', 73, 77, 18, 24, 'M', 10],
      ['3068', 'Weihenstephan Weizen', 'wheat', 73, 77, 18, 24, 'L', 10],
      ['3333', 'German Wheat', 'wheat', 70, 76, 17, 24, 'H', 10],
      ['3463', 'Forbidden Fruit', 'wheat', 73, 77, 17, 24, 'L', 10],
      ['3944', 'Belgian Witbier', 'wheat', 72, 76, 16, 24, 'M', 12],
      ['1214', 'Belgian Abbey', 'belgian', 74, 78, 20, 26, 'MH', 12],
      ['1388', 'Belgian Strong Ale', 'belgian', 74, 80, 18, 27, 'L', 12],
      ['1762', 'Belgian Abbey II', 'belgian', 73, 77, 18, 24, 'MH', 12],
      ['3522', 'Belgian Ardennes', 'belgian', 72, 76, 18, 29, 'H', 12],
      ['3711', 'French Saison', 'belgian', 77, 83, 18, 25, 'L', 12],
      ['3724', 'Belgian Saison', 'belgian', 76, 80, 21, 35, 'L', 12],
      ['3787', 'Trappist High Gravity', 'belgian', 74, 78, 18, 25, 'M', 12],
      ['3278', 'Belgian Lambic Blend', 'wild', 65, 75, 17, 24, 'M', 11],
      ['5112', 'Brettanomyces bruxellensis', 'wild', 75, 85, 15, 24, 'M', 12],
      ['5526', 'Brettanomyces lambicus', 'wild', 75, 85, 15, 24, 'M', 12],
      ['4184', 'Sweet Mead', 'wine', 70, 80, 18, 24, 'M', 11],
      ['4766', 'Cider', 'wine', 85, 95, 12, 24, 'M', 12],
      ['2007', 'Pilsen Lager', 'lager', 71, 75, 9, 13, 'M', 9],
      ['2035', 'American Lager', 'lager', 73, 77, 9, 13, 'M', 9],
      ['2042', 'Danish Lager', 'lager', 73, 77, 8, 13, 'L', 9],
      ['2112', 'California Lager', 'lager', 67, 71, 14, 20, 'H', 9],
      ['2124', 'Bohemian Lager', 'lager', 69, 73, 9, 14, 'M', 9, 320],
      ['2206', 'Bavarian Lager', 'lager', 73, 77, 8, 13, 'MH', 9],
      ['2278', 'Czech Pils', 'lager', 70, 74, 10, 14, 'MH', 9],
      ['2308', 'Munich Lager', 'lager', 70, 74, 8, 13, 'M', 9],
      ['2633', 'Octoberfest Lager Blend', 'lager', 73, 77, 9, 13, 'M', 9],
    ],
  },
  {
    lab: 'Imperial', form: 'liquid', cells: 200, packSize: 1, rows: [
      ['A01', 'House', 'ale', 73, 75, 16, 21, 'H', 10],
      ['A07', 'Flagship', 'ale', 73, 77, 16, 22, 'M', 10],
      ['A09', 'Pub', 'ale', 70, 74, 18, 21, 'VH', 9],
      ['A10', 'Darkness', 'ale', 70, 74, 16, 21, 'M', 10],
      ['A15', 'Independence', 'ale', 70, 74, 16, 22, 'M', 10],
      ['A20', 'Citrus', 'ale', 72, 76, 18, 22, 'M', 10],
      ['A24', 'Dry Hop', 'ale', 75, 79, 18, 22, 'M', 10],
      ['A38', 'Juice', 'ale', 72, 76, 18, 22, 'M', 10],
      ['A43', 'Loki', 'kveik', 75, 85, 25, 37, 'M', 12],
      ['A44', 'Kveiking', 'kveik', 75, 85, 25, 37, 'M', 12],
      ['B44', 'Whiteout', 'wheat', 72, 76, 17, 22, 'L', 10],
      ['B45', 'Gnome', 'belgian', 74, 78, 17, 22, 'M', 10],
      ['B48', 'Triple Double', 'belgian', 75, 80, 18, 23, 'M', 11],
      ['B56', 'Rustic', 'belgian', 72, 76, 20, 27, 'M', 12],
      ['B63', 'Monastic', 'belgian', 74, 78, 18, 24, 'M', 12],
      ['B64', 'Napoleon', 'belgian', 77, 83, 18, 29, 'L', 12],
      ['L05', 'Cablecar', 'lager', 70, 74, 13, 20, 'H', 10],
      ['L13', 'Global', 'lager', 73, 77, 10, 14, 'M', 10],
      ['L17', 'Harvest', 'lager', 70, 74, 10, 15, 'M', 10],
      ['L28', 'Urkel', 'lager', 72, 76, 10, 14, 'M', 10],
      ['W15', 'Suburban Brett', 'wild', 75, 85, 18, 27, 'L', 12],
    ],
  },
  {
    lab: 'Omega', form: 'liquid', cells: 150, packSize: 1, rows: [
      ['OYL-004', 'West Coast Ale I', 'ale', 73, 80, 15, 24, 'M', 11],
      ['OYL-052', 'DIPA Ale', 'ale', 72, 80, 18, 22, 'M', 12],
      ['OYL-200', 'Tropical IPA', 'ale', 75, 85, 18, 24, 'M', 10],
      ['OYL-212', 'Cosmic Punch Ale', 'ale', 74, 82, 18, 24, 'M', 10],
      ['OYL-021', 'Hefeweizen Ale I', 'wheat', 73, 77, 18, 24, 'L', 10],
      ['OYL-500', "Saisonstein's Monster", 'belgian', 85, 90, 20, 30, 'L', 12],
      ['OYL-057', 'Hornindal Kveik', 'kveik', 75, 82, 22, 37, 'MH', 12],
      ['OYL-061', 'Voss Kveik', 'kveik', 75, 82, 21, 38, 'VH', 12],
      ['OYL-071', 'Lutra Kveik', 'kveik', 75, 82, 20, 35, 'VH', 15],
      ['OYL-091', 'Hothead Ale', 'kveik', 75, 85, 16, 37, 'MH', 13],
      ['OYL-218', 'All the Bretts', 'wild', 80, 90, 18, 29, 'L', 12],
      ['OYL-106', 'German Lager I', 'lager', 73, 77, 10, 13, 'M', 9],
      ['OYL-113', 'Mexican Lager', 'lager', 70, 78, 10, 13, 'M', 9],
    ],
  },
  {
    lab: "Mangrove Jack's", form: 'dry', cells: 15, packSize: 10, rows: [
      ['M15', 'Empire Ale', 'ale', 70, 75, 18, 22, 'H', 9],
      ['M36', 'Liberty Bell Ale', 'ale', 74, 78, 18, 23, 'MH', 9],
      ['M42', 'New World Strong Ale', 'ale', 75, 80, 16, 22, 'H', 12],
      ['M44', 'US West Coast', 'ale', 77, 82, 15, 23, 'H', 10],
      ['M20', 'Bavarian Wheat', 'wheat', 70, 75, 18, 30, 'L', 9],
      ['M21', 'Belgian Wit', 'wheat', 72, 78, 18, 25, 'M', 9],
      ['M29', 'French Saison', 'belgian', 85, 90, 26, 32, 'M', 14],
      ['M31', 'Belgian Tripel', 'belgian', 82, 88, 18, 28, 'M', 14],
      ['M41', 'Belgian Ale', 'belgian', 78, 85, 18, 28, 'M', 12],
      ['M47', 'Belgian Abbey', 'belgian', 70, 75, 18, 25, 'H', 11],
      ['M54', 'Californian Lager', 'lager', 75, 80, 18, 20, 'H', 9],
      ['M76', 'Bavarian Lager', 'lager', 77, 82, 9, 14, 'M', 9],
      ['M84', 'Bohemian Lager', 'lager', 72, 77, 10, 15, 'M', 9],
      ['M02', 'Cider', 'wine', 90, 100, 12, 28, 'H', 12],
    ],
  },
  {
    lab: 'CellarScience', form: 'dry', cells: 15, packSize: 12, rows: [
      ['', 'CellarScience CALI', 'ale', 78, 82, 15, 22, 'M', 11],
      ['', 'CellarScience ENGLISH', 'ale', 72, 78, 16, 22, 'H', 10],
      ['', 'CellarScience HAZY', 'ale', 75, 80, 17, 22, 'M', 10],
      ['', 'CellarScience BAJA (lager mexicana)', 'lager', 76, 80, 12, 18, 'H', 10],
      ['', 'CellarScience GERMAN', 'lager', 80, 84, 12, 18, 'H', 10],
    ],
  },
  {
    lab: 'Lalvin', form: 'dry', cells: 15, packSize: 5, rows: [
      ['EC-1118', 'Lalvin EC-1118', 'wine', 95, 100, 10, 30, 'H', 18],
      ['71B', 'Lalvin 71B', 'wine', 95, 100, 15, 30, 'M', 14],
      ['D47', 'Lalvin ICV-D47', 'wine', 95, 100, 15, 20, 'H', 14],
    ],
  },
  {
    lab: 'Cosecha propia', form: 'slurry', cells: 1, packSize: 1000, rows: [
      ['', 'Slurry de ale cosechado', 'ale', 73, 80, 17, 22, 'M', 10],
      ['', 'Slurry de lager cosechado', 'lager', 72, 80, 9, 14, 'M', 10],
    ],
  },
];

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Catálogo base. Los ids son fijos para que las recetas sigan encontrando su cepa. */
export function defaultYeasts(): YeastStrain[] {
  return LABS.flatMap(({ lab, form, cells, packSize, rows }) =>
    rows.map(([code, name, kind, attMin, attMax, tMin, tMax, floc, alcohol, price]) => ({
      id: `base-${slug(`${lab} ${code || name}`)}`,
      lab, code, name, kind, form,
      attenuationMin: attMin, attenuationMax: attMax, tempMinC: tMin, tempMaxC: tMax,
      flocculation: FLOC[floc], alcoholTolerancePct: alcohol,
      cellsPerUnitBillion: cells, packSize, pricePerPack: price ?? 0,
      notes: 'Datos típicos aproximados. Revisa la ficha del laboratorio.',
    })),
  );
}
