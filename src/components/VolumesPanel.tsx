import { useState } from 'react';
import type { Recipe } from '../lib/types';
import {
  computeVolumes, defaultEquipment, defaultVolumeSettings, effectiveBoilMin, type EquipmentProfile, type VolumeSettings,
} from '../lib/volumes';
import { loadEquipment, saveEquipment } from '../lib/storage';
import { newId } from '../lib/id';
import { NumField } from './NumField';
import { checkBrewhouse, DEFAULT_GRAIN_DISPLACEMENT_L_KG, DEFAULT_KETTLE_HEADSPACE_PCT } from '../lib/brewhouse';

interface Props {
  recipe: Recipe;
  onChange: (v: VolumeSettings) => void;
}

const L = (n: number) => n.toFixed(1);

type NumKey = Exclude<keyof EquipmentProfile, 'id' | 'name'>;
const FIELDS: [NumKey, string, string][] = [
  ['evaporationLh', 'Evaporación (L/h)', 'Mídela: litros antes del hervor − litros al final, dividido entre las horas de hervor. Es el dato que más pesa.'],
  ['kettleLossL', 'Pérdida en olla / whirlpool (L)', 'Trub y fondo muerto: lo que queda en la olla cuando ya no sale más.'],
  ['transferLossL', 'Pérdida en mangueras e intercambiador (L)', 'Lo que se queda en bomba, mangueras y enfriador camino al fermentador.'],
  ['hopAbsorptionLkg', 'Absorción del lúpulo (L por kg)', 'Mosto que se queda en el lúpulo de hervor y whirlpool. Pellets: hasta ~14 L/kg según BarthHaas.'],
  ['coolingShrinkPct', 'Contracción al enfriar (%)', 'El mosto a ~100 °C ocupa ~4 % más que frío.'],
  ['mashTunDeadspaceL', 'Fondo muerto de la tina de macerado (L)', 'Lo que queda bajo el falso fondo y no llega a la olla.'],
  ['grainAbsorptionLkg', 'Absorción del grano (L por kg)', 'Agua que se queda en el bagazo. Típico: ~1 L/kg.'],
];

const BREWHOUSE_FIELDS: [NumKey, string, string, number][] = [
  ['hltCapacityL', 'Capacidad del HLT (L)', 'Tanque de agua caliente. Se llena dos veces: agua de macerado y después agua de lavado.', 0],
  ['mashTunCapacityL', 'Capacidad del macerador (L)', 'Tiene que entrar el agua de macerado más el volumen del grano.', 0],
  ['kettleCapacityL', 'Capacidad de la olla de hervor / whirlpool (L)', 'Tiene que entrar el pre-hervor caliente dejando espacio libre.', 0],
  ['kettleHeadspacePct', 'Espacio libre en la olla (%)', 'Lo que dejas vacío para que no se derrame al romper el hervor. Típico 10 a 20 %.', DEFAULT_KETTLE_HEADSPACE_PCT],
  ['grainDisplacementLkg', 'Volumen del grano en el macerado (L por kg)', 'Cuánto sube el nivel por cada kg de grano, además del agua. Típico ~0.67 L/kg.', DEFAULT_GRAIN_DISPLACEMENT_L_KG],
];

/** Sección "Volúmenes del lote": del neto al fermentador hacia atrás, con los datos del equipo. */
export function VolumesPanel({ recipe: r, onChange }: Props) {
  const v = r.volumes ?? { ...defaultVolumeSettings(r.batchSizeL), mode: 'manual' as const };
  const calc = v.mode === 'calc';
  const e = v.equipment;
  const b = computeVolumes(r, v);
  const set = (patch: Partial<VolumeSettings>) => onChange({ ...v, ...patch });
  const setEq = (patch: Partial<EquipmentProfile>) => set({ equipment: { ...e, ...patch } });

  const [saved, setSaved] = useState<EquipmentProfile[]>(loadEquipment);
  const persist = (list: EquipmentProfile[]) => { setSaved(list); saveEquipment(list); };
  const current = saved.find((x) => x.id === e.id);
  const changed = current && [...FIELDS, ...BREWHOUSE_FIELDS].some(([k]) => (current[k] ?? 0) !== (e[k] ?? 0)) || (current && current.name !== e.name);
  const saveEquipmentProfile = () => {
    const name = e.name.trim() || 'Mi equipo';
    if (current) {
      const p = { ...e, name };
      persist(saved.map((x) => (x.id === p.id ? p : x)));
      setEq(p);
    } else {
      const p = { ...e, id: newId(), name };
      persist([...saved, p]);
      setEq(p);
    }
  };
  const removeEquipment = () => {
    if (current && window.confirm(`¿Borrar el equipo "${current.name}"? Las recetas que ya lo usan conservan sus valores.`)) {
      persist(saved.filter((x) => x.id !== current.id));
      setEq({ id: undefined });
    }
  };

  const autoBoil = effectiveBoilMin(r, { ...v, boilMin: 0 });
  const bh = checkBrewhouse({ ...r, volumes: v });

  const rows: [string, number | null, number, string?][] = [
    ['Neto al fermentador', null, b.fermenterL],
    ['+ Mangueras e intercambiador', b.transferLossL, b.kettleOutL],
    ['+ Olla / whirlpool (trub)', b.kettleLossL, b.kettleOutL + b.kettleLossL],
    [`+ Lúpulo de hervor y whirlpool (${(b.hopKg).toFixed(2)} kg)`, b.hopLossL, b.postBoilColdL, 'Fin del hervor, en frío'],
    [`+ Contracción (${e.coolingShrinkPct} %)`, b.shrinkL, b.postBoilHotL, 'Fin del hervor, caliente'],
    [`+ Evaporación (${e.evaporationLh} L/h × ${b.boilMin} min)`, b.evaporationL, b.preBoilHotL, 'Antes del hervor, caliente'],
  ];

  return (
    <section className="card">
      <h2>Volúmenes del lote <small>{L(b.preBoilHotL)} L pre-hervor → {L(b.fermenterL)} L al fermentador</small></h2>
      <div className="grid">
        <label>¿Cómo defino el volumen pre-hervor?
          <select value={v.mode} onChange={(ev) => set({ mode: ev.target.value as VolumeSettings['mode'] })}>
            <option value="manual">Lo escribo a mano</option>
            <option value="calc">La app lo calcula con mi equipo</option>
          </select>
        </label>
        {calc && (
          <>
            <label>Equipo guardado
              <select value={current?.id ?? ''} onChange={(ev) => {
                const p = saved.find((x) => x.id === ev.target.value);
                setEq(p ? { ...p } : { ...defaultEquipment(r.batchSizeL), id: undefined });
              }}>
                <option value="">{current ? '— valores sugeridos —' : `${e.name || 'Sin nombre'} (sin guardar)`}</option>
                {saved.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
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
          Escribes el volumen pre-hervor arriba. Si eliges que la app lo calcule, cargas los datos de tu olla, tina y
          enfriador y el pre-hervor sale de atrás para adelante desde los {L(r.batchSizeL)} L del fermentador.
        </p>
      )}

      {calc && (
        <>
          <fieldset className="ions">
            <legend>Datos del equipo <small>mídelos en tu equipo</small></legend>
            <div className="grid">
              <label>Nombre del equipo
                <input value={e.name} onChange={(ev) => setEq({ name: ev.target.value })} />
              </label>
              {FIELDS.map(([k, label, help]) => (
                <label key={k} title={help}>{label}<NumField value={e[k] ?? 0} onChange={(n) => setEq({ [k]: n })} /></label>
              ))}
            </div>
          </fieldset>

          <fieldset className="ions">
            <legend>Brewhouse <small>capacidad total de cada tanque; vacío = no se revisa</small></legend>
            <div className="grid">
              {BREWHOUSE_FIELDS.map(([k, label, help, def]) => (
                <label key={k} title={help}>{label}
                  <NumField value={e[k] ?? def} onChange={(n) => setEq({ [k]: n })} />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="row actions">
            <button onClick={saveEquipmentProfile}>
              {current ? (changed ? `Guardar cambios en "${current.name}"` : `"${current.name}" guardado`) : 'Guardar como equipo'}
            </button>
            {current && <button className="danger" onClick={removeEquipment}>Borrar equipo</button>}
          </div>

          <h3>De atrás para adelante</h3>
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
          <p className="ok-text">
            Junta <strong>{L(b.preBoilHotL)} L</strong> en la olla antes de hervir (medido caliente) para tener {L(b.fermenterL)} L
            netos en el fermentador. Agua total aproximada: <strong>{L(b.totalWaterL)} L</strong>
            {' '}(pre-hervor en frío {L(b.preBoilColdL)} + grano {L(b.grainAbsorptionL)} + fondo de la tina {L(b.deadspaceL)}).
          </p>
          {bh.configured && (
            <>
              <h3>¿Entra en el brewhouse?</h3>
              {bh.checks.map((c) => (
                <p key={c.label} className={c.ok ? 'ok-text' : 'warn-text'}>
                  {c.ok ? '✓' : '✗'} {c.label}: necesitas {L(c.needL)} L, caben {L(c.usableL)} L
                  {c.ok ? '' : ` (te faltan ${L(c.needL - c.usableL)} L)`}. <small>{c.detail}.</small>
                </p>
              ))}
              {bh.maxBatchByKettleL !== null && (
                <p className={bh.maxBatchByKettleL >= b.fermenterL ? 'hint' : 'warn-text'}>
                  Con esta olla, este equipo y estos lúpulos, el lote máximo es de ~<strong>{L(bh.maxBatchByKettleL)} L</strong> netos al fermentador.
                  {bh.maxBatchByKettleL < b.fermenterL && ' Baja el lote, hierve menos tiempo, reduce la evaporación o haz el hervor en dos tandas.'}
                </p>
              )}
              <p className="hint">El agua de macerado sale de "Agua y sales" (automática: 3 L por kg de grano); si la cambias ahí, se revisa de nuevo.</p>
            </>
          )}
          {b.dryHopKg > 0 && (
            <p className="hint">
              El dry hop ({b.dryHopKg.toFixed(2)} kg) se queda con ~{L(b.dryHopLossL)} L de cerveza dentro del fermentador:
              al envasar tendrás ~{L(Math.max(0, b.fermenterL - b.dryHopLossL))} L antes de otras mermas.
            </p>
          )}
          <p className="hint">
            La altitud casi no cambia el volumen: baja el punto de ebullición (~93 °C en CDMX) y eso pesa en el amargor,
            no en los litros. Los valores sugeridos son proporcionales al lote; reemplázalos por lo que midas.
          </p>
        </>
      )}
    </section>
  );
}
