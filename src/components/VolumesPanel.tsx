import type { Recipe } from '../lib/types';
import {
  computeVolumes, defaultVolumeSettings, effectiveBoilMin, profileForRecipe, type EquipmentProfile, type VolumeSettings,
} from '../lib/volumes';
import { checkBrewhouse } from '../lib/brewhouse';
import { NumField } from './NumField';

interface Props {
  recipe: Recipe;
  /** Brewhouses guardados en el menú Brewhouse. */
  profiles: EquipmentProfile[];
  onChange: (v: VolumeSettings) => void;
  /** Abre el menú Brewhouse. */
  onOpenBrewhouse: () => void;
}

const L = (n: number) => n.toFixed(1);

/**
 * Sección "Volúmenes del lote" de la receta. Los datos del equipo se cargan en el menú Brewhouse;
 * aquí solo se elige cuál usar y se muestra el resultado. El detalle del cálculo va plegado.
 */
export function VolumesPanel({ recipe: r, profiles, onChange, onOpenBrewhouse }: Props) {
  const v = r.volumes ?? { ...defaultVolumeSettings(r.batchSizeL), mode: 'manual' as const };
  const calc = v.mode === 'calc';
  const e = v.equipment;
  const b = computeVolumes(r, v);
  const set = (patch: Partial<VolumeSettings>) => onChange({ ...v, ...patch });
  const linked = profiles.find((p) => p.id === e.id);
  const autoBoil = effectiveBoilMin(r, { ...v, boilMin: 0 });
  const bh = checkBrewhouse({ ...r, volumes: v });
  const failing = bh.checks.filter((c) => !c.ok);

  const pickProfile = (id: string) => {
    const p = profiles.find((x) => x.id === id);
    if (p) set({ equipment: profileForRecipe(p) });
  };

  const rows: [string, number | null, number, string?][] = [
    ['Neto al fermentador', null, b.fermenterL],
    ['+ Mangueras e intercambiador', b.transferLossL, b.kettleOutL],
    ['+ Olla / whirlpool (trub)', b.kettleLossL, b.kettleOutL + b.kettleLossL],
    [`+ Lúpulo de hervor y whirlpool (${b.hopKg.toFixed(2)} kg)`, b.hopLossL, b.postBoilColdL, 'Fin del hervor, en frío'],
    [`+ Contracción (${e.coolingShrinkPct} %)`, b.shrinkL, b.postBoilHotL, 'Fin del hervor, caliente'],
    [`+ Evaporación (${e.evaporationLh} L/h × ${b.boilMin} min)`, b.evaporationL, b.preBoilHotL, 'Antes del hervor, caliente'],
  ];

  return (
    <section className="card">
      <h2>Volúmenes del lote {calc && <small>{L(b.preBoilHotL)} L pre-hervor → {L(b.fermenterL)} L al fermentador</small>}</h2>
      <div className="grid">
        <label>¿Cómo defino el volumen pre-hervor?
          <select value={v.mode} onChange={(ev) => set({ mode: ev.target.value as VolumeSettings['mode'] })}>
            <option value="manual">Lo escribo a mano</option>
            <option value="calc">La app lo calcula con mi brewhouse</option>
          </select>
        </label>
        {calc && (
          <>
            <label>Brewhouse
              <select value={linked?.id ?? ''} onChange={(ev) => pickProfile(ev.target.value)}>
                {!linked && <option value="">{e.name || 'Sin nombre'} (copia guardada en la receta)</option>}
                {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label>Tiempo de hervor (min)
              <NumField value={v.boilMin} placeholder={`auto: ${autoBoil}`} onChange={(n) => set({ boilMin: n })} />
            </label>
          </>
        )}
      </div>

      {!calc && (
        <p className="hint">
          Escribes el volumen pre-hervor arriba. Si eliges que la app lo calcule, usa los datos de tu brewhouse
          (menú <button className="link" onClick={onOpenBrewhouse}>Brewhouse</button>).
        </p>
      )}

      {calc && (
        <>
          <p className="ok-text">
            Junta <strong>{L(b.preBoilHotL)} L</strong> en la olla antes de hervir (medido caliente). Agua al macerado
            y lavado: <strong>{L(b.totalWaterL)} L</strong>
            {bh.hltDeadspaceL > 0 && <> · agua a calentar en el HLT: <strong>{L(bh.waterToHeatL)} L</strong></>}.
          </p>
          {failing.map((c) => (
            <p key={c.label} className="warn-text">
              ✗ {c.label}: necesitas {L(c.needL)} L y caben {L(c.usableL)} L (te faltan {L(c.needL - c.usableL)} L).
            </p>
          ))}
          {bh.maxBatchByKettleL !== null && bh.maxBatchByKettleL < b.fermenterL && (
            <p className="warn-text">
              Con este brewhouse el lote máximo es de ~{L(bh.maxBatchByKettleL)} L netos al fermentador. Baja el lote,
              hierve menos tiempo o haz el hervor en dos tandas.
            </p>
          )}
          <details>
            <summary>Ver el cálculo{bh.configured ? ' y los tanques' : ''}</summary>
            <table>
              <thead><tr><th>Paso</th><th className="num">Litros</th><th className="num">Volumen</th><th /></tr></thead>
              <tbody>
                {rows.map(([label, add, total, note]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td className="num">{add === null ? '' : L(add)}</td>
                    <td className="num"><strong>{L(total)}</strong></td>
                    <td className="hint">{note ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hint">
              Agua al macerado y lavado = pre-hervor en frío {L(b.preBoilColdL)} + grano {L(b.grainAbsorptionL)} + fondo del macerador {L(b.deadspaceL)} L.
              {bh.hltDeadspaceL > 0 && ` Más ${L(bh.hltDeadspaceL)} L que quedan en el fondo del HLT y la tubería: se calientan pero no llegan al macerado (lo que queda del primer llenado se usa en el segundo).`}
            </p>
            {bh.checks.map((c) => (
              <p key={c.label} className={c.ok ? 'ok-text' : 'warn-text'}>
                {c.ok ? '✓' : '✗'} {c.label}: necesitas {L(c.needL)} L, caben {L(c.usableL)} L. <small>{c.detail}.</small>
              </p>
            ))}
            {bh.maxBatchByKettleL !== null && (
              <p className="hint">Lote máximo con esta olla, este tiempo de hervor y estos lúpulos: ~{L(bh.maxBatchByKettleL)} L netos.</p>
            )}
            {b.dryHopKg > 0 && (
              <p className="hint">
                El dry hop ({b.dryHopKg.toFixed(2)} kg) se queda con ~{L(b.dryHopLossL)} L de cerveza dentro del fermentador.
              </p>
            )}
            <p className="hint">
              Los datos del equipo se cambian en el menú <button className="link" onClick={onOpenBrewhouse}>Brewhouse</button>.
              El agua de macerado sale de "Agua y sales".
            </p>
          </details>
        </>
      )}
    </section>
  );
}
