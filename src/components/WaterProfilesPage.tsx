import { useState } from 'react';
import type { Ion, WaterProfile, WaterSourceType } from '../lib/types';
import { loadWaterProfiles, saveWaterProfiles } from '../lib/storage';
import { ionBalance, SOURCE_TYPE_LABELS } from '../lib/water';
import { newId } from '../lib/id';
import { NumField } from './NumField';

const CATIONS: [Ion, string][] = [['ca', 'Calcio (Ca²⁺)'], ['mg', 'Magnesio (Mg²⁺)'], ['na', 'Sodio (Na⁺)']];
const ANIONS: [Ion, string][] = [['cl', 'Cloruros (Cl⁻)'], ['so4', 'Sulfatos (SO₄²⁻)'], ['hco3', 'Bicarbonatos (HCO₃⁻)']];

const emptyProfile = (): WaterProfile => ({
  id: newId(), name: '', sourceType: 'municipal', ph: 0, ca: 0, mg: 0, na: 0, cl: 0, so4: 0, hco3: 0,
});

/** Sección del menú "Perfil de agua": alta, edición y borrado de los análisis de agua del usuario. */
export function WaterProfilesPage() {
  const [profiles, setProfiles] = useState<WaterProfile[]>(() => {
    const list = loadWaterProfiles();
    if (list.every((p) => p.id)) return list;
    const withIds = list.map((p) => ({ ...p, id: p.id ?? newId() }));
    saveWaterProfiles(withIds);
    return withIds;
  });
  const [draft, setDraft] = useState<WaterProfile | null>(null);

  const persist = (next: WaterProfile[]) => {
    setProfiles(next);
    saveWaterProfiles(next);
  };

  const save = () => {
    if (!draft) return;
    const p = { ...draft, id: draft.id ?? newId(), name: draft.name.trim() || 'Perfil sin nombre' };
    persist(profiles.some((x) => x.id === p.id) ? profiles.map((x) => (x.id === p.id ? p : x)) : [...profiles, p]);
    setDraft(null);
  };

  const remove = (p: WaterProfile) => {
    if (window.confirm(`¿Borrar el perfil "${p.name}"? Las recetas que ya lo usan conservan sus valores.`)) {
      persist(profiles.filter((x) => x.id !== p.id));
    }
  };

  const setIon = (ion: Ion, v: number) => draft && setDraft({ ...draft, [ion]: v });
  const balance = draft ? ionBalance(draft) : null;
  const ionFields = (title: string, list: [Ion, string][]) => (
    <fieldset className="ions">
      <legend>{title} <small>mg/L</small></legend>
      <div className="grid">
        {list.map(([ion, label]) => (
          <label key={ion}>{label}<NumField value={draft![ion]} onChange={(v) => setIon(ion, v)} /></label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <h2 className="page-title">Perfil de agua</h2>
          {!draft && <button className="primary" onClick={() => setDraft(emptyProfile())}>+ Alimentar un nuevo perfil</button>}
        </div>
        <p className="hint">
          Carga aquí el análisis de tu agua (lo da tu proveedor o un laboratorio). Después, en cada receta,
          elígelo como agua de partida en la sección "Agua y sales".
        </p>
      </section>

      {draft && (
        <section className="card">
          <h2>{profiles.some((x) => x.id === draft.id) ? 'Editar perfil' : 'Nuevo perfil'}</h2>
          <div className="grid">
            <label>Nombre del perfil de agua
              <input value={draft.name} placeholder="Ej.: Llave de casa 2026"
                onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <label>Fuente de agua
              <select value={draft.sourceType ?? 'municipal'}
                onChange={(e) => setDraft({ ...draft, sourceType: e.target.value as WaterSourceType })}>
                {Object.entries(SOURCE_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>pH
              <NumField value={draft.ph ?? 0} placeholder="Ej.: 7.4" onChange={(v) => setDraft({ ...draft, ph: v })} />
            </label>
          </div>
          {ionFields('Cationes', CATIONS)}
          {ionFields('Aniones', ANIONS)}
          {balance && balance.cations + balance.anions > 0 && (
            <p className={balance.errorPct <= 10 ? 'ok-text' : 'warn-text'}>
              Balance iónico: cationes {balance.cations.toFixed(2)} mEq/L, aniones {balance.anions.toFixed(2)} mEq/L
              ({balance.errorPct.toFixed(0)} % de diferencia).
              {balance.errorPct > 10 && ' Revisa los datos: un análisis completo suele estar por debajo de 10 %.'}
            </p>
          )}
          <div className="row actions">
            <button className="primary" onClick={save}>Guardar perfil</button>
            <button onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Mis perfiles <small>{profiles.length}</small></h2>
        {profiles.length === 0 ? (
          <p className="hint">Todavía no tienes perfiles. Usa "Alimentar un nuevo perfil".</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nombre</th><th>Fuente</th><th>pH</th>
                <th>Ca²⁺</th><th>Mg²⁺</th><th>Na⁺</th><th>Cl⁻</th><th>SO₄²⁻</th><th>HCO₃⁻</th><th />
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p.id ?? p.name}>
                  <td>{p.name}</td>
                  <td>{p.sourceType ? SOURCE_TYPE_LABELS[p.sourceType] : '—'}</td>
                  <td className="num">{p.ph ? p.ph.toFixed(1) : '—'}</td>
                  {(['ca', 'mg', 'na', 'cl', 'so4', 'hco3'] as Ion[]).map((ion) => (
                    <td key={ion} className="num">{Math.round(p[ion])}</td>
                  ))}
                  <td className="row-actions">
                    <button onClick={() => setDraft({ ...p })}>Editar</button>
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
