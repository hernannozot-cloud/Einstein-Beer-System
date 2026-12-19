import { useState } from 'react';
import type { Ion, Recipe, SaltAdditions, WaterProfile, WaterSettings } from '../lib/types';
import {
  computeWater, defaultWater, IONS, ION_LABELS, ratioDescription, SALT_NAMES, suggestSalts, type Salt,
} from '../lib/water';
import { SOURCE_PROFILES, TARGET_PROFILES } from '../data/waterProfiles';
import { loadWaterProfiles, saveWaterProfiles } from '../lib/storage';
import { NumField } from './NumField';
import { newId } from '../lib/id';

interface Props {
  recipe: Recipe;
  onChange: (w: WaterSettings) => void;
}

const fmt = (n: number, d = 0) => (Number.isFinite(n) ? n.toFixed(d) : '∞');

export function WaterPanel({ recipe, onChange }: Props) {
  const w = recipe.water ?? defaultWater();
  const rep = computeWater(recipe);
  const [custom, setCustom] = useState<WaterProfile[]>(loadWaterProfiles);

  const set = (patch: Partial<WaterSettings>) => onChange({ ...w, ...patch });
  const setIon = (which: 'source' | 'target', ion: Ion, v: number) => set({ [which]: { ...w[which], [ion]: v } });
  const setSalt = (salt: Salt, g: number) => set({ salts: { ...w.salts, [salt]: g } });

  // Valor de cada opción: "grupo:índice", para que nombres repetidos no se confundan.
  const lists: Record<string, WaterProfile[]> = { c: custom, s: SOURCE_PROFILES, t: TARGET_PROFILES };
  const pick = (which: 'source' | 'target', key: string) => {
    const [g, i] = key.split(':');
    const p = lists[g]?.[Number(i)];
    if (p) set({ [which]: { ...p } });
  };

  /** Guarda (o actualiza, si ya vino de "Mis perfiles") el perfil en la sección Perfil de agua. */
  const saveProfile = (which: 'source' | 'target') => {
    const p = w[which];
    const fresh = loadWaterProfiles();
    const existing = p.id && fresh.some((x) => x.id === p.id);
    const saved: WaterProfile = { ...p, id: existing ? p.id : newId(), name: p.name.trim() || 'Mi perfil' };
    const next = existing ? fresh.map((x) => (x.id === saved.id ? saved : x)) : [...fresh, saved];
    setCustom(next);
    saveWaterProfiles(next);
    set({ [which]: saved });
  };

  const profileSelect = (which: 'source' | 'target') => {
    const groups = which === 'source'
      ? [['c', 'Mis perfiles de agua'], ['s', 'Agua de partida (ejemplos)'], ['t', 'Objetivos']]
      : [['c', 'Mis perfiles de agua'], ['t', 'Objetivos'], ['s', 'Agua de partida (ejemplos)']];
    return (
      <select value="" onChange={(e) => pick(which, e.target.value)}>
        <option value="">Cargar perfil…</option>
        {groups.filter(([g]) => lists[g].length).map(([g, label]) => (
          <optgroup key={g} label={label}>
            {lists[g].map((p, i) => <option key={`${g}:${i}`} value={`${g}:${i}`}>{p.name}</option>)}
          </optgroup>
        ))}
      </select>
    );
  };

  const ph = rep.mashPh;
  const phOk = ph && ph.ph >= 5.2 && ph.ph <= 5.6;
  const salts = Object.keys(SALT_NAMES) as Salt[];
  const totalSalts = (s: SaltAdditions) => salts.reduce((a, k) => a + s[k], 0);

  return (
    <section className="card water">
      <h2>Agua y sales <small>{fmt(rep.totalL, 1)} L en total</small></h2>

      <div className="grid">
        <label>Agua de macerado (L)
          <NumField value={w.mashL} placeholder={`auto: ${fmt(rep.mashL, 1)}`} onChange={(v) => set({ mashL: v })} />
        </label>
        <label>Agua de lavado (L)
          <NumField value={w.spargeL} placeholder={`auto: ${fmt(rep.spargeL, 1)}`} onChange={(v) => set({ spargeL: v })} />
        </label>
      </div>
      <p className="hint">
        Tu agua de partida la das de alta en <strong>Perfil de agua</strong> (menú de la izquierda) y la cargas aquí.
        Automático: macerado a 3 L/kg de grano; lavado = pre-hervor + 1 L/kg que retiene el grano − macerado.
      </p>

      <table className="water-table">
        <thead>
          <tr>
            <th>ppm</th>
            <th>Partida {profileSelect('source')}</th>
            <th>Objetivo {profileSelect('target')}</th>
            <th>Resultante</th>
            <th>Dif.</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Nombre</td>
            <td><input value={w.source.name} onChange={(e) => set({ source: { ...w.source, name: e.target.value } })} /></td>
            <td><input value={w.target.name} onChange={(e) => set({ target: { ...w.target, name: e.target.value } })} /></td>
            <td /><td />
          </tr>
          {IONS.map((ion) => {
            const diff = Math.round(rep.result[ion] - w.target[ion]) || 0;
            const cls = Math.abs(diff) <= Math.max(5, w.target[ion] * 0.1) ? 'ok-text' : diff > 0 ? 'warn-text' : 'low-text';
            return (
              <tr key={ion}>
                <td>{ION_LABELS[ion]}</td>
                <td><NumField value={w.source[ion]} onChange={(v) => setIon('source', ion, v)} /></td>
                <td><NumField value={w.target[ion]} onChange={(v) => setIon('target', ion, v)} /></td>
                <td className="num">{fmt(rep.result[ion])}</td>
                <td className={`num ${cls}`}>{diff > 0 ? '+' : ''}{fmt(diff)}</td>
              </tr>
            );
          })}
          <tr>
            <td />
            <td><button onClick={() => saveProfile('source')}>Guardar en mis perfiles</button></td>
            <td><button onClick={() => saveProfile('target')}>Guardar en mis perfiles</button></td>
            <td /><td />
          </tr>
        </tbody>
      </table>

      <h3>Sales <small>gramos</small></h3>
      <table>
        <thead><tr><th>Sal</th><th>Total</th><th>Macerado</th><th>Lavado</th></tr></thead>
        <tbody>
          {salts.map((s) => (
            <tr key={s}>
              <td>{SALT_NAMES[s]}</td>
              <td><NumField value={w.salts[s]} onChange={(v) => setSalt(s, v)} /></td>
              <td className="num">{fmt(rep.saltsMash[s], 2)}</td>
              <td className="num">{fmt(rep.saltsSparge[s], 2)}</td>
            </tr>
          ))}
          <tr>
            <td><strong>Total</strong></td>
            <td>{fmt(totalSalts(w.salts), 2)}</td>
            <td className="num">{fmt(totalSalts(rep.saltsMash), 2)}</td>
            <td className="num">{fmt(totalSalts(rep.saltsSparge), 2)}</td>
          </tr>
        </tbody>
      </table>
      <button className="primary" disabled={rep.totalL <= 0}
        onClick={() => set({ salts: suggestSalts(w.source, w.target, rep.totalL) })}>
        Calcular sales para el objetivo
      </button>
      <p className="hint">
        Las sales se reparten entre macerado y lavado según el volumen de cada uno, así las dos aguas quedan iguales.
        Las sales solo suben iones: si el objetivo pide menos que tu agua de partida, diluye con agua destilada.
        El calcio queda como resultado del yeso y el cloruro de calcio; ajústalo a mano si hace falta.
      </p>

      <div className="metrics water-metrics">
        <div className="metric">
          <div className="metric-label">Sulfato / cloruro</div>
          <div className="metric-value">{fmt(rep.ratio, 2)}</div>
          <div className="metric-range">{ratioDescription(rep.ratio)}</div>
        </div>
        <div className="metric">
          <div className="metric-label">Alcalinidad residual</div>
          <div className="metric-value">{ph ? fmt(ph.residualAlkalinity) : '—'}</div>
          <div className="metric-range">ppm como CaCO₃</div>
        </div>
        <div className={`metric ${ph ? (phOk ? 'ok' : ph.ph > 5.6 ? 'high' : 'low') : ''}`}>
          <div className="metric-label">pH de macerado estimado</div>
          <div className="metric-value">{ph ? fmt(ph.ph, 2) : '—'}</div>
          <div className="metric-range">{ph ? `sin ácido ${fmt(ph.phWithoutAcid, 2)} · ideal 5.2–5.6` : 'agrega maltas'}</div>
        </div>
      </div>

      <div className="grid">
        <label>Ácido láctico al macerado (mL)
          <NumField value={w.lacticMl} onChange={(v) => set({ lacticMl: v })} />
        </label>
        <label>Concentración del láctico (%)
          <NumField value={w.lacticPct} onChange={(v) => set({ lacticPct: v })} />
        </label>
        <label>pH objetivo
          <NumField value={w.targetMashPh} onChange={(v) => set({ targetMashPh: v })} />
        </label>
        <button disabled={!ph} onClick={() => set({ lacticMl: rep.lacticSuggestedMl })}>
          Usar {fmt(rep.lacticSuggestedMl, 1)} mL sugeridos
        </button>
      </div>
      <p className="hint">
        El pH se estima con un modelo simplificado: pH de cada malta en agua destilada (según su tipo y color) más
        el efecto de la alcalinidad residual y del ácido. Espera un error de ±0.1–0.2: confírmalo con un pHmetro.
        Las maltas se clasifican por nombre (caramelo, tostada, base).
      </p>
    </section>
  );
}
