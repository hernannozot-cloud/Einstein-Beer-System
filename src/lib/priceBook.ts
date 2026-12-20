// Lista de precios guardada en el navegador (localStorage), compartida por todas las recetas.
// Los precios por defecto son EJEMPLOS aproximados en pesos mexicanos, no cotizaciones:
// reemplázalos con lo que pagas a tu proveedor.
import type { PriceBook } from './cost';
import { writeLocal } from './localStore';

const KEY = 'ebs.prices.v1';

export const SALTS = [
  'Yeso (sulfato de calcio)',
  'Cloruro de calcio',
  'Sal de Epsom (sulfato de magnesio)',
  'Sal de mesa (cloruro de sodio)',
  'Bicarbonato de sodio',
  'Carbonato de calcio',
];

export const CURRENCIES = ['MXN', 'USD', 'EUR', 'ARS', 'CLP', 'COP', 'PEN', 'UYU', 'BRL'];

export function defaultPriceBook(): PriceBook {
  return {
    currency: 'MXN',
    fermentablesPerKg: {
      'Malta Pilsner': 45,
      'Malta Pale Ale (2 hileras)': 48,
      'Maris Otter': 75,
      'Malta Viena': 55,
      'Malta Munich': 55,
      'Malta de Trigo': 55,
      'Carapils / Dextrina': 70,
      'Caramelo 40L': 70,
      'Caramelo 60L': 70,
      'Caramelo 120L': 75,
      'Malta Chocolate': 85,
      'Cebada Tostada': 85,
      'Malta Black Patent': 85,
      'Avena en hojuelas': 50,
      'Extracto seco claro (DME)': 250,
      'Extracto líquido claro (LME)': 180,
      'Azúcar de mesa (sacarosa)': 30,
    },
    hopsPerKg: {
      Amarillo: 2200,
      Cascade: 1500,
      Centennial: 1800,
      Chinook: 1600,
      Citra: 2500,
      'Columbus (CTZ)': 1500,
      'East Kent Goldings': 1800,
      Fuggle: 1600,
      'Hallertau Mittelfrüh': 1800,
      Magnum: 1400,
      Mosaic: 2500,
      Saaz: 1700,
      Simcoe: 2300,
    },
    yeastPerPack: {
      'SafAle US-05': 110,
      'SafAle S-04': 110,
      'Lallemand Nottingham': 110,
      'SafLager W-34/70': 150,
      'Wyeast 1056 American Ale': 320,
      'White Labs WLP001 California Ale': 320,
      'Wyeast 2124 Bohemian Lager': 320,
    },
    saltsPerKg: {
      'Yeso (sulfato de calcio)': 150,
      'Cloruro de calcio': 200,
      'Sal de Epsom (sulfato de magnesio)': 120,
      'Sal de mesa (cloruro de sodio)': 30,
      'Bicarbonato de sodio': 60,
      'Carbonato de calcio': 120,
    },
    // Ejemplo: ~120 mL de láctico al 88 % para cerveza rondan $150 MXN.
    lacticAcidPerL: 1200,
    electricityPerKwh: 3,
    waterPerM3: 30,
    gasPerKg: 20,
    // Ejemplo: CO₂ grado alimenticio en recarga de cilindro.
    co2PerKg: 45,
    packages: [
      { id: 'botella-355', name: 'Botella ámbar 355 mL', volumeMl: 355, containerPrice: 6, closurePrice: 0.5, labelPrice: 2 },
      { id: 'botella-500', name: 'Botella ámbar 500 mL', volumeMl: 500, containerPrice: 8, closurePrice: 0.5, labelPrice: 2.5 },
      { id: 'growler-64', name: 'Growler 64 oz (1.89 L)', volumeMl: 1893, containerPrice: 0, closurePrice: 5, labelPrice: 3 },
      { id: 'botella-650', name: 'Botella ámbar 650 mL', volumeMl: 650, containerPrice: 9, closurePrice: 0.5, labelPrice: 2.5 },
      { id: 'lata-355', name: 'Lata 355 mL', volumeMl: 355, containerPrice: 5, closurePrice: 1, labelPrice: 2 },
      { id: 'lata-473', name: 'Lata 473 mL', volumeMl: 473, containerPrice: 6, closurePrice: 1, labelPrice: 2.5 },
      { id: 'barril-20', name: 'Barril 20 L (retornable)', volumeMl: 20000, containerPrice: 0, closurePrice: 0, labelPrice: 0 },
      { id: 'barril-30', name: 'Barril 30 L (retornable)', volumeMl: 30000, containerPrice: 0, closurePrice: 0, labelPrice: 0 },
      { id: 'barril-60', name: 'Barril 60 L (retornable)', volumeMl: 60000, containerPrice: 0, closurePrice: 0, labelPrice: 0 },
      { id: 'barril-19', name: 'Barril 19 L (retornable)', volumeMl: 19000, containerPrice: 0, closurePrice: 0, labelPrice: 0 },
    ],
  };
}

/** Carga la lista guardada encima de la de ejemplo, así aparecen los ingredientes nuevos del catálogo. */
export function loadPriceBook(): PriceBook {
  const base = defaultPriceBook();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw) as Partial<PriceBook>;
    return {
      ...base,
      ...saved,
      fermentablesPerKg: { ...base.fermentablesPerKg, ...saved.fermentablesPerKg },
      hopsPerKg: { ...base.hopsPerKg, ...saved.hopsPerKg },
      yeastPerPack: { ...base.yeastPerPack, ...saved.yeastPerPack },
      saltsPerKg: { ...base.saltsPerKg, ...saved.saltsPerKg },
      // Los envases guardados mandan; los formatos nuevos de la lista de ejemplo se agregan al final.
      packages: saved.packages?.length
        ? [...saved.packages, ...base.packages.filter((b) => !saved.packages!.some((s) => s.id === b.id))]
        : base.packages,
    };
  } catch {
    return base;
  }
}

export function savePriceBook(p: PriceBook): void {
  writeLocal(KEY, p);
}
