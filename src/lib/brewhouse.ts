// Revisa si el lote entra en los tanques del brewhouse (HLT, macerador, olla de hervor).
// Usa los volúmenes calculados (volumes.ts) y el agua de macerado y lavado (water.ts).
import type { Recipe } from './types';
import { computeVolumes, defaultVolumeSettings, type EquipmentProfile } from './volumes';
import { waterVolumes } from './water';

export const DEFAULT_KETTLE_HEADSPACE_PCT = 10;
export const DEFAULT_GRAIN_DISPLACEMENT_L_KG = 0.67;

export interface TankCheck {
  /** Tanque y uso, ej. "HLT · agua de lavado". */
  label: string;
  /** Litros que necesita el lote. */
  needL: number;
  /** Litros que caben (capacidad menos el espacio libre, si aplica). */
  usableL: number;
  /** Capacidad total del tanque. */
  capacityL: number;
  ok: boolean;
  /** Cómo se calculó lo que se necesita. */
  detail: string;
}

export interface BrewhouseReport {
  checks: TankCheck[];
  /** Lote máximo neto al fermentador que permite la olla, con este equipo y estos lúpulos. null = olla sin capacidad cargada. */
  maxBatchByKettleL: number | null;
  /** true si se cargó al menos una capacidad. */
  configured: boolean;
  /** Agua de macerado + lavado + lo que queda en el fondo del HLT y la tubería: lo que hay que calentar. */
  waterToHeatL: number;
  /** Fondo muerto del HLT y tuberías. */
  hltDeadspaceL: number;
}

const pos = (n: number | undefined) => (n !== undefined && Number.isFinite(n) && n > 0 ? n : 0);

export function kettleUsableL(e: EquipmentProfile): number {
  const headspace = e.kettleHeadspacePct ?? DEFAULT_KETTLE_HEADSPACE_PCT;
  return pos(e.kettleCapacityL) * (1 - Math.min(Math.max(headspace, 0), 100) / 100);
}

/**
 * Lote neto máximo que entra en la olla: despeja el neto de
 * pre-hervor = (neto + mangueras + trub + lúpulo) × (1 + contracción) + evaporación ≤ capacidad útil.
 */
export function maxBatchByKettle(r: Recipe, e: EquipmentProfile, boilMin: number): number | null {
  const usable = kettleUsableL(e);
  if (usable <= 0) return null;
  const v = computeVolumes(r, { mode: 'calc', boilMin, equipment: e });
  const shrink = 1 + pos(e.coolingShrinkPct) / 100;
  const fixedLosses = v.transferLossL + v.kettleLossL + v.hopLossL;
  return Math.max(0, (usable - v.evaporationL) / shrink - fixedLosses);
}

export function checkBrewhouse(r: Recipe): BrewhouseReport {
  const settings = r.volumes ?? defaultVolumeSettings(r.batchSizeL);
  const e = settings.equipment;
  const v = computeVolumes(r, settings);
  const w = waterVolumes(r);
  const checks: TankCheck[] = [];
  const add = (label: string, needL: number, capacityL: number, usableL: number, detail: string) => {
    if (capacityL > 0) checks.push({ label, needL, usableL, capacityL, ok: needL <= usableL + 1e-9, detail });
  };

  const hlt = pos(e.hltCapacityL);
  const hltDead = pos(e.hltDeadspaceL);
  // El HLT se llena dos veces: primero el agua de macerado y después la de lavado. En cada llenado
  // el fondo muerto ocupa lugar; el que quedó del primero se reutiliza en el segundo, así que se calienta una sola vez de más.
  const deadNote = hltDead > 0 ? ` + ${hltDead.toFixed(0)} L de fondo y tubería` : '';
  add('HLT · agua de macerado', w.mashL + hltDead, hlt, hlt, `primer llenado: ${w.mashL.toFixed(0)} L al macerador${deadNote}`);
  add('HLT · agua de lavado (sparge)', w.spargeL + hltDead, hlt, hlt, `segundo llenado: ${w.spargeL.toFixed(0)} L al macerador${deadNote}`);

  const mt = pos(e.mashTunCapacityL);
  const displacement = e.grainDisplacementLkg ?? DEFAULT_GRAIN_DISPLACEMENT_L_KG;
  const grainVolL = v.grainKg * pos(displacement);
  add('Macerador · agua + grano', w.mashL + grainVolL, mt, mt,
    `${w.mashL.toFixed(0)} L de agua + ${v.grainKg.toFixed(1)} kg × ${displacement} L/kg de grano`);

  const kettle = pos(e.kettleCapacityL);
  const headspace = e.kettleHeadspacePct ?? DEFAULT_KETTLE_HEADSPACE_PCT;
  add('Olla de hervor · pre-hervor', v.preBoilHotL, kettle, kettleUsableL(e),
    `caben ${kettleUsableL(e).toFixed(0)} L dejando ${headspace} % libre para que no se derrame`);

  return {
    checks,
    maxBatchByKettleL: maxBatchByKettle(r, e, v.boilMin),
    configured: hlt > 0 || mt > 0 || kettle > 0,
    waterToHeatL: w.totalL + hltDead,
    hltDeadspaceL: hltDead,
  };
}
