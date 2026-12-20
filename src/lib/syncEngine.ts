// Motor de sincronización entre computadoras.
// La app sigue leyendo y escribiendo en el navegador (así funciona sin internet);
// este motor sube y baja cada colección completa (recetas, maltas, etc.) a la nube.
// Cada colección en la nube tiene un número de versión: si dos equipos cambiaron lo mismo
// sin verse, se detecta y se combinan los datos en lugar de pisar uno con otro.

export const SYNC_KEYS = [
  'ebs.recipes.v1',
  'ebs.waterProfiles.v1',
  'ebs.malts.v1',
  'ebs.hops.v1',
  'ebs.yeasts.v1',
  'ebs.prices.v1',
  'ebs.equipment.v1',
  'ebs.batches.v1',
] as const;
export type SyncKey = (typeof SYNC_KEYS)[number];

export interface RemoteRow {
  key: string;
  data: unknown;
  version: number;
}

/** La nube. `insert` y `update` devuelven false si otro equipo se adelantó. */
export interface Remote {
  list(): Promise<RemoteRow[]>;
  insert(key: string, data: unknown): Promise<boolean>;
  update(key: string, data: unknown, expectedVersion: number): Promise<boolean>;
}

/** El almacenamiento local (localStorage en el navegador). */
export interface Local {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

interface KeyMeta {
  /** Versión de la nube que este equipo vio por última vez. */
  version?: number;
  /** Hay cambios locales que todavía no se subieron. */
  dirty?: boolean;
}

interface Meta {
  userId?: string;
  keys: Partial<Record<string, KeyMeta>>;
}

export const META_KEY = 'ebs.sync.meta.v1';

type WithId = { id?: string; updatedAt?: string; sample?: boolean };

const isIdArray = (v: unknown): v is WithId[] =>
  Array.isArray(v) && v.every((x) => x && typeof x === 'object' && typeof (x as WithId).id === 'string');

/**
 * Une dos listas por id. Si un elemento está en las dos, gana el de `updatedAt` más nuevo;
 * si no tiene fecha, gana el de `prefer`. Respeta el orden de la nube y agrega al final lo que solo está local.
 */
export function mergeById<T extends WithId>(local: T[], remote: T[], prefer: 'local' | 'remote'): T[] {
  const localById = new Map(local.map((x) => [x.id, x]));
  const out: T[] = [];
  const seen = new Set<string | undefined>();
  for (const r of remote) {
    const l = localById.get(r.id);
    seen.add(r.id);
    if (!l) { out.push(r); continue; }
    if (l.updatedAt && r.updatedAt && l.updatedAt !== r.updatedAt) out.push(l.updatedAt > r.updatedAt ? l : r);
    else out.push(prefer === 'local' ? l : r);
  }
  for (const l of local) if (!seen.has(l.id)) out.push(l);
  return out;
}

/**
 * Combina datos locales y de la nube.
 * - `first`: primera vez que este equipo sincroniza con esta cuenta. Se juntan las listas y,
 *   en objetos (lista de precios), gana la nube. La receta de ejemplo sin tocar no se sube.
 * - `conflict`: los dos lados cambiaron. Se juntan las listas y, en objetos, gana lo local
 *   (es lo último que hizo la persona en esta computadora).
 */
export function mergeData(local: unknown, remote: unknown, mode: 'first' | 'conflict'): unknown {
  if (isIdArray(local) && isIdArray(remote)) {
    const l = mode === 'first' && remote.length ? local.filter((x) => !x.sample) : local;
    return mergeById(l, remote, mode === 'first' ? 'remote' : 'local');
  }
  if (local && remote && typeof local === 'object' && typeof remote === 'object' && !Array.isArray(local) && !Array.isArray(remote)) {
    return mode === 'first' ? { ...local, ...remote } : { ...remote, ...local };
  }
  if (local == null) return remote;
  return mode === 'first' ? remote : local;
}

const parse = (s: string | null): unknown => {
  if (s == null) return null;
  try { return JSON.parse(s); } catch { return null; }
};

export class SyncEngine {
  constructor(private local: Local) {}

  private readMeta(): Meta {
    const m = parse(this.local.get(META_KEY)) as Meta | null;
    return m && typeof m === 'object' && m.keys ? m : { keys: {} };
  }

  private writeMeta(m: Meta): void {
    this.local.set(META_KEY, JSON.stringify(m));
  }

  /** Guarda un valor local. Devuelve true si cambió (y queda pendiente de subir). */
  write(key: string, value: string): boolean {
    if (this.local.get(key) === value) return false;
    this.local.set(key, value);
    if ((SYNC_KEYS as readonly string[]).includes(key)) {
      const m = this.readMeta();
      m.keys[key] = { ...m.keys[key], dirty: true };
      this.writeMeta(m);
    }
    return true;
  }

  hasPending(): boolean {
    const m = this.readMeta();
    return SYNC_KEYS.some((k) => m.keys[k]?.dirty);
  }

  /** Al cerrar sesión: lo local queda, pero la próxima vez se vuelve a combinar como si fuera la primera. */
  forgetUser(): void {
    const m = this.readMeta();
    this.writeMeta({ keys: Object.fromEntries(SYNC_KEYS.map((k) => [k, { dirty: m.keys[k]?.dirty }])) });
  }

  /**
   * Sincroniza todo con la nube. Devuelve las claves que cambiaron localmente
   * (para que la pantalla vuelva a leerlas).
   */
  async sync(userId: string, remote: Remote): Promise<string[]> {
    const changed = new Set<string>();
    let meta = this.readMeta();
    if (meta.userId !== userId) {
      // Otra cuenta o primera vez: no sabemos qué versión de la nube vimos.
      meta = { userId, keys: Object.fromEntries(SYNC_KEYS.map((k) => [k, { dirty: meta.keys[k]?.dirty }])) };
      this.writeMeta(meta);
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const rows = new Map((await remote.list()).map((r) => [r.key, r]));
      let retry = false;

      for (const key of SYNC_KEYS) {
        meta = this.readMeta();
        const km = meta.keys[key] ?? {};
        const row = rows.get(key);
        const localStr = this.local.get(key);
        const localVal = parse(localStr);

        const setMeta = (patch: KeyMeta) => {
          const m = this.readMeta();
          m.keys[key] = { ...m.keys[key], ...patch };
          this.writeMeta(m);
        };
        const setLocal = (v: unknown) => {
          const s = JSON.stringify(v);
          if (s !== localStr) { this.local.set(key, s); changed.add(key); }
        };
        const push = async (v: unknown): Promise<boolean> => {
          const ok = row ? await remote.update(key, v, row.version) : await remote.insert(key, v);
          if (ok) setMeta({ version: row ? row.version + 1 : 1, dirty: false });
          return ok;
        };

        if (!row) {
          if (localVal == null) continue;
          if (!(await push(localVal))) retry = true;
          continue;
        }

        if (km.version === undefined) {
          // Primera sincronización de este equipo con esta cuenta (incluye la migración de lo que ya había).
          const merged = localVal == null ? row.data : mergeData(localVal, row.data, 'first');
          setLocal(merged);
          if (JSON.stringify(merged) === JSON.stringify(row.data)) setMeta({ version: row.version, dirty: false });
          else if (!(await push(merged))) retry = true;
          continue;
        }

        if (row.version === km.version) {
          if (km.dirty && localVal != null && !(await push(localVal))) retry = true;
          continue;
        }

        // La nube tiene algo más nuevo.
        if (!km.dirty || localVal == null) {
          setLocal(row.data);
          setMeta({ version: row.version, dirty: false });
        } else {
          const merged = mergeData(localVal, row.data, 'conflict');
          setLocal(merged);
          if (!(await push(merged))) retry = true;
        }
      }
      if (!retry) break;
    }
    return [...changed];
  }
}
