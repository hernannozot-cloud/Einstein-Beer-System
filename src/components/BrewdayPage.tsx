import { useState } from 'react';
import type { Recipe } from '../lib/types';
import {
  BATCH_STATUS_LABELS, READING_STAGE_LABELS, batchResults, newBatch, newReading, planFromRecipe, sortedReadings,
  type Batch, type BatchMeasured, type BatchReading, type BatchStatus, type ReadingStage,
} from '../lib/batches';
import { BJCP_STYLES, findStyle } from '../lib/styles';
import { NumField } from './NumField';

interface Props {
  batches: Batch[];
  recipes: Recipe[];
  onChange: (list: Batch[]) => void;
}

type MKey = keyof BatchMeasured;
type MField = [MKey, string, string];

const MASH: MField[] = [
  ['mashWaterL', 'Agua de macerado (L)', ''],
  ['mashTempC', 'Temperatura de macerado (°C)', 'Temperatura del macerado ya con el grano, no la del agua.'],
  ['mashPh', 'pH de macerado', 'Mídelo a los 10–15 min, con la muestra enfriada a temperatura ambiente.'],
  ['mashMin', 'Tiempo de macerado (min)', ''],
  ['spargeWaterL', 'Agua de lavado (L)', ''],
  ['spargeTempC', 'Temperatura de lavado (°C)', ''],
];
const BOIL: MField[] = [
  ['preBoilL', 'Volumen pre-hervor (L, caliente)', 'Nivel en la olla antes de hervir.'],
  ['preBoilSg', 'Densidad pre-hervor (SG)', 'Ej.: 1.045. Corrige por temperatura o mide en frío.'],
  ['boilMin', 'Tiempo de hervor (min)', ''],
  ['postBoilL', 'Volumen al final del hervor (L, caliente)', 'Nivel en la olla al apagar el fuego.'],
];
const FERMENTER: MField[] = [
  ['og', 'OG medida (SG)', 'Densidad del mosto ya en el fermentador. Ej.: 1.052.'],
  ['fermenterL', 'Litros al fermentador', ''],
  ['pitchTempC', 'Temperatura de inoculación (°C)', ''],
];
const FINAL: MField[] = [
  ['fg', 'FG medida (SG)', 'Densidad final, cuando ya no baja en 2–3 días seguidos.'],
  ['finalPh', 'pH final', ''],
  ['packagedL', 'Litros envasados', 'Lo que realmente salió en barriles o botellas.'],
];

const STATUSES = Object.keys(BATCH_STATUS_LABELS) as BatchStatus[];
const STAGES = Object.keys(READING_STAGE_LABELS) as ReadingStage[];

const sg = (n: number) => (n > 0 ? n.toFixed(3) : '—');
const num = (n: number, d = 1, unit = '') => (n > 0 ? `${n.toFixed(d)}${unit}` : '—');
const diff = (real: number, plan: number, d: number) => {
  if (!(real > 0) || !(plan > 0)) return '';
  const x = real - plan;
  return `${x > 0 ? '+' : ''}${x.toFixed(d)}`;
};

/** Menú "Brewday": registro de cada lote producido, con lo planeado por la receta frente a lo medido. */
export function BrewdayPage({ batches, recipes, onChange }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [recipeId, setRecipeId] = useState<string>(recipes[0]?.id ?? '');
  const open = batches.find((b) => b.id === openId);

  const create = () => {
    const b = newBatch(batches, recipes.find((r) => r.id === recipeId));
    onChange([b, ...batches]);
    setOpenId(b.id);
  };

  const save = (b: Batch) =>
    onChange(batches.map((x) => (x.id === b.id ? { ...b, updatedAt: new Date().toISOString() } : x)));

  const remove = (b: Batch) => {
    if (!window.confirm(`¿Borrar el lote ${b.code}? Se pierden todas sus mediciones.`)) return;
    onChange(batches.filter((x) => x.id !== b.id));
    setOpenId(null);
  };

  if (open) {
    return <BatchEditor batch={open} recipes={recipes} onChange={save} onBack={() => setOpenId(null)} onDelete={() => remove(open)} />;
  }

  const sorted = [...batches].sort((a, b) => b.date.localeCompare(a.date) || b.code.localeCompare(a.code));

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <h2 className="page-title">Brewday</h2>
        </div>
        <p className="hint">
          Aquí registras cada lote que produces: fecha, receta, estilo y tamaño, y vas anotando lo que mides el día de
          cocción y durante la fermentación (pH, densidades, temperaturas, niveles y volúmenes). La app compara contra
          lo que planeaba la receta y calcula el alcohol, la atenuación, la eficiencia y la evaporación reales.
        </p>
        <div className="row actions brewday-new">
          <label>Receta del lote
            <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
              {recipes.map((r) => <option key={r.id} value={r.id}>{r.name || 'Sin nombre'} · {r.batchSizeL} L</option>)}
              <option value="">Sin receta (cargo los datos a mano)</option>
            </select>
          </label>
          <button className="primary" onClick={create}>+ Nuevo lote</button>
        </div>
      </section>

      <section className="card">
        <h2>Lotes <small>{batches.length}</small></h2>
        {batches.length === 0 ? (
          <p className="hint">Todavía no registraste ningún lote. Elige una receta y usa "Nuevo lote".</p>
        ) : (
          <table className="malt-table">
            <thead>
              <tr>
                <th>Lote</th><th>Fecha</th><th>Receta</th><th>Estilo</th><th>L</th><th>Estado</th>
                <th>OG</th><th>FG / actual</th><th>ABV</th><th>Eficiencia</th><th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((b) => {
                const res = batchResults(b);
                return (
                  <tr key={b.id}>
                    <td><strong>{b.code}</strong></td>
                    <td>{b.date}</td>
                    <td>{b.recipeName || '—'}</td>
                    <td>{b.styleId || '—'}</td>
                    <td className="num">{b.batchSizeL}</td>
                    <td><span className={`status status-${b.status}`}>{BATCH_STATUS_LABELS[b.status]}</span></td>
                    <td className="num">{sg(res.og)}</td>
                    <td className="num">{sg(res.gravity)}{res.gravity > 0 && !res.final ? ' *' : ''}</td>
                    <td className="num">{num(res.abv, 1, ' %')}</td>
                    <td className="num">{num(res.efficiency, 0, ' %')}</td>
                    <td className="row-actions"><button onClick={() => setOpenId(b.id)}>Abrir</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {batches.some((b) => { const r = batchResults(b); return r.gravity > 0 && !r.final; }) && (
          <p className="hint">* Densidad de la última medición: la fermentación todavía no tiene FG final.</p>
        )}
      </section>
    </div>
  );
}

interface EditorProps {
  batch: Batch;
  recipes: Recipe[];
  onChange: (b: Batch) => void;
  onBack: () => void;
  onDelete: () => void;
}

function BatchEditor({ batch: b, recipes, onChange, onBack, onDelete }: EditorProps) {
  const set = <K extends keyof Batch>(k: K, v: Batch[K]) => onChange({ ...b, [k]: v });
  const setM = (k: MKey, v: number) => onChange({ ...b, measured: { ...b.measured, [k]: v } });
  const setReading = (id: string, patch: Partial<BatchReading>) =>
    onChange({ ...b, readings: b.readings.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const recipe = recipes.find((r) => r.id === b.recipeId);
  const p = b.plan;
  const res = batchResults(b);

  const chooseRecipe = (id: string) => {
    const rec = recipes.find((r) => r.id === id);
    if (!rec) { onChange({ ...b, recipeId: undefined, plan: undefined }); return; }
    onChange({ ...b, recipeId: rec.id, recipeName: rec.name, styleId: rec.styleId, batchSizeL: rec.batchSizeL, plan: planFromRecipe(rec) });
  };

  const replan = () => recipe && onChange({ ...b, recipeName: recipe.name, plan: planFromRecipe(recipe, b.batchSizeL) });

  const fields = (title: string, note: string, list: MField[]) => (
    <fieldset className="ions">
      <legend>{title} <small>{note}</small></legend>
      <div className="grid">
        {list.map(([k, label, help]) => (
          <label key={k} title={help}>{label}
            <NumField value={b.measured[k]} onChange={(n) => setM(k, n)} />
          </label>
        ))}
      </div>
    </fieldset>
  );

  // [etiqueta, planeado, real, decimales, unidad]
  const rows: [string, number, number, number, string][] = [
    ['OG', p?.og ?? 0, res.og, 3, ''],
    [res.final || !res.gravity ? 'FG' : 'Densidad actual', p?.fg ?? 0, res.gravity, 3, ''],
    ['Alcohol (ABV)', p?.abv ?? 0, res.abv, 2, ' %'],
    ['Atenuación aparente', p && p.og > 1 ? ((p.og - p.fg) / (p.og - 1)) * 100 : 0, res.attenuation, 1, ' %'],
    ['pH de macerado', p?.mashPh ?? 0, b.measured.mashPh, 2, ''],
    ['Agua de macerado', p?.mashWaterL ?? 0, b.measured.mashWaterL, 1, ' L'],
    ['Agua de lavado', p?.spargeWaterL ?? 0, b.measured.spargeWaterL, 1, ' L'],
    ['Volumen pre-hervor', p?.preBoilL ?? 0, b.measured.preBoilL, 1, ' L'],
    ['Densidad pre-hervor', p?.preBoilSg ?? 0, b.measured.preBoilSg, 3, ''],
    ['Volumen al final del hervor', p?.postBoilL ?? 0, b.measured.postBoilL, 1, ' L'],
    ['Evaporación', p?.evaporationLh ?? 0, res.evaporationLh, 1, ' L/h'],
    ['Litros al fermentador', p?.fermenterL ?? 0, b.measured.fermenterL, 1, ' L'],
    ['Eficiencia pre-hervor', p?.efficiency ?? 0, res.preBoilEfficiency, 1, ' %'],
    ['Eficiencia al fermentador', p?.efficiency ?? 0, res.efficiency, 1, ' %'],
  ];
  const fmt = (n: number, d: number, unit: string) => (n > 0 ? `${n.toFixed(d)}${unit}` : '—');

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <button onClick={onBack}>← Lotes</button>
          <h2 className="page-title">Lote {b.code || 'sin número'}</h2>
          <button className="danger" onClick={onDelete}>Borrar lote</button>
        </div>
        <div className="grid">
          <label>Número de lote<input value={b.code} onChange={(e) => set('code', e.target.value)} /></label>
          <label>Fecha de cocción<input type="date" value={b.date} onChange={(e) => set('date', e.target.value)} /></label>
          <label>Estado
            <select value={b.status} onChange={(e) => set('status', e.target.value as BatchStatus)}>
              {STATUSES.map((s) => <option key={s} value={s}>{BATCH_STATUS_LABELS[s]}</option>)}
            </select>
          </label>
          <label>Cervecero<input value={b.brewer} placeholder="Quién cocinó" onChange={(e) => set('brewer', e.target.value)} /></label>
          <label>Receta
            <select value={recipe ? recipe.id : ''} onChange={(e) => chooseRecipe(e.target.value)}>
              {!recipe && <option value="">{b.recipeId ? `${b.recipeName} (receta borrada)` : 'Sin receta'}</option>}
              {recipes.map((r) => <option key={r.id} value={r.id}>{r.name || 'Sin nombre'}</option>)}
            </select>
          </label>
          {!recipe && (
            <label>Nombre de la cerveza<input value={b.recipeName} onChange={(e) => set('recipeName', e.target.value)} /></label>
          )}
          <label>Estilo BJCP 2021
            <select value={b.styleId} onChange={(e) => set('styleId', e.target.value)}>
              {!findStyle(b.styleId) && <option value={b.styleId}>{b.styleId || 'Elegir…'}</option>}
              {BJCP_STYLES.map((s) => <option key={s.id} value={s.id}>{s.id} · {s.name}</option>)}
            </select>
          </label>
          <label>Tamaño del lote (L)<NumField value={b.batchSizeL} onChange={(v) => set('batchSizeL', v)} /></label>
        </div>
        {recipe && p && Math.abs(p.fermenterL - b.batchSizeL) > 0.05 && (
          <p className="warn-text">
            Lo planeado es para {p.fermenterL} L y el lote es de {b.batchSizeL} L.{' '}
            <button onClick={replan}>Recalcular lo planeado para {b.batchSizeL} L</button>
          </p>
        )}
      </section>

      <section className="card">
        <h2>Planeado vs real <small>{p ? `según la receta ${b.recipeName}` : 'sin receta: solo lo medido'}</small></h2>
        <table className="plan-vs-real">
          <thead><tr><th /><th className="num">Planeado</th><th className="num">Real</th><th className="num">Diferencia</th></tr></thead>
          <tbody>
            {rows.map(([label, plan, real, d, unit]) => (
              <tr key={label}>
                <td>{label}</td>
                <td className="num">{fmt(plan, d, unit)}</td>
                <td className="num"><strong>{fmt(real, d, unit)}</strong></td>
                <td className="num">{diff(real, plan, d)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          La eficiencia real compara los puntos de azúcar medidos (densidad × litros) contra los que planeaba la receta.
          Si la evaporación o la eficiencia reales se repiten lote tras lote, cárgalas en el Brewhouse y en la receta.
          {recipe && <> Lo planeado se copió al crear el lote; si cambiaste la receta, <button className="link-btn" onClick={replan}>vuelve a copiarlo</button>.</>}
        </p>
      </section>

      <section className="card">
        <h2>Día de cocción <small>0 o vacío = no medido</small></h2>
        {fields('Macerado y lavado', '', MASH)}
        {fields('Hervor', 'niveles en la olla', BOIL)}
        {fields('Fermentador', 'mosto frío', FERMENTER)}
        {fields('Final', 'al terminar la fermentación y al envasar', FINAL)}
      </section>

      <section className="card">
        <div className="row head">
          <h2 className="page-title">Mediciones <small>{b.readings.length}</small></h2>
          <button className="primary" onClick={() => onChange({ ...b, readings: [...b.readings, newReading(b.readings.length ? 'fermentation' : 'mash')] })}>
            + Agregar medición
          </button>
        </div>
        <p className="hint">
          Para todo lo que vas midiendo con fecha y hora: seguimiento de densidad y temperatura en fermentación, pH,
          niveles de los tanques, etc. La última densidad de fermentación se usa para el alcohol al momento.
        </p>
        {b.readings.length > 0 && (
          <table className="readings-table">
            <thead>
              <tr><th>Fecha y hora</th><th>Etapa</th><th>Densidad (SG)</th><th>Temp. (°C)</th><th>pH</th><th>Volumen (L)</th><th>Nota</th><th /></tr>
            </thead>
            <tbody>
              {sortedReadings(b).map((x) => (
                <tr key={x.id}>
                  <td><input type="datetime-local" value={x.at} onChange={(e) => setReading(x.id, { at: e.target.value })} /></td>
                  <td>
                    <select value={x.stage} onChange={(e) => setReading(x.id, { stage: e.target.value as ReadingStage })}>
                      {STAGES.map((s) => <option key={s} value={s}>{READING_STAGE_LABELS[s]}</option>)}
                    </select>
                  </td>
                  <td><NumField value={x.sg} onChange={(n) => setReading(x.id, { sg: n })} /></td>
                  <td><NumField value={x.tempC} onChange={(n) => setReading(x.id, { tempC: n })} /></td>
                  <td><NumField value={x.ph} onChange={(n) => setReading(x.id, { ph: n })} /></td>
                  <td><NumField value={x.volumeL} onChange={(n) => setReading(x.id, { volumeL: n })} /></td>
                  <td><input value={x.note} onChange={(e) => setReading(x.id, { note: e.target.value })} /></td>
                  <td>
                    <button className="icon" title="Quitar" onClick={() => onChange({ ...b, readings: b.readings.filter((y) => y.id !== x.id) })}>×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h2>Notas</h2>
        <textarea rows={4} value={b.notes} placeholder="Problemas, cambios a la receta, catas…" onChange={(e) => set('notes', e.target.value)} />
      </section>
    </div>
  );
}
