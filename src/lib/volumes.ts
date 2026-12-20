// Volúmenes del lote, calculados de atrás para adelante desde lo que entra al fermentador.
// Funciones puras, sin interfaz, para poder probarlas.
import type { Hop, Recipe } from './types';

/**
 * Datos del equipo (olla, tina de macerado, enfriador). Se miden en el equipo propio:
 * los valores por defecto son solo un punto de partida.
 */
export interface EquipmentProfile {
  /** Solo en los equipos guardados por el usuario (menú Brewhouse). */
  id?: string;
  name: string;
  /** Perfil que usan las recetas nuevas. */
  isDefault?: boolean;
  /** Litros que se evaporan por hora de hervor. Depende de la potencia, la forma de la olla y si va tapada. */
  evaporationLh: number;
  /** Litros que quedan en la olla / whirlpool: trub, fondo muerto, lo que no se alcanza a sacar. */
  kettleLossL: number;
  /** Litros que se quedan en mangueras, bomba e intercambiador entre la olla y el fermentador. */
  transferLossL: number;
  /** Litros de mosto que absorbe cada kg de lúpulo en el hervor y whirlpool (pellets: hasta ~14 L/kg). */
  hopAbsorptionLkg: number;
  /** Cuánto ocupa de más el mosto caliente (~100 °C) respecto a frío, en %. Agua: ~4 %. */
  coolingShrinkPct: number;
  /** Litros que quedan bajo el falso fondo de la tina de macerado. */
  mashTunDeadspaceL: number;
  /** Litros de agua que se queda el grano por kg (grano molido escurrido: ~1 L/kg). */
  grainAbsorptionLkg: number;
  // Brewhouse (opcionales: los equipos guardados antes no los tienen). 0 o vacío = no se revisa.
  /** Capacidad total del tanque de agua caliente (HLT), en L. */
  hltCapacityL?: number;
  /**
   * Agua que se queda en el fondo del HLT y en la tubería hasta el macerador, en L.
   * No llega al macerado, pero hay que calentarla y ocupa lugar en el HLT en cada llenado.
   */
  hltDeadspaceL?: number;
  /** Capacidad total del macerador, en L. */
  mashTunCapacityL?: number;
  /** Capacidad total de la olla de hervor / whirlpool, en L. */
  kettleCapacityL?: number;
  /** % de la olla que se deja libre para que no se derrame al hervir. */
  kettleHeadspacePct?: number;
  /** Litros que ocupa cada kg de grano dentro del macerado (además del agua). Típico ~0.67 L/kg. */
  grainDisplacementLkg?: number;
}

export interface VolumeSettings {
  /** manual = el volumen pre-hervor se escribe a mano; calc = lo calcula la app con el equipo. */
  mode: 'manual' | 'calc';
  /** Minutos de hervor. 0 = automático: la adición de lúpulo más larga, o 60 si no hay. */
  boilMin: number;
  equipment: EquipmentProfile;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Punto de partida proporcional al lote. Cada valor hay que reemplazarlo por lo medido en el equipo. */
export function defaultEquipment(batchSizeL = 20): EquipmentProfile {
  const b = batchSizeL > 0 ? batchSizeL : 20;
  return {
    name: 'Mi equipo',
    evaporationLh: Math.max(1, r1(b * 0.12)),
    kettleLossL: r1(b * 0.05),
    transferLossL: r1(b * 0.02),
    hopAbsorptionLkg: 10,
    coolingShrinkPct: 4,
    mashTunDeadspaceL: r1(b * 0.03),
    grainAbsorptionLkg: 1,
    hltCapacityL: 0,
    hltDeadspaceL: 0,
    mashTunCapacityL: 0,
    kettleCapacityL: 0,
    kettleHeadspacePct: 10,
    grainDisplacementLkg: 0.67,
  };
}

export function defaultVolumeSettings(batchSizeL = 20): VolumeSettings {
  return { mode: 'calc', boilMin: 0, equipment: defaultEquipment(batchSizeL) };
}

/** Aceites y extractos no dejan material sólido que absorba mosto. */
const absorbs = (h: Hop) => h.form !== 'oil' && h.form !== 'co2extract';

/** kg de lúpulo que se queda con mosto en la olla: hervor y whirlpool. */
export function kettleHopKg(hops: Hop[]): number {
  return hops.filter((h) => h.use !== 'dryhop' && absorbs(h)).reduce((s, h) => s + Math.max(h.amountG, 0), 0) / 1000;
}

/** kg de lúpulo en dry hop (absorbe cerveza ya en el fermentador). */
export function dryHopKg(hops: Hop[]): number {
  return hops.filter((h) => h.use === 'dryhop' && absorbs(h)).reduce((s, h) => s + Math.max(h.amountG, 0), 0) / 1000;
}

/** Minutos de hervor efectivos. */
export function effectiveBoilMin(r: Recipe, v: VolumeSettings): number {
  if (v.boilMin > 0) return v.boilMin;
  const longest = Math.max(0, ...r.hops.filter((h) => h.use === 'boil').map((h) => h.timeMin));
  return longest > 0 ? longest : 60;
}

export interface VolumeBreakdown {
  /** Neto al fermentador (lo que pide la receta). */
  fermenterL: number;
  transferLossL: number;
  /** Lo que sale de la olla, en frío. */
  kettleOutL: number;
  kettleLossL: number;
  hopKg: number;
  hopLossL: number;
  /** Fin del hervor, medido en frío. */
  postBoilColdL: number;
  shrinkL: number;
  /** Fin del hervor, caliente (lo que se ve en la olla al apagar el fuego). */
  postBoilHotL: number;
  boilMin: number;
  evaporationL: number;
  /** Antes del hervor, caliente: el volumen que hay que juntar en la olla. */
  preBoilHotL: number;
  /** El mismo volumen pre-hervor, llevado a frío (para sumar agua). */
  preBoilColdL: number;
  grainKg: number;
  grainAbsorptionL: number;
  deadspaceL: number;
  /** Agua total (macerado + lavado), en frío. */
  totalWaterL: number;
  /** Lúpulo de dry hop y la cerveza que se queda en él (sale del volumen del fermentador). */
  dryHopKg: number;
  dryHopLossL: number;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** kg de grano macerado (granos y adjuntos). */
function mashedKg(r: Recipe): number {
  return r.fermentables.filter((f) => f.type === 'grain' || f.type === 'adjunct').reduce((s, f) => s + f.amountKg, 0);
}

export function computeVolumes(r: Recipe, v: VolumeSettings = r.volumes ?? defaultVolumeSettings(r.batchSizeL)): VolumeBreakdown {
  const e = v.equipment;
  const fermenterL = pos(r.batchSizeL);
  const transferLossL = pos(e.transferLossL);
  const kettleOutL = fermenterL + transferLossL;
  const kettleLossL = pos(e.kettleLossL);
  const hopKg = kettleHopKg(r.hops);
  const hopLossL = hopKg * pos(e.hopAbsorptionLkg);
  const postBoilColdL = kettleOutL + kettleLossL + hopLossL;
  const shrink = pos(e.coolingShrinkPct) / 100;
  const postBoilHotL = postBoilColdL * (1 + shrink);
  const boilMin = effectiveBoilMin(r, v);
  const evaporationL = pos(e.evaporationLh) * (boilMin / 60);
  const preBoilHotL = postBoilHotL + evaporationL;
  const preBoilColdL = preBoilHotL / (1 + shrink);
  const grainKg = mashedKg(r);
  const grainAbsorptionL = grainKg * pos(e.grainAbsorptionLkg);
  const deadspaceL = pos(e.mashTunDeadspaceL);
  const dHopKg = dryHopKg(r.hops);
  return {
    fermenterL, transferLossL, kettleOutL, kettleLossL, hopKg, hopLossL, postBoilColdL,
    shrinkL: postBoilHotL - postBoilColdL, postBoilHotL, boilMin, evaporationL, preBoilHotL, preBoilColdL,
    grainKg, grainAbsorptionL, deadspaceL, totalWaterL: preBoilColdL + grainAbsorptionL + deadspaceL,
    dryHopKg: dHopKg, dryHopLossL: dHopKg * pos(e.hopAbsorptionLkg),
  };
}

/** En modo "lo calcula la app", guarda el volumen pre-hervor calculado en boilSizeL (lo usan el IBU y el agua). */
export function applyVolumes(r: Recipe): Recipe {
  if (r.volumes?.mode !== 'calc') return r;
  const boilSizeL = r1(computeVolumes(r, r.volumes).preBoilHotL);
  return boilSizeL === r.boilSizeL ? r : { ...r, boilSizeL };
}

/** Id fijo del brewhouse inicial, para que no se duplique al sincronizar entre computadoras. */
export const BASE_BREWHOUSE_ID = 'base-brewhouse';

/** Brewhouse con el que arranca la app si el usuario todavía no tiene ninguno. */
export function starterBrewhouse(): EquipmentProfile {
  return { ...defaultEquipment(20), id: BASE_BREWHOUSE_ID, name: 'Mi brewhouse', isDefault: true };
}

/** El perfil que usan las recetas nuevas: el marcado como predeterminado, o el primero. */
export function defaultProfile(list: EquipmentProfile[]): EquipmentProfile | undefined {
  return list.find((p) => p.isDefault) ?? list[0];
}

/** Copia los datos del equipo sin las marcas de la lista (lo que se guarda dentro de la receta). */
export function profileForRecipe(p: EquipmentProfile): EquipmentProfile {
  const copy = { ...p };
  delete copy.isDefault;
  return copy;
}

/**
 * Si la receta usa un brewhouse guardado y ese perfil cambió, le copia los datos nuevos y recalcula el pre-hervor.
 * La receta guarda una copia para seguir funcionando si el perfil se borra.
 */
export function linkEquipment(r: Recipe, list: EquipmentProfile[]): Recipe {
  const id = r.volumes?.equipment.id;
  const p = id ? list.find((x) => x.id === id) : undefined;
  if (!r.volumes || !p) return r;
  const fresh = profileForRecipe(p);
  if (JSON.stringify(fresh) === JSON.stringify(r.volumes.equipment)) return r;
  return applyVolumes({ ...r, volumes: { ...r.volumes, equipment: fresh } });
}

/** Receta nueva con el brewhouse predeterminado y el pre-hervor calculado. */
export function withDefaultBrewhouse(r: Recipe, list: EquipmentProfile[]): Recipe {
  const p = defaultProfile(list);
  const equipment = p ? profileForRecipe(p) : defaultEquipment(r.batchSizeL);
  return applyVolumes({ ...r, volumes: { mode: 'calc', boilMin: 0, equipment } });
}
