import { describe, expect, it } from 'vitest';
import { mergeById, mergeData, SyncEngine, type Local, type Remote, type RemoteRow } from './syncEngine';

class FakeRemote implements Remote {
  rows = new Map<string, RemoteRow>();
  async list() { return [...this.rows.values()].map((r) => ({ ...r, data: structuredClone(r.data) })); }
  async insert(key: string, data: unknown) {
    if (this.rows.has(key)) return false;
    this.rows.set(key, { key, data: structuredClone(data), version: 1 });
    return true;
  }
  async update(key: string, data: unknown, expectedVersion: number) {
    const r = this.rows.get(key);
    if (!r || r.version !== expectedVersion) return false;
    this.rows.set(key, { key, data: structuredClone(data), version: r.version + 1 });
    return true;
  }
}

const memLocal = (): Local & { m: Map<string, string> } => {
  const m = new Map<string, string>();
  return { m, get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
};

const R = 'ebs.recipes.v1';
const P = 'ebs.prices.v1';
const recipes = (l: Local) => JSON.parse(l.get(R) ?? '[]') as { id: string; name: string }[];

describe('mergeById', () => {
  it('gana el más nuevo y agrega lo que falta', () => {
    const out = mergeById(
      [{ id: 'a', updatedAt: '2026-02' }, { id: 'c' }],
      [{ id: 'a', updatedAt: '2026-01' }, { id: 'b' }],
      'remote',
    );
    expect(out.map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(out[0].updatedAt).toBe('2026-02');
  });
});

describe('mergeData', () => {
  it('la primera vez no sube la receta de ejemplo si la nube ya tiene recetas', () => {
    const out = mergeData([{ id: 'x', sample: true }, { id: 'mine' }], [{ id: 'r1' }], 'first') as { id: string }[];
    expect(out.map((x) => x.id)).toEqual(['r1', 'mine']);
  });
  it('precios: la primera vez gana la nube, en conflicto gana lo local', () => {
    expect(mergeData({ a: 1, b: 1 }, { b: 2 }, 'first')).toEqual({ a: 1, b: 2 });
    expect(mergeData({ b: 1 }, { a: 2, b: 2 }, 'conflict')).toEqual({ a: 2, b: 1 });
  });
});

describe('SyncEngine entre dos computadoras', () => {
  it('migra lo local al primer login y lo baja en la segunda computadora', async () => {
    const cloud = new FakeRemote();
    const pc1 = memLocal(); const e1 = new SyncEngine(pc1);
    e1.write(R, JSON.stringify([{ id: 'ipa', name: 'IPA' }]));
    await e1.sync('u1', cloud);
    expect(cloud.rows.get(R)?.data).toEqual([{ id: 'ipa', name: 'IPA' }]);
    expect(e1.hasPending()).toBe(false);

    const pc2 = memLocal(); const e2 = new SyncEngine(pc2);
    e2.write(R, JSON.stringify([{ id: 'ej', name: 'Ejemplo', sample: true }]));
    const changed = await e2.sync('u1', cloud);
    expect(changed).toContain(R);
    expect(recipes(pc2).map((r) => r.id)).toEqual(['ipa']);
  });

  it('un cambio en una computadora llega a la otra, incluido un borrado', async () => {
    const cloud = new FakeRemote();
    const pc1 = memLocal(); const e1 = new SyncEngine(pc1);
    const pc2 = memLocal(); const e2 = new SyncEngine(pc2);
    e1.write(R, JSON.stringify([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]));
    await e1.sync('u1', cloud);
    await e2.sync('u1', cloud);

    e2.write(R, JSON.stringify([{ id: 'a', name: 'A2' }]));
    await e2.sync('u1', cloud);
    await e1.sync('u1', cloud);
    expect(recipes(pc1)).toEqual([{ id: 'a', name: 'A2' }]);
  });

  it('si las dos cambiaron sin conexión, no se pierde ninguna receta', async () => {
    const cloud = new FakeRemote();
    const pc1 = memLocal(); const e1 = new SyncEngine(pc1);
    const pc2 = memLocal(); const e2 = new SyncEngine(pc2);
    e1.write(R, JSON.stringify([{ id: 'a', name: 'A' }]));
    await e1.sync('u1', cloud);
    await e2.sync('u1', cloud);

    e1.write(R, JSON.stringify([{ id: 'a', name: 'A' }, { id: 'p1', name: 'De la PC 1' }]));
    e2.write(R, JSON.stringify([{ id: 'a', name: 'A' }, { id: 'p2', name: 'De la PC 2' }]));
    await e1.sync('u1', cloud);
    await e2.sync('u1', cloud);
    await e1.sync('u1', cloud);
    expect(recipes(pc1).map((r) => r.id).sort()).toEqual(['a', 'p1', 'p2']);
    expect(recipes(pc2).map((r) => r.id).sort()).toEqual(['a', 'p1', 'p2']);
  });

  it('otra cuenta en la misma computadora vuelve a combinar desde cero', async () => {
    const cloud1 = new FakeRemote(); const cloud2 = new FakeRemote();
    const pc = memLocal(); const e = new SyncEngine(pc);
    e.write(P, JSON.stringify({ currency: 'MXN' }));
    await e.sync('u1', cloud1);
    e.forgetUser();
    await cloud2.insert(P, { currency: 'USD' });
    await e.sync('u2', cloud2);
    expect(JSON.parse(pc.get(P)!)).toEqual({ currency: 'USD' });
  });
});
