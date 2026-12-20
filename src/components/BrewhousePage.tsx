import { useState } from 'react';
import { defaultEquipment, type EquipmentProfile } from '../lib/volumes';
import { DEFAULT_GRAIN_DISPLACEMENT_L_KG, DEFAULT_KETTLE_HEADSPACE_PCT } from '../lib/brewhouse';
import { newId } from '../lib/id';
import { NumField } from './NumField';

interface Props {
  profiles: EquipmentProfile[];
  onChange: (list: EquipmentProfile[]) => void;
}

type NumKey = Exclude<keyof EquipmentProfile, 'id' | 'name' | 'isDefault'>;
type Field = [NumKey, string, string, number];

const TANKS: Field[] = [
  ['hltCapacityL', 'Capacidad del HLT (L)', 'Tanque de agua caliente. Se llena dos veces: agua de macerado y después agua de lavado. 0 = no se revisa.', 0],
  ['hltDeadspaceL', 'Fondo muerto del HLT y tuberías (L)', 'Agua que queda en el fondo del HLT y en la tubería al macerador cuando la bomba ya no saca más. Mídelo: llena, vacía con la bomba y mide lo que queda.', 0],
  ['mashTunCapacityL', 'Capacidad del macerador (L)', 'Tiene que entrar el agua de macerado más el volumen del grano. 0 = no se revisa.', 0],
  ['kettleCapacityL', 'Capacidad de la olla de hervor / whirlpool (L)', 'Tiene que entrar el pre-hervor caliente dejando espacio libre. 0 = no se revisa.', 0],
  ['kettleHeadspacePct', 'Espacio libre en la olla (%)', 'Lo que dejas vacío para que no se derrame al romper el hervor. Típico 10 a 20 %.', DEFAULT_KETTLE_HEADSPACE_PCT],
];
const BOIL: Field[] = [
  ['evaporationLh', 'Evaporación (L/h)', 'Mídela: litros antes del hervor − litros al final, dividido entre las horas de hervor. Es el dato que más pesa.', 0],
  ['coolingShrinkPct', 'Contracción al enfriar (%)', 'El mosto a ~100 °C ocupa ~4 % más que frío.', 4],
  ['kettleLossL', 'Pérdida en olla / whirlpool (L)', 'Trub y fondo muerto: lo que queda en la olla cuando ya no sale más.', 0],
  ['hopAbsorptionLkg', 'Absorción del lúpulo (L por kg)', 'Mosto que se queda en el lúpulo de hervor y whirlpool. Pellets: hasta ~14 L/kg según BarthHaas.', 10],
  ['transferLossL', 'Pérdida en mangueras e intercambiador (L)', 'Lo que se queda en bomba, mangueras y enfriador camino al fermentador.', 0],
];
const MASH: Field[] = [
  ['mashTunDeadspaceL', 'Fondo muerto del macerador (L)', 'Lo que queda bajo el falso fondo y no llega a la olla.', 0],
  ['grainAbsorptionLkg', 'Absorción del grano (L por kg)', 'Agua que se queda en el bagazo. Típico: ~1 L/kg.', 1],
  ['grainDisplacementLkg', 'Volumen del grano en el macerado (L por kg)', 'Cuánto sube el nivel por cada kg de grano, además del agua. Típico ~0.67 L/kg.', DEFAULT_GRAIN_DISPLACEMENT_L_KG],
];

const val = (p: EquipmentProfile, k: NumKey, def: number) => p[k] ?? def;

/** Menú "Brewhouse": los perfiles de equipo que usan las recetas para calcular volúmenes y revisar capacidades. */
export function BrewhousePage({ profiles, onChange }: Props) {
  const [draft, setDraft] = useState<EquipmentProfile | null>(null);

  const save = () => {
    if (!draft) return;
    const p = { ...draft, id: draft.id ?? newId(), name: draft.name.trim() || 'Brewhouse sin nombre' };
    let next = profiles.some((x) => x.id === p.id) ? profiles.map((x) => (x.id === p.id ? p : x)) : [...profiles, p];
    if (p.isDefault) next = next.map((x) => ({ ...x, isDefault: x.id === p.id }));
    if (!next.some((x) => x.isDefault)) next = next.map((x, i) => ({ ...x, isDefault: i === 0 }));
    onChange(next);
    setDraft(null);
  };

  const makeDefault = (p: EquipmentProfile) => onChange(profiles.map((x) => ({ ...x, isDefault: x.id === p.id })));

  const remove = (p: EquipmentProfile) => {
    if (!window.confirm(`¿Borrar el brewhouse "${p.name}"? Las recetas que lo usan conservan una copia de sus datos.`)) return;
    const rest = profiles.filter((x) => x.id !== p.id);
    onChange(rest.some((x) => x.isDefault) ? rest : rest.map((x, i) => ({ ...x, isDefault: i === 0 })));
  };

  const fields = (title: string, note: string, list: Field[]) => (
    <fieldset className="ions">
      <legend>{title} <small>{note}</small></legend>
      <div className="grid">
        {list.map(([k, label, help, def]) => (
          <label key={k} title={help}>{label}
            <NumField value={val(draft!, k, def)} onChange={(n) => setDraft({ ...draft!, [k]: n })} />
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <h2 className="page-title">Brewhouse</h2>
          {!draft && (
            <button className="primary" onClick={() => setDraft({ ...defaultEquipment(20), name: '', isDefault: profiles.length === 0 })}>
              + Configurar un brewhouse
            </button>
          )}
        </div>
        <p className="hint">
          Aquí cargas los datos de tu equipo una sola vez: tanques, evaporación y pérdidas. Cada receta elige un
          brewhouse y con él calcula el volumen antes del hervor, el agua total y si el lote entra en los tanques.
          Si cambias un brewhouse, se actualizan todas las recetas que lo usan. Las recetas nuevas usan el predeterminado.
        </p>
      </section>

      {draft && (
        <section className="card">
          <h2>{profiles.some((x) => x.id === draft.id) ? 'Editar brewhouse' : 'Nuevo brewhouse'}</h2>
          <div className="grid">
            <label>Nombre
              <input value={draft.name} placeholder="Ej.: Brewhouse 3 × 500 L"
                onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <label className="check">
              <input type="checkbox" checked={!!draft.isDefault} onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })} />
              Predeterminado para recetas nuevas
            </label>
          </div>
          {fields('Tanques', 'capacidad total de cada uno', TANKS)}
          {fields('Hervor y enfriado', 'mídelos en tu equipo', BOIL)}
          {fields('Macerado', 'agua que se queda en la tina', MASH)}
          <div className="row actions">
            <button className="primary" onClick={save}>Guardar brewhouse</button>
            <button onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Mis brewhouses <small>{profiles.length}</small></h2>
        {profiles.length === 0 ? (
          <p className="hint">Todavía no tienes ninguno. Usa "Configurar un brewhouse".</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nombre</th><th>HLT</th><th>Macerador</th><th>Olla</th><th>Evaporación</th><th>Pérdidas olla + mangueras</th><th />
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}{p.isDefault && <small> · predeterminado</small>}</td>
                  <td className="num">{p.hltCapacityL ? `${p.hltCapacityL} L` : '—'}</td>
                  <td className="num">{p.mashTunCapacityL ? `${p.mashTunCapacityL} L` : '—'}</td>
                  <td className="num">{p.kettleCapacityL ? `${p.kettleCapacityL} L` : '—'}</td>
                  <td className="num">{p.evaporationLh} L/h</td>
                  <td className="num">{(p.kettleLossL + p.transferLossL).toFixed(1)} L</td>
                  <td className="row-actions">
                    <button onClick={() => setDraft({ ...p })}>Editar</button>
                    {!p.isDefault && <button onClick={() => makeDefault(p)}>Predeterminar</button>}
                    <button className="danger" onClick={() => remove(p)}>Borrar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
