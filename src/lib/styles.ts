import data from '../data/bjcp2021.json';
import type { BjcpStyle } from './types';

/**
 * Rangos numéricos de la guía BJCP 2021 (cerveza).
 * Fuente de los datos: https://github.com/beerjson/bjcp-json (bjcp_styleguide-2021.json).
 * Los estilos de especialidad (28–34) no tienen rangos fijos: dependen del estilo base declarado.
 */
export const BJCP_STYLES = data as BjcpStyle[];

export function findStyle(id: string): BjcpStyle | undefined {
  return BJCP_STYLES.find((s) => s.id === id);
}

export type RangeStatus = 'low' | 'ok' | 'high' | 'n/a';

export function rangeStatus(value: number, range: [number, number] | null): RangeStatus {
  if (!range) return 'n/a';
  // Pequeña tolerancia de redondeo (ej. OG 1.0499 se considera 1.050).
  const eps = Math.max(Math.abs(range[1]) * 1e-4, 1e-4);
  if (value < range[0] - eps) return 'low';
  if (value > range[1] + eps) return 'high';
  return 'ok';
}
