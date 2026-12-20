// Costeo de un lote. Funciones puras: reciben la receta, los datos de costeo de esa receta
// y la lista de precios, y devuelven el desglose. La interfaz solo muestra el resultado.
import type { Recipe, SaltAdditions } from './types';

/** Nombre en la lista de precios de cada sal que calcula el módulo de agua. */
export const WATER_SALT_PRICE_NAMES: Record<keyof SaltAdditions, string> = {
  gypsum: 'Yeso (sulfato de calcio)',
  cacl2: 'Cloruro de calcio',
  epsom: 'Sal de Epsom (sulfato de magnesio)',
  nacl: 'Sal de mesa (cloruro de sodio)',
  bakingSoda: 'Bicarbonato de sodio',
};

/** Sales que salen de la sección "Agua y sales" de la receta (gramos totales del lote). */
export function waterSaltUses(r: Recipe): SaltUse[] {
  const salts = r.water?.salts;
  if (!salts) return [];
  return (Object.keys(WATER_SALT_PRICE_NAMES) as (keyof SaltAdditions)[])
    .filter((k) => salts[k] > 0)
    .map((k) => ({ name: WATER_SALT_PRICE_NAMES[k], amountG: salts[k] }));
}

/** Envase (botella, lata, barril). Precios por unidad. */
export interface PackageOption {
  id: string;
  name: string;
  volumeMl: number;
  containerPrice: number;
  /** Corcholata, tapa de lata, etc. */
  closurePrice: number;
  labelPrice: number;
}

/** Lista de precios compartida por todas las recetas. Las llaves son nombres de ingrediente. */
export interface PriceBook {
  /** Código ISO 4217, ej. "MXN". */
  currency: string;
  fermentablesPerKg: Record<string, number>;
  hopsPerKg: Record<string, number>;
  /** Precio por sobre/paquete. */
  yeastPerPack: Record<string, number>;
  saltsPerKg: Record<string, number>;
  /** Precio por litro del ácido láctico (de la concentración que uses). */
  lacticAcidPerL: number;
  electricityPerKwh: number;
  waterPerM3: number;
  gasPerKg: number;
  /** Precio por kg de CO₂ (opcional en listas guardadas viejas). */
  co2PerKg?: number;
  packages: PackageOption[];
}

export interface CarbonationInputs {
  /** Volúmenes de CO₂ objetivo en la cerveza terminada. */
  targetVolumes: number;
  /** Temperatura más alta de la cerveza después de fermentar: fija el CO₂ que ya trae disuelto. */
  beerTempC: number;
  /** Cuántas veces el CO₂ teórico se gasta de verdad (purgas, piedra, contrapresión, fugas). */
  usageFactor: number;
}

export const DEFAULT_CARBONATION: CarbonationInputs = { targetVolumes: 2.5, beerTempC: 20, usageFactor: 2 };

/** g de CO₂ por litro de cerveza por cada volumen (densidad del CO₂ a 0 °C y 1 atm). */
export const CO2_G_PER_L_PER_VOLUME = 1.977;

/** Volúmenes de CO₂ que la cerveza conserva tras fermentar a esa temperatura, a presión atmosférica. */
export function residualCo2Volumes(tempC: number): number {
  const f = tempC * 1.8 + 32;
  return Math.max(3.0378 - 0.050062 * f + 0.00026555 * f * f, 0);
}

/** CO₂ para carbonatar `liters` en unitanque: teórico (disuelto) y lo que realmente se gasta. */
export function carbonationCo2Kg(liters: number, c: CarbonationInputs) {
  const residual = residualCo2Volumes(c.beerTempC);
  const volumesToAdd = Math.max(c.targetVolumes - residual, 0);
  const theoreticalKg = (volumesToAdd * CO2_G_PER_L_PER_VOLUME * Math.max(liters, 0)) / 1000;
  return { residual, volumesToAdd, theoreticalKg, realKg: theoreticalKg * Math.max(c.usageFactor, 0) };
}

/** Una fila del plan de envasado: formato y cuántas piezas se llenan. */
export interface PackageFill {
  packageId: string;
  count: number;
}

/** Plan de envasado de la receta. Las recetas viejas (sin `fills`) llenan todo lo disponible con `packageId`. */
export function fillsOf(inputs: RecipeCostInputs, availableL: number, packages: PackageOption[]): PackageFill[] {
  if (inputs.fills) return inputs.fills;
  const pkg = packages.find((p) => p.id === inputs.packageId);
  if (!pkg || pkg.volumeMl <= 0) return [];
  return [{ packageId: pkg.id, count: Math.floor((availableL * 1000) / pkg.volumeMl + 1e-9) }];
}

export interface SaltUse {
  name: string;
  amountG: number;
}

export interface ExtraCost {
  name: string;
  cost: number;
}

/** Datos de costeo propios de cada receta (se guardan dentro de la receta). */
export interface RecipeCostInputs {
  electricityKwh: number;
  waterL: number;
  gasKg: number;
  /** Pérdidas entre fermentador y envase (trub, levadura, purgas), en %. */
  packagingLossPct: number;
  /** Envase único de versiones viejas: si no hay `fills`, todo el lote se llena con este. */
  packageId: string;
  /** Cuántos envases de cada formato se llenan (barriles, botellas, growlers). Sin esto = todo en `packageId`. */
  fills?: PackageFill[];
  /** Carbonatación forzada en unitanque. Sin esto no se cobra CO₂. */
  carbonation?: CarbonationInputs;
  /** Sales extra cargadas a mano. Las de "Agua y sales" se suman solas (ver waterSaltUses). */
  salts: SaltUse[];
  /** Otros gastos del lote: clarificantes, CO₂, sanitizante… */
  extras: ExtraCost[];
}

/** Supuesto: un sobre de levadura seca trae 11.5 g (si la receta no trae el tamaño del sobre de su cepa). */
export const DRY_YEAST_PACK_G = 11.5;

export const DEFAULT_COST_INPUTS: RecipeCostInputs = {
  electricityKwh: 0,
  waterL: 0,
  gasKg: 0,
  packagingLossPct: 10,
  packageId: 'botella-355',
  salts: [],
  extras: [],
};

export function costInputsOf(r: Recipe): RecipeCostInputs {
  return { ...DEFAULT_COST_INPUTS, ...r.cost };
}

/** Busca un precio por nombre sin distinguir mayúsculas ni espacios de más. */
export function findPrice(table: Record<string, number>, name: string): number | undefined {
  const key = normalize(name);
  for (const [k, v] of Object.entries(table)) if (normalize(k) === key) return v;
  return undefined;
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

export type CostCategory = 'malta' | 'lupulo' | 'levadura' | 'sales' | 'servicios' | 'envasado' | 'otros';

export interface CostLine {
  category: CostCategory;
  name: string;
  amount: number;
  unit: string;
  unitPrice: number;
  /** Unidad del precio, ej. "kg", "sobre", "kWh". */
  priceUnit: string;
  cost: number;
  /** true si el ingrediente no tiene precio en la lista (cuenta como 0). */
  missingPrice: boolean;
  /** Campo de la lista de precios con un solo valor (ej. ácido láctico), si el precio no vive en una tabla por nombre. */
  priceField?: 'lacticAcidPerL' | 'co2PerKg';
}

/** Resultado por formato de envase. */
export interface FormatCost {
  package: PackageOption;
  count: number;
  liters: number;
  /** Envase + tapa + etiqueta de todas las piezas de este formato. */
  packagingCost: number;
  /** Cerveza (costo sin envasado, por litro envasado) + envase, tapa y etiqueta de una pieza. */
  perUnit: number;
  /** perUnit entre los litros de una pieza. */
  perLiter: number;
}

export interface CostBreakdown {
  lines: CostLine[];
  byCategory: Record<CostCategory, number>;
  total: number;
  /** Litros que quedan para envasar después de las pérdidas. */
  availableL: number;
  /** Litros que caben en los envases del plan. */
  packagedL: number;
  /** availableL − packagedL: positivo = cerveza sin envase; negativo = el plan pide más de lo que hay. */
  unassignedL: number;
  formats: FormatCost[];
  /** Total de piezas llenadas, de todos los formatos. */
  units: number;
  /** Total entre litros envasados (o entre los disponibles si aún no hay plan). */
  perLiter: number;
  /** Costo de la cerveza sin envases, por litro envasado. */
  liquidPerLiter: number;
  missingPrices: string[];
}

/** Suma cantidades por nombre (ej. Cascade a 10 min + Cascade en dry hop = una línea). */
function groupByName<T>(items: T[], name: (t: T) => string, amount: (t: T) => number) {
  const map = new Map<string, { name: string; amount: number }>();
  for (const it of items) {
    const n = name(it).trim();
    if (!n) continue;
    const key = normalize(n);
    const prev = map.get(key);
    if (prev) prev.amount += amount(it);
    else map.set(key, { name: n, amount: amount(it) });
  }
  return [...map.values()];
}

export function computeCost(r: Recipe, inputs: RecipeCostInputs, prices: PriceBook): CostBreakdown {
  const lines: CostLine[] = [];
  const priced = (
    category: CostCategory, name: string, amount: number, unit: string,
    price: number | undefined, priceUnit: string, qtyInPriceUnit: number,
  ) => {
    lines.push({
      category, name, amount, unit, unitPrice: price ?? 0, priceUnit,
      cost: (price ?? 0) * qtyInPriceUnit, missingPrice: price === undefined,
    });
  };

  for (const f of groupByName(r.fermentables, (f) => f.name, (f) => f.amountKg)) {
    priced('malta', f.name, f.amount, 'kg', findPrice(prices.fermentablesPerKg, f.name), 'kg', f.amount);
  }
  for (const h of groupByName(r.hops, (h) => h.name, (h) => h.amountG)) {
    priced('lupulo', h.name, h.amount, 'g', findPrice(prices.hopsPerKg, h.name), 'kg', h.amount / 1000);
  }
  if (r.yeast.name.trim() && r.yeast.amount > 0) {
    // Supuesto: se compran sobres enteros; lo que sobra del último sobre se cuenta como gastado.
    // El slurry se cobra proporcional a los mL (precio por "paquete" de packSize mL, 1000 si no hay).
    const y = r.yeast;
    const price = findPrice(prices.yeastPerPack, y.name);
    if (y.form === 'dry' && y.bulk) {
      // Ladrillo o granel: se cobran solo los gramos usados, al precio del envase entre sus gramos.
      const packG = y.packSize && y.packSize > 0 ? y.packSize : 500;
      priced('levadura', y.name, y.amount, 'g', price === undefined ? undefined : price / packG, 'g', y.amount);
    } else if (y.form === 'slurry') {
      const packMl = y.packSize && y.packSize > 0 ? y.packSize : 1000;
      priced('levadura', y.name, y.amount, 'mL', price, `${packMl} mL`, y.amount / packMl);
    } else {
      const packG = y.packSize && y.packSize > 0 ? y.packSize : DRY_YEAST_PACK_G;
      const packs = Math.ceil(y.form === 'dry' ? y.amount / packG - 1e-9 : y.amount - 1e-9);
      priced('levadura', y.name, packs, packs === 1 ? 'sobre' : 'sobres', price, 'sobre', packs);
    }
  }
  // Las sales de "Agua y sales" entran solas; las manuales se suman (si repiten nombre, se acumulan).
  for (const s of groupByName([...waterSaltUses(r), ...inputs.salts], (s) => s.name, (s) => s.amountG)) {
    priced('sales', s.name, s.amount, 'g', findPrice(prices.saltsPerKg, s.name), 'kg', s.amount / 1000);
  }

  const lacticMl = r.water?.lacticMl ?? 0;
  if (lacticMl > 0) {
    priced('sales', `Ácido láctico ${r.water?.lacticPct ?? 88} %`, lacticMl, 'mL', prices.lacticAcidPerL, 'L', lacticMl / 1000);
    lines[lines.length - 1].priceField = 'lacticAcidPerL';
  }

  const utility = (name: string, amount: number, unit: string, price: number, priceUnit: string, qty: number) => {
    if (amount > 0) priced('servicios', name, amount, unit, price, priceUnit, qty);
  };
  utility('Energía eléctrica', inputs.electricityKwh, 'kWh', prices.electricityPerKwh, 'kWh', inputs.electricityKwh);
  utility('Agua', inputs.waterL, 'L', prices.waterPerM3, 'm³', inputs.waterL / 1000);
  utility('Gas', inputs.gasKg, 'kg', prices.gasPerKg, 'kg', inputs.gasKg);
  if (inputs.carbonation) {
    // Se carbonata todo lo que entra al unitanque (el lote al fermentador).
    const { realKg } = carbonationCo2Kg(r.batchSizeL, inputs.carbonation);
    if (realKg > 0) {
      priced('servicios', 'CO₂ de carbonatación (unitanque)', realKg, 'kg', prices.co2PerKg, 'kg', realKg);
      lines[lines.length - 1].priceField = 'co2PerKg';
    }
  }

  const lossPct = Math.min(Math.max(inputs.packagingLossPct, 0), 100);
  const availableL = Math.max(r.batchSizeL, 0) * (1 - lossPct / 100);
  const used = new Map<string, { pkg: PackageOption; count: number }>();
  for (const f of fillsOf(inputs, availableL, prices.packages)) {
    const pkg = prices.packages.find((p) => p.id === f.packageId);
    const count = Math.max(Math.floor(f.count || 0), 0);
    if (!pkg || count <= 0) continue;
    const prev = used.get(pkg.id);
    if (prev) prev.count += count;
    else used.set(pkg.id, { pkg, count });
  }
  const formatBase = [...used.values()].map(({ pkg, count }) => {
    const unitLabel = count === 1 ? 'pza' : 'pzas';
    const before = lines.length;
    if (pkg.containerPrice > 0) priced('envasado', pkg.name, count, unitLabel, pkg.containerPrice, 'pza', count);
    if (pkg.closurePrice > 0) priced('envasado', `Tapas · ${pkg.name}`, count, unitLabel, pkg.closurePrice, 'pza', count);
    if (pkg.labelPrice > 0) priced('envasado', `Etiquetas · ${pkg.name}`, count, unitLabel, pkg.labelPrice, 'pza', count);
    const packagingCost = lines.slice(before).reduce((sum, l) => sum + l.cost, 0);
    return { pkg, count, liters: (count * Math.max(pkg.volumeMl, 0)) / 1000, packagingCost };
  });
  const packagedL = formatBase.reduce((sum, f) => sum + f.liters, 0);
  const units = formatBase.reduce((sum, f) => sum + f.count, 0);

  for (const e of inputs.extras) {
    if (e.name.trim() || e.cost) priced('otros', e.name || 'Otro', 1, '', e.cost, 'lote', 1);
  }

  const byCategory: Record<CostCategory, number> = {
    malta: 0, lupulo: 0, levadura: 0, sales: 0, servicios: 0, envasado: 0, otros: 0,
  };
  for (const l of lines) byCategory[l.category] += l.cost;
  const total = lines.reduce((s, l) => s + l.cost, 0);

  // La cerveza se reparte entre los litros envasados; si aún no hay plan, entre los disponibles.
  const baseL = packagedL > 0 ? packagedL : availableL;
  const liquidPerLiter = baseL > 0 ? (total - byCategory.envasado) / baseL : 0;
  const formats: FormatCost[] = formatBase.map((f) => {
    const unitL = Math.max(f.pkg.volumeMl, 0) / 1000;
    const perUnit = liquidPerLiter * unitL + f.packagingCost / f.count;
    return { package: f.pkg, count: f.count, liters: f.liters, packagingCost: f.packagingCost, perUnit, perLiter: unitL > 0 ? perUnit / unitL : 0 };
  });

  return {
    lines,
    byCategory,
    total,
    availableL,
    packagedL,
    unassignedL: availableL - packagedL,
    formats,
    units,
    perLiter: baseL > 0 ? total / baseL : 0,
    liquidPerLiter,
    missingPrices: lines.filter((l) => l.missingPrice).map((l) => l.name),
  };
}

/** Formatea dinero en la moneda elegida; si el código no es válido, usa "$". */
export function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `$${value.toFixed(2)}`;
  }
}
