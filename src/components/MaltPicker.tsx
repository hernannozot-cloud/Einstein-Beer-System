import type { Malt, MaltCategory } from '../lib/types';
import { MALT_CATEGORY_SHORT } from '../lib/malts';

/** Desplegable para agregar una malta del catálogo a la receta, agrupado por tipo. */
export function MaltPicker({ malts, onPick }: { malts: Malt[]; onPick: (id: string) => void }) {
  const groups = (Object.keys(MALT_CATEGORY_SHORT) as MaltCategory[])
    .map((c) => [c, malts.filter((m) => m.category === c).sort((a, b) => a.name.localeCompare(b.name))] as const)
    .filter(([, list]) => list.length > 0);
  return (
    <select value="" onChange={(e) => e.target.value && onPick(e.target.value)}>
      <option value="">+ Agregar malta del catálogo…</option>
      {groups.map(([c, list]) => (
        <optgroup key={c} label={MALT_CATEGORY_SHORT[c]}>
          {list.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}{m.maltster && !m.name.includes(m.maltster.split(' ')[0]) ? ` · ${m.maltster}` : ''} ({m.colorLovibond} °L)
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
