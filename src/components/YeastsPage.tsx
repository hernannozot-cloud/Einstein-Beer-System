import { useMemo, useState } from 'react';
import type { Flocculation, YeastForm, YeastKind, YeastStrain } from '../lib/types';
import { missingBaseYeasts } from '../lib/storage';
import {
  DRY_BRICK_G, FLOCCULATION_LABELS, FORM_DEFAULTS, packLabel, midAttenuation, YEAST_CELLS_PER, YEAST_FORM_LABELS, YEAST_KIND_LABELS,
} from '../lib/yeasts';
import { newId } from '../lib/id';
import { NumField } from './NumField';

interface Props {
  yeasts: YeastStrain[];
  onChange: (yeasts: YeastStrain[]) => void;
}

const emptyYeast = (): YeastStrain => ({
  id: newId(), lab: '', code: '', name: '', kind: 'ale', form: 'dry', attenuationMin: 0, attenuationMax: 0,
  tempMinC: 0, tempMaxC: 0, flocculation: 'medium', alcoholTolerancePct: 0,
  cellsPerUnitBillion: FORM_DEFAULTS.dry.cells, packSize: FORM_DEFAULTS.dry.packSize, pricePerPack: 0, notes: '',
});

const fmt = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();
const range = (a: number, b: number, unit: string) => (b ? `${fmt(a)}–${fmt(b)} ${unit}` : '—');

/** Sección del menú "Levaduras": cepas, atenuación, temperatura, floculación, células y precio. */
export function YeastsPage({ yeasts, onChange }: Props) {
  const [draft, setDraft] = useState<YeastStrain | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<YeastKind | ''>('');
  const [lab, setLab] = useState('');
  const [form, setForm] = useState<YeastForm | ''>('');

  const labs = useMemo(() => [...new Set(yeasts.map((y) => y.lab).filter(Boolean))].sort(), [yeasts]);
  const missing = useMemo(() => missingBaseYeasts(yeasts).length, [yeasts]);

  const q = query.trim().toLowerCase();
  const shown = yeasts
    .filter((y) => (!kind || y.kind === kind) && (!lab || y.lab === lab) && (!form || y.form === form))
    .filter((y) => !q || `${y.lab} ${y.code} ${y.name} ${y.notes}`.toLowerCase().includes(q))
    .sort((a, b) => a.lab.localeCompare(b.lab) || (a.code || a.name).localeCompare(b.code || b.name));

  const set = <K extends keyof YeastStrain>(k: K, v: YeastStrain[K]) => draft && setDraft({ ...draft, [k]: v });
  const setForm2 = (f: YeastForm) =>
    draft && setDraft({
      ...draft, form: f, bulk: undefined, cellsPerUnitBillion: FORM_DEFAULTS[f].cells, packSize: FORM_DEFAULTS[f].packSize,
    });
  const setBulk = (bulk: boolean) =>
    draft && setDraft({ ...draft, bulk: bulk || undefined, packSize: bulk ? DRY_BRICK_G : FORM_DEFAULTS.dry.packSize });

  const save = () => {
    if (!draft) return;
    const y = { ...draft, name: draft.name.trim() || 'Levadura sin nombre', code: draft.code.trim(), lab: draft.lab.trim() };
    onChange(yeasts.some((x) => x.id === y.id) ? yeasts.map((x) => (x.id === y.id ? y : x)) : [...yeasts, y]);
    setDraft(null);
  };

  const remove = (y: YeastStrain) => {
    if (window.confirm(`¿Borrar "${y.name}" del catálogo? Las recetas que ya la usan conservan sus valores.`)) {
      onChange(yeasts.filter((x) => x.id !== y.id));
    }
  };

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <h2 className="page-title">Levaduras</h2>
          {!draft && <button className="primary" onClick={() => setDraft(emptyYeast())}>+ Alimentar una nueva levadura</button>}
        </div>
        <p className="hint">
          Tus cepas de levadura. Los datos precargados (atenuación, temperatura, floculación, tolerancia al alcohol y
          células) son típicos y aproximados: revisa la ficha del laboratorio. En la receta, la atenuación promedio de la
          cepa calcula la FG, y el formato define en qué se mide (g, sobres o mL) y cuántas células aporta.
        </p>
      </section>

      {draft && (
        <section className="card">
          <h2>{yeasts.some((x) => x.id === draft.id) ? 'Editar levadura' : 'Nueva levadura'}</h2>
          <div className="grid">
            <label>Laboratorio
              <input list="yeast-labs" value={draft.lab} placeholder="Ej.: Fermentis" onChange={(e) => set('lab', e.target.value)} />
            </label>
            <label>Código
              <input value={draft.code} placeholder="Ej.: US-05" onChange={(e) => set('code', e.target.value)} />
            </label>
            <label>Nombre
              <input value={draft.name} placeholder="Ej.: SafAle US-05" onChange={(e) => set('name', e.target.value)} />
            </label>
            <label>Tipo
              <select value={draft.kind} onChange={(e) => set('kind', e.target.value as YeastKind)}>
                {Object.entries(YEAST_KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Formato
              <select value={draft.form} onChange={(e) => setForm2(e.target.value as YeastForm)}>
                {Object.entries(YEAST_FORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Floculación
              <select value={draft.flocculation} onChange={(e) => set('flocculation', e.target.value as Flocculation)}>
                {Object.entries(FLOCCULATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <datalist id="yeast-labs">{labs.map((o) => <option key={o} value={o} />)}</datalist>

          <fieldset className="ions">
            <legend>Fermentación</legend>
            <div className="grid">
              <label>Atenuación mínima (%)<NumField value={draft.attenuationMin} placeholder="Ej.: 78" onChange={(v) => set('attenuationMin', v)} /></label>
              <label>Atenuación máxima (%)<NumField value={draft.attenuationMax} placeholder="Ej.: 82" onChange={(v) => set('attenuationMax', v)} /></label>
              <label>Temperatura mínima (°C)<NumField value={draft.tempMinC} placeholder="Ej.: 18" onChange={(v) => set('tempMinC', v)} /></label>
              <label>Temperatura máxima (°C)<NumField value={draft.tempMaxC} placeholder="Ej.: 22" onChange={(v) => set('tempMaxC', v)} /></label>
              <label>Tolerancia al alcohol (% ABV)<NumField value={draft.alcoholTolerancePct} placeholder="Ej.: 11" onChange={(v) => set('alcoholTolerancePct', v)} /></label>
            </div>
            <p className="hint">En la receta se usará {midAttenuation(draft)} % de atenuación (promedio del rango).</p>
          </fieldset>

          <div className="grid" style={{ marginTop: 12 }}>
            <label>Mil millones de células por {YEAST_CELLS_PER[draft.form]}
              <NumField value={draft.cellsPerUnitBillion} onChange={(v) => set('cellsPerUnitBillion', v)} />
            </label>
            {draft.form === 'dry' && (
              <label>Presentación
                <select value={draft.bulk ? 'bulk' : 'pack'} onChange={(e) => setBulk(e.target.value === 'bulk')}>
                  <option value="pack">Sobre (se cobra el sobre entero)</option>
                  <option value="bulk">Ladrillo / granel (se cobran los gramos usados)</option>
                </select>
              </label>
            )}
            {draft.form !== 'liquid' && (
              <label>{draft.form === 'dry' ? `Gramos por ${draft.bulk ? 'ladrillo' : 'sobre'}` : 'mL que cuentan como un paquete (para el precio)'}
                <NumField value={draft.packSize} onChange={(v) => set('packSize', v)} />
              </label>
            )}
            <label>Precio por {packLabel(draft)}<NumField value={draft.pricePerPack} placeholder="0 = sin precio" onChange={(v) => set('pricePerPack', v)} /></label>
            {draft.form === 'dry' && draft.packSize > 0 && (
              <label>Precio por gramo
                <NumField value={Math.round((draft.pricePerPack / draft.packSize) * 100) / 100} placeholder="0 = sin precio"
                  onChange={(v) => set('pricePerPack', Math.round(v * draft.packSize * 100) / 100)} />
              </label>
            )}
          </div>
          <label className="full">Notas
            <textarea rows={2} value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>
          <div className="row actions">
            <button className="primary" onClick={save}>Guardar levadura</button>
            <button onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Mi catálogo <small>{shown.length} de {yeasts.length}</small></h2>
        <div className="grid filters">
          <label>Buscar<input value={query} placeholder="Código, nombre o laboratorio" onChange={(e) => setQuery(e.target.value)} /></label>
          <label>Tipo
            <select value={kind} onChange={(e) => setKind(e.target.value as YeastKind | '')}>
              <option value="">Todos</option>
              {Object.entries(YEAST_KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Laboratorio
            <select value={lab} onChange={(e) => setLab(e.target.value)}>
              <option value="">Todos</option>
              {labs.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label>Formato
            <select value={form} onChange={(e) => setForm(e.target.value as YeastForm | '')}>
              <option value="">Todos</option>
              {Object.entries(YEAST_FORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        <table className="malt-table">
          <thead>
            <tr>
              <th>Laboratorio</th><th>Código</th><th>Nombre</th><th>Tipo</th><th>Formato</th><th>Atenuación</th>
              <th>Temperatura</th><th>Floculación</th><th>Alcohol</th><th>Células</th><th>Precio</th><th />
            </tr>
          </thead>
          <tbody>
            {shown.map((y) => (
              <tr key={y.id}>
                <td>{y.lab || '—'}</td>
                <td>{y.code || '—'}</td>
                <td>{y.name}</td>
                <td>{YEAST_KIND_LABELS[y.kind]}</td>
                <td>{YEAST_FORM_LABELS[y.form]}</td>
                <td className="num">{range(y.attenuationMin, y.attenuationMax, '%')}</td>
                <td className="num">{range(y.tempMinC, y.tempMaxC, '°C')}</td>
                <td>{FLOCCULATION_LABELS[y.flocculation]}</td>
                <td className="num">{y.alcoholTolerancePct ? `${fmt(y.alcoholTolerancePct)} %` : '—'}</td>
                <td className="num">{fmt(y.cellsPerUnitBillion)} mil M/{YEAST_CELLS_PER[y.form]}</td>
                <td className="num">
                  {y.pricePerPack ? `${fmt(y.pricePerPack, 2)} / ${packLabel(y)}` : '—'}
                  {y.pricePerPack > 0 && y.form === 'dry' && y.packSize > 0 && <small> ({fmt(y.pricePerPack / y.packSize, 2)} / g)</small>}
                </td>
                <td className="row-actions">
                  <button onClick={() => setDraft({ ...y })}>Editar</button>
                  <button className="danger" onClick={() => remove(y)}>Borrar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="hint">No hay levaduras con ese filtro.</p>}
        {missing > 0 && (
          <p className="hint">
            Faltan {missing} cepas del catálogo base (las borraste o son nuevas).{' '}
            <button onClick={() => onChange([...yeasts, ...missingBaseYeasts(yeasts)])}>Recuperarlas</button>
          </p>
        )}
      </section>
    </div>
  );
}
