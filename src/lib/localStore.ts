// Punto único por donde la app guarda sus datos en el navegador.
// Marca lo que cambió para que la sincronización (si está activada) lo suba a la nube.
import { SyncEngine } from './syncEngine';

const browserLocal = {
  get: (k: string) => (typeof localStorage === 'undefined' ? null : localStorage.getItem(k)),
  set: (k: string, v: string) => { if (typeof localStorage !== 'undefined') localStorage.setItem(k, v); },
};

export const engine = new SyncEngine(browserLocal);

const listeners = new Set<() => void>();

/** Avisa cuando hay un cambio local pendiente de subir. */
export function onLocalWrite(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function writeLocal(key: string, value: unknown): void {
  if (engine.write(key, JSON.stringify(value))) listeners.forEach((fn) => fn());
}
