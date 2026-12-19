import { useMemo, useState } from 'react';
import type { Malt, MaltCategory } from '../lib/types';
import { missingBaseMalts } from '../lib/storage';
import { srmToHex } from '../lib/calc';
import {
  ebcToLovibond, KNOWN_MALTSTERS, lintnerToWk, lovibondToEbc, lovibondToSrm, MALT_CATEGORY_LABELS,
  MALT_CATEGORY_SHORT, maltPpg,
} from '../lib/malts';
import { newId } from '../lib/id';
import { NumField } from './NumField';

interface Props {
  malts: Malt[];
  onChange: (malts: Malt[]) => void;
}

const emptyMalt = (): Malt => ({
  id: newId(), name: '', maltster: '', origin: '', category: 'base', colorLovibond: 0, extractPct: 80,
  moisturePct: 4.5, diastaticLintner: 0, maxUsePct: 100, pricePerKg: 0, stockKg: 0, notes: '',
});

const fmt = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();

/** Sección del menú "Maltas": catálogo de maltas con los datos de la ficha técnica, precio y stock. */
export function MaltsPage({ malts, onChange }: Props) {
  const [draft, setDraft] = useState<Malt | null>(null);
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<MaltCategory | ''>('');
  const [maltsterFilter, setMaltsterFilter] = useState('');

  const maltsters = useMemo(
    () => [...new Set([...KNOWN_MALTSTERS, ...malts.map((m) => m.maltster).filter(Boolean)])].sort((a, b) => a.localeCompare(b)),
    [malts],
  );
  const missing = useMemo(() => missingBaseMalts(malts).length, [malts]);

  const q = query.trim().toLowerCase();
  const shown = malts
    .filter((m) => (!catFilter || m.category === catFilter) && (!maltsterFilter || m.maltster === maltsterFilter))
    .filter((m) => !q || `${m.name} ${m.maltster} ${m.origin}`.toLowerCase().includes(q))
    .sort((a, b) => a.maltster.localeCompare(b.maltster) || a.colorLovibond - b.colorLovibond);

  const set = <K extends keyof Malt>(k: K, v: Malt[K]) => draft && setDraft({ ...draft, [k]: v });

  const save = () => {
    if (!draft) return;
    const m = { ...draft, name: draft.name.trim() || 'Malta sin nombre', maltster: draft.maltster.trim() };
    onChange(malts.some((x) => x.id === m.id) ? malts.map((x) => (x.id === m.id ? m : x)) : [...malts, m]);
    setDraft(null);
  };

  const remove = (m: Malt) => {
    if (window.confirm(`¿Borrar "${m.name}" del catálogo? Las recetas que ya la usan conservan sus valores.`)) {
      onChange(malts.filter((x) => x.id !== m.id));
    }
  };

  const restore = () => onChange([...malts, ...missingBaseMalts(malts)]);

  // Campo auxiliar para quien tiene la ficha en EBC: lo convierte a °L al escribir.
  const [ebcInput, setEbcInput] = useState(0);
  const startEdit = (m: Malt) => { setDraft({ ...m }); setEbcInput(0); };

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <h2 className="page-title">Maltas</h2>
          {!draft && <button className="primary" onClick={() => startEdit(emptyMalt())}>+ Alimentar una nueva malta</button>}
        </div>
        <p className="hint">
          Tu catálogo de maltas. Viene precargado con valores típicos de las principales malterías: son aproximados,
          así que corrígelos con la hoja de análisis de cada costal que compres. En cada receta, las maltas se agregan
          desde aquí en la sección "Maltas y fermentables".
        </p>
      </section>

      {draft && (
        <section className="card">
          <h2>{malts.some((x) => x.id === draft.id) ? 'Editar malta' : 'Nueva malta'}</h2>
          <div className="grid">
            <label>Nombre de la malta
              <input value={draft.name} placeholder="Ej.: Caramunich Tipo II" onChange={(e) => set('name', e.target.value)} />
            </label>
            <label>Maltería / marca
              <input list="maltsters" value={draft.maltster} placeholder="Elige o escribe una"
                onChange={(e) => set('maltster', e.target.value)} />
            </label>
            <label>País de origen
              <input value={draft.origin} placeholder="Ej.: Alemania" onChange={(e) => set('origin', e.target.value)} />
            </label>
            <label>Tipo de malta
              <select value={draft.category} onChange={(e) => set('category', e.target.value as MaltCategory)}>
                {Object.entries(MALT_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <datalist id="maltsters">{maltsters.map((m) => <option key={m} value={m} />)}</datalist>

          <fieldset className="ions">
            <legend>Color</legend>
            <div className="grid">
              <label>Color (°Lovibond)
                <NumField value={draft.colorLovibond} placeholder="Ej.: 46" onChange={(v) => set('colorLovibond', v)} />
              </label>
              <label>¿Tu ficha lo da en EBC? Escríbelo aquí
                <NumField value={ebcInput} placeholder="EBC → °L"
                  onChange={(v) => { setEbcInput(v); set('colorLovibond', Math.round(ebcToLovibond(v) * 10) / 10); }} />
              </label>
              <div className="color-preview">
                <span className="swatch big" style={{ background: srmToHex(lovibondToSrm(draft.colorLovibond)) }} />
                {fmt(lovibondToSrm(draft.colorLovibond))} SRM · {fmt(lovibondToEbc(draft.colorLovibond))} EBC
              </div>
            </div>
          </fieldset>

          <fieldset className="ions">
            <legend>Ficha técnica</legend>
            <div className="grid">
              <label>Extracto base seca, molienda fina (FGDB %)
                <NumField value={draft.extractPct} placeholder="Ej.: 81" onChange={(v) => set('extractPct', v)} />
              </label>
              <label>Humedad (%)
                <NumField value={draft.moisturePct} placeholder="Ej.: 4.5" onChange={(v) => set('moisturePct', v)} />
              </label>
              <label>Poder diastásico (°Lintner)
                <NumField value={draft.diastaticLintner} placeholder="0 si no convierte" onChange={(v) => set('diastaticLintner', v)} />
              </label>
              <label>Uso máximo recomendado (%)
                <NumField value={draft.maxUsePct} placeholder="Ej.: 10" onChange={(v) => set('maxUsePct', v)} />
              </label>
            </div>
            <p className="hint">
              Rendimiento calculado: {fmt(maltPpg(draft))} PPG (puntos por libra por galón, ya descontada la humedad).
              {draft.diastaticLintner > 0 && ` Poder diastásico ≈ ${fmt(lintnerToWk(draft.diastaticLintner), 0)} °WK.`}
            </p>
          </fieldset>

          <fieldset className="ions">
            <legend>Costo e inventario</legend>
            <div className="grid">
              <label>Precio por kg
                <NumField value={draft.pricePerKg} placeholder="0 = sin precio" onChange={(v) => set('pricePerKg', v)} />
              </label>
              <label>Stock en bodega (kg)
                <NumField value={draft.stockKg} placeholder="0 = sin control" onChange={(v) => set('stockKg', v)} />
              </label>
            </div>
          </fieldset>

          <label className="full">Notas
            <textarea rows={2} value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>
          <div className="row actions">
            <button className="primary" onClick={save}>Guardar malta</button>
            <button onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Mi catálogo <small>{shown.length} de {malts.length}</small></h2>
        <div className="grid filters">
          <label>Buscar<input value={query} placeholder="Nombre, maltería u origen" onChange={(e) => setQuery(e.target.value)} /></label>
          <label>Tipo
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value as MaltCategory | '')}>
              <option value="">Todos</option>
              {Object.entries(MALT_CATEGORY_SHORT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Maltería
            <select value={maltsterFilter} onChange={(e) => setMaltsterFilter(e.target.value)}>
              <option value="">Todas</option>
              {[...new Set(malts.map((m) => m.maltster).filter(Boolean))].sort().map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
        </div>
        <table className="malt-table">
          <thead>
            <tr>
              <th>Nombre</th><th>Maltería</th><th>Tipo</th><th>°L</th><th>EBC</th><th>FGDB %</th>
              <th>°Lintner</th><th>Uso máx.</th><th>$/kg</th><th>Stock kg</th><th />
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{m.maltster || '—'}</td>
                <td>{MALT_CATEGORY_SHORT[m.category]}</td>
                <td className="num">
                  <span className="swatch" style={{ background: srmToHex(lovibondToSrm(m.colorLovibond)) }} />
                  {fmt(m.colorLovibond)}
                </td>
                <td className="num">{fmt(lovibondToEbc(m.colorLovibond), 0)}</td>
                <td className="num">{fmt(m.extractPct)}</td>
                <td className="num">{m.diastaticLintner || '—'}</td>
                <td className="num">{m.maxUsePct ? `${m.maxUsePct} %` : '—'}</td>
                <td className="num">{m.pricePerKg ? fmt(m.pricePerKg, 2) : '—'}</td>
                <td className="num">{m.stockKg ? fmt(m.stockKg, 2) : '—'}</td>
                <td className="row-actions">
                  <button onClick={() => startEdit(m)}>Editar</button>
                  <button className="danger" onClick={() => remove(m)}>Borrar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="hint">No hay maltas con ese filtro.</p>}
        {missing > 0 && (
          <p className="hint">
            Faltan {missing} maltas del catálogo base (las borraste o son nuevas).{' '}
            <button onClick={restore}>Recuperarlas</button>
          </p>
        )}
      </section>
    </div>
  );
}
