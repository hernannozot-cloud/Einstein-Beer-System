import { useState } from 'react';
import type { Fermentable, FermentableType, Hop, HopForm, HopUse, HopVariety, Malt, Recipe, Yeast } from '../lib/types';
import { computeRecipe, hopIbu, srmToHex } from '../lib/calc';
import { BJCP_STYLES, findStyle } from '../lib/styles';
import { scaleRecipe } from '../lib/scale';
import { YEASTS } from '../data/ingredients';
import { alphaOutOfRange, checkHops, findHop, HOP_FORM_LABELS, hopToRecipe } from '../lib/hops';
import { MaltPicker } from './MaltPicker';
import { checkMalts, findMalt, MIN_DIASTATIC_LINTNER, maltToFermentable } from '../lib/malts';
import { NumField } from './NumField';
import { applyGrainTarget, DEFAULT_GRAIN_BILL, effectiveTarget, pctFromKg, pctSum, targetOg, type GrainBillSettings } from '../lib/grainBill';
import { StylePanel } from './StylePanel';
import { WaterPanel } from './WaterPanel';
import { CostPanel } from './CostPanel';

interface Props {
  recipe: Recipe;
  /** Catálogo de maltas del usuario (sección Maltas). */
  malts: Malt[];
  /** Catálogo de lúpulos del usuario (sección Lúpulos). */
  hopCatalog: HopVariety[];
  onMaltsChange: (m: Malt[]) => void;
  onHopsChange: (h: HopVariety[]) => void;
  onChange: (r: Recipe) => void;
  onCreate: (r: Recipe) => void;
  onDelete: () => void;
}

const FERM_TYPES: Record<FermentableType, string> = {
  grain: 'Grano', adjunct: 'Adjunto macerado', extract: 'Extracto', sugar: 'Azúcar',
};
const HOP_USES: Record<HopUse, string> = { boil: 'Hervor', whirlpool: 'Whirlpool', dryhop: 'Dry hop' };

export function RecipeEditor({ recipe: r, malts, hopCatalog, onMaltsChange, onHopsChange, onChange, onCreate, onDelete }: Props) {
  const stats = computeRecipe(r);
  const style = findStyle(r.styleId);
  // En modo "por objetivo" cualquier cambio (lote, eficiencia, estilo, levadura, %) recalcula los kg.
  const commit = (next: Recipe) => onChange(applyGrainTarget(next));
  const set = <K extends keyof Recipe>(k: K, v: Recipe[K]) => commit({ ...r, [k]: v });
  const gb = r.grainBill ?? DEFAULT_GRAIN_BILL;
  const byTarget = gb.mode === 'target';
  const setGb = (patch: Partial<GrainBillSettings>) => {
    const next = { ...gb, ...patch };
    // Al pasar de manual a objetivo, los % salen de los kg que ya tenía la receta.
    const fermentables = patch.mode === 'target' && !byTarget ? pctFromKg(r.fermentables) : r.fermentables;
    commit({ ...r, grainBill: next, fermentables });
  };
  const target = effectiveTarget(r, gb);
  const tOg = targetOg(r, gb);
  const sumPct = pctSum(r.fermentables);

  const setFerm = (id: string, patch: Partial<Fermentable>) =>
    set('fermentables', r.fermentables.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const setHop = (id: string, patch: Partial<Hop>) =>
    set('hops', r.hops.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  const setYeast = (patch: Partial<Yeast>) => set('yeast', { ...r.yeast, ...patch });

  const addFerm = (id: string) => {
    const m = malts.find((x) => x.id === id);
    if (m) set('fermentables', [...r.fermentables, { ...maltToFermentable(m, byTarget ? 0 : 1), pct: byTarget ? 0 : undefined }]);
  };
  const maltCheck = checkMalts(r.fermentables, malts);
  const addHop = (id: string) => {
    const v = hopCatalog.find((x) => x.id === id);
    if (v) set('hops', [...r.hops, hopToRecipe(v)]);
  };
  const hopCheck = checkHops(r.hops, hopCatalog);
  const pickYeast = (name: string) => {
    const t = YEASTS.find((y) => y.name === name);
    if (t) setYeast({ ...t, amount: t.form === 'dry' ? 11.5 : 1 });
  };

  const [scaleTo, setScaleTo] = useState(r.batchSizeL);
  const [scaleEff, setScaleEff] = useState(r.efficiency);

  const pitchOk = stats.pitch.cellsPitchedB >= stats.pitch.cellsNeededB * 0.9;
  const unitLabel = r.yeast.form === 'dry' ? 'g' : 'sobres';

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <input className="title" value={r.name} onChange={(e) => set('name', e.target.value)} aria-label="Nombre" />
          <button
            className="danger"
            onClick={() => window.confirm(`¿Borrar "${r.name}"?`) && onDelete()}
          >Borrar</button>
        </div>
        <div className="grid">
          <label>Estilo BJCP 2021
            <select value={r.styleId} onChange={(e) => set('styleId', e.target.value)}>
              {BJCP_STYLES.map((s) => <option key={s.id} value={s.id}>{s.id} · {s.name}</option>)}
            </select>
          </label>
          <label>Lote al fermentador (L)<NumField value={r.batchSizeL} onChange={(v) => set('batchSizeL', v)} /></label>
          <label>Volumen pre-hervor (L)<NumField value={r.boilSizeL} onChange={(v) => set('boilSizeL', v)} /></label>
          <label>Eficiencia de macerado (%)<NumField value={r.efficiency} onChange={(v) => set('efficiency', v)} /></label>
        </div>
      </section>

      <StylePanel stats={stats} style={style} />

      <section className="card">
        <h2>Maltas y fermentables <small>{stats.totalGrainKg.toFixed(2)} kg</small></h2>
        <div className="grid">
          <label>¿Cómo defino las cantidades?
            <select value={gb.mode} onChange={(e) => setGb({ mode: e.target.value as GrainBillSettings['mode'] })}>
              <option value="manual">Cargo los kg a mano</option>
              <option value="target">La app los calcula (por objetivo)</option>
            </select>
          </label>
          {byTarget && (
            <>
              <label>Objetivo
                <select value={gb.targetType} onChange={(e) => setGb({ targetType: e.target.value as GrainBillSettings['targetType'], targetValue: 0 })}>
                  <option value="abv">% de alcohol (ABV)</option>
                  <option value="og">Densidad original (OG)</option>
                </select>
              </label>
              <label>{gb.targetType === 'abv' ? 'ABV objetivo (%)' : 'OG objetivo'}
                <NumField value={gb.targetValue}
                  placeholder={target?.fromStyle ? `estilo: ${target.value.toFixed(gb.targetType === 'og' ? 3 : 2)}` : 'escribe un valor'}
                  onChange={(v) => setGb({ targetValue: v })} />
              </label>
            </>
          )}
        </div>
        {byTarget && (
          <p className={tOg && Math.abs(sumPct - 100) < 0.05 ? 'hint' : 'warn-text'}>
            {!tOg
              ? 'Este estilo no tiene rango en la guía BJCP: escribe tu objetivo para calcular los kg.'
              : <>
                  {target?.fromStyle ? 'Usando el punto medio del estilo. ' : ''}
                  OG objetivo {tOg.toFixed(3)}
                  {gb.targetType === 'abv' && ` (con ${r.yeast.attenuation} % de atenuación de la levadura)`}.
                  {' '}Pon el % de cada malta en la molienda; los kg se calculan con el lote ({r.batchSizeL} L), la eficiencia ({r.efficiency} %) y el PPG.
                  {Math.abs(sumPct - 100) >= 0.05 && ` Los % suman ${sumPct.toFixed(1)}: se reparten en proporción, pero conviene que sumen 100.`}
                </>}
          </p>
        )}
        <table>
          <thead><tr><th>Nombre</th><th>Tipo</th><th>kg</th><th>%</th><th>PPG</th><th>°L</th><th /></tr></thead>
          <tbody>
            {r.fermentables.map((f) => (
              <tr key={f.id}>
                <td><input value={f.name} onChange={(e) => setFerm(f.id, { name: e.target.value })} /></td>
                <td>
                  <select value={f.type} onChange={(e) => setFerm(f.id, { type: e.target.value as FermentableType })}>
                    {Object.entries(FERM_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className={byTarget ? 'num' : undefined}>
                  {byTarget ? f.amountKg.toFixed(2) : <NumField value={f.amountKg} onChange={(v) => setFerm(f.id, { amountKg: v })} />}
                </td>
                {byTarget ? (
                  <td className={maltCheck.overMaxUse.some((o) => o.name === findMalt(f, malts)?.name) ? 'warn-cell' : undefined}
                    title={findMalt(f, malts)?.maxUsePct ? `Uso máximo recomendado: ${findMalt(f, malts)!.maxUsePct} %` : undefined}>
                    <NumField value={f.pct ?? 0} onChange={(v) => setFerm(f.id, { pct: v })} />
                  </td>
                ) : <td className={`num ${maltCheck.overMaxUse.some((o) => o.name === findMalt(f, malts)?.name) ? 'warn-text' : ''}`}
                  title={findMalt(f, malts)?.maxUsePct ? `Uso máximo recomendado: ${findMalt(f, malts)!.maxUsePct} %` : undefined}>
                  {stats.totalGrainKg ? ((f.amountKg / stats.totalGrainKg) * 100).toFixed(1) : '0'}
                </td>}
                <td><NumField value={f.ppg} onChange={(v) => setFerm(f.id, { ppg: v })} /></td>
                <td>
                  <span className="swatch" style={{ background: srmToHex(f.colorLovibond) }} />
                  <NumField value={f.colorLovibond} onChange={(v) => setFerm(f.id, { colorLovibond: v })} />
                </td>
                <td><button className="icon" aria-label="Quitar" onClick={() => set('fermentables', r.fermentables.filter((x) => x.id !== f.id))}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <MaltPicker malts={malts} onPick={addFerm} />
        <MaltWarnings check={maltCheck} />
      </section>

      <section className="card">
        <h2>Lúpulos <small>{stats.ibu.toFixed(1)} IBU</small></h2>
        <table>
          <thead><tr><th>Nombre</th><th>g</th><th>% alfa del lote</th><th>Uso</th><th>min</th><th>Presentación</th><th>IBU</th><th /></tr></thead>
          <tbody>
            {r.hops.map((h) => (
              <tr key={h.id}>
                <td><input value={h.name} onChange={(e) => setHop(h.id, { name: e.target.value })} /></td>
                <td><NumField value={h.amountG} onChange={(v) => setHop(h.id, { amountG: v })} /></td>
                <td className={alphaOutOfRange(h, findHop(h, hopCatalog)) ? 'warn-cell' : ''}
                  title={(() => { const v = findHop(h, hopCatalog); return v?.alphaMax ? `Rango típico de ${v.name}: ${v.alphaMin}–${v.alphaMax} %` : undefined; })()}>
                  <NumField value={h.alphaAcid} onChange={(v) => setHop(h.id, { alphaAcid: v })} />
                </td>
                <td>
                  <select value={h.use} onChange={(e) => setHop(h.id, { use: e.target.value as HopUse })}>
                    {Object.entries(HOP_USES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td>{h.use === 'dryhop' ? '—' : <NumField value={h.timeMin} onChange={(v) => setHop(h.id, { timeMin: v })} />}</td>
                <td>
                  <select value={h.form} onChange={(e) => setHop(h.id, { form: e.target.value as HopForm })}>
                    {Object.entries(HOP_FORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="num">{hopIbu(h, stats.boilSg, r.batchSizeL).toFixed(1)}</td>
                <td><button className="icon" aria-label="Quitar" onClick={() => set('hops', r.hops.filter((x) => x.id !== h.id))}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <select value="" onChange={(e) => e.target.value && addHop(e.target.value)}>
          <option value="">+ Agregar lúpulo del catálogo…</option>
          {[...hopCatalog].sort((a, b) => a.name.localeCompare(b.name)).map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} · {v.alphaLot ? `lote ${v.alphaLot} %` : `${v.alphaMin}–${v.alphaMax} %`} alfa
            </option>
          ))}
        </select>
        <div className="malt-checks">
          {hopCheck.outOfRange.map((o) => (
            <p key={o.name + o.alpha} className="warn-text">
              {o.name} con {o.alpha} % de alfa está fuera de su rango típico ({o.min}–{o.max} %). Revisa el empaque.
            </p>
          ))}
          {hopCheck.shortStock.map((s) => (
            <p key={s.name} className="warn-text">
              Te faltan {Math.ceil(s.needG - s.haveG)} g de {s.name} (necesitas {Math.round(s.needG)}, tienes {Math.round(s.haveG)}).
            </p>
          ))}
        </div>
        <p className="hint">
          IBU por Tinseth con el % de alfa de cada adición. Utilización respecto a la flor: pellet T90, T45, Cryo y
          extracto CO2 ×1.10; aceite/extracto de aroma no amarga. Whirlpool se calcula con sus minutos como si fuera
          hervor: tiende a sobreestimar.
        </p>
      </section>

      <section className="card">
        <h2>Levadura</h2>
        <div className="grid">
          <label>Cepa
            <select value={YEASTS.some((y) => y.name === r.yeast.name) ? r.yeast.name : ''} onChange={(e) => pickYeast(e.target.value)}>
              <option value="">{r.yeast.name || 'Elegir…'}</option>
              {YEASTS.map((y) => <option key={y.name} value={y.name}>{y.name}</option>)}
            </select>
          </label>
          <label>Tipo
            <select value={r.yeast.kind} onChange={(e) => setYeast({ kind: e.target.value as Yeast['kind'] })}>
              <option value="ale">Ale</option><option value="lager">Lager</option>
            </select>
          </label>
          <label>Formato
            <select value={r.yeast.form} onChange={(e) => setYeast({ form: e.target.value as Yeast['form'] })}>
              <option value="dry">Seca</option><option value="liquid">Líquida</option>
            </select>
          </label>
          <label>Atenuación (%)<NumField value={r.yeast.attenuation} onChange={(v) => setYeast({ attenuation: v })} /></label>
          <label>Cantidad ({unitLabel})<NumField value={r.yeast.amount} onChange={(v) => setYeast({ amount: v })} /></label>
          <label>Mil millones de células por {r.yeast.form === 'dry' ? 'gramo' : 'sobre'}
            <NumField value={r.yeast.cellsPerUnitBillion} onChange={(v) => setYeast({ cellsPerUnitBillion: v })} />
          </label>
          <label>Viabilidad (%)<NumField value={r.yeast.viability} onChange={(v) => setYeast({ viability: v })} /></label>
          <label>Tasa objetivo (M/mL/°P)
            <NumField value={r.yeast.pitchRateOverride ?? 0} placeholder={`auto: ${stats.pitch.rate}`}
              onChange={(v) => setYeast({ pitchRateOverride: v > 0 ? v : undefined })} />
          </label>
        </div>
        <p className={pitchOk ? 'ok-text' : 'warn-text'}>
          Necesitas {stats.pitch.cellsNeededB.toFixed(0)} mil millones de células
          (tasa {stats.pitch.rate} M/mL/°P). Estás inoculando {stats.pitch.cellsPitchedB.toFixed(0)}.
          {' '}Para llegar a la tasa harían falta {stats.pitch.unitsNeeded.toFixed(1)} {unitLabel}
          {pitchOk ? '.' : ': sube la cantidad o haz un starter.'}
        </p>
      </section>

      <WaterPanel recipe={r} onChange={(w) => set('water', w)} />

      <section className="card">
        <h2>Escalar receta</h2>
        <div className="grid">
          <label>Nuevo lote (L)<NumField value={scaleTo} onChange={setScaleTo} /></label>
          <label>Nueva eficiencia (%)<NumField value={scaleEff} onChange={setScaleEff} /></label>
          <button className="primary" disabled={scaleTo <= 0 || scaleEff <= 0} onClick={() => onCreate(scaleRecipe(r, scaleTo, scaleEff))}>
            Crear copia escalada
          </button>
        </div>
        <p className="hint">Multiplica todas las cantidades por el cambio de volumen y corrige los granos si cambia la eficiencia. La receta original no se modifica.</p>
      </section>

      <CostPanel recipe={r} onChange={(c) => set('cost', c)}
        malts={malts} hopCatalog={hopCatalog} onMaltsChange={onMaltsChange} onHopsChange={onHopsChange} />

      <section className="card">
        <h2>Notas</h2>
        <textarea value={r.notes} rows={4} onChange={(e) => set('notes', e.target.value)} />
      </section>
    </div>
  );
}

function MaltWarnings({ check: c }: { check: ReturnType<typeof checkMalts> }) {
  return (
    <div className="malt-checks">
      {c.diastaticLintner !== null && (
        <p className={c.diastaticLintner >= MIN_DIASTATIC_LINTNER ? 'ok-text' : 'warn-text'}>
          Poder diastásico del macerado: {c.diastaticLintner.toFixed(0)} °Lintner
          {c.diastaticLintner >= MIN_DIASTATIC_LINTNER
            ? ' (alcanza para convertir).'
            : ` (menos de ${MIN_DIASTATIC_LINTNER}: puede que no convierta todo el almidón; sube la malta base).`}
          {c.unknownDp.length > 0 && ` Sin dato para: ${c.unknownDp.join(', ')}.`}
        </p>
      )}
      {c.overMaxUse.map((o) => (
        <p key={o.name} className="warn-text">
          {o.name} está al {o.pct.toFixed(1)} % del total; la maltería recomienda hasta {o.maxPct} %.
        </p>
      ))}
      {c.shortStock.map((s) => (
        <p key={s.name} className="warn-text">
          Te faltan {(s.needKg - s.haveKg).toFixed(2)} kg de {s.name} (necesitas {s.needKg.toFixed(2)}, tienes {s.haveKg.toFixed(2)}).
        </p>
      ))}
    </div>
  );
}
