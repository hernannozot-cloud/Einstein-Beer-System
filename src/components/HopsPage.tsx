import { useMemo, useState } from 'react';
import type { HopForm, HopPurpose, HopVariety } from '../lib/types';
import { missingBaseHops } from '../lib/storage';
import { HOP_FORM_LABELS, HOP_PURPOSE_LABELS, lotAlpha } from '../lib/hops';
import { HOP_FORM_UTILIZATION } from '../lib/calc';
import { newId } from '../lib/id';
import { NumField } from './NumField';

interface Props {
  hops: HopVariety[];
  onChange: (hops: HopVariety[]) => void;
}

const emptyHop = (): HopVariety => ({
  id: newId(), name: '', origin: '', purpose: 'dual', alphaMin: 0, alphaMax: 0, alphaLot: 0, form: 'pellet',
  aroma: '', pricePerKg: 0, stockG: 0, notes: '',
});

const fmt = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();

/** Sección del menú "Lúpulos": variedades, % de alfa del lote, presentación, precio y stock. */
export function HopsPage({ hops, onChange }: Props) {
  const [draft, setDraft] = useState<HopVariety | null>(null);
  const [query, setQuery] = useState('');
  const [purpose, setPurpose] = useState<HopPurpose | ''>('');
  const [origin, setOrigin] = useState('');

  const origins = useMemo(() => [...new Set(hops.map((h) => h.origin).filter(Boolean))].sort(), [hops]);
  const missing = useMemo(() => missingBaseHops(hops).length, [hops]);

  const q = query.trim().toLowerCase();
  const shown = hops
    .filter((h) => (!purpose || h.purpose === purpose) && (!origin || h.origin === origin))
    .filter((h) => !q || `${h.name} ${h.origin} ${h.aroma}`.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));

  const set = <K extends keyof HopVariety>(k: K, v: HopVariety[K]) => draft && setDraft({ ...draft, [k]: v });

  const save = () => {
    if (!draft) return;
    const h = { ...draft, name: draft.name.trim() || 'Lúpulo sin nombre' };
    onChange(hops.some((x) => x.id === h.id) ? hops.map((x) => (x.id === h.id ? h : x)) : [...hops, h]);
    setDraft(null);
  };

  const remove = (h: HopVariety) => {
    if (window.confirm(`¿Borrar "${h.name}" del catálogo? Las recetas que ya lo usan conservan sus valores.`)) {
      onChange(hops.filter((x) => x.id !== h.id));
    }
  };

  return (
    <div className="editor">
      <section className="card">
        <div className="row head">
          <h2 className="page-title">Lúpulos</h2>
          {!draft && <button className="primary" onClick={() => setDraft(emptyHop())}>+ Alimentar un nuevo lúpulo</button>}
        </div>
        <p className="hint">
          Tus variedades de lúpulo. Los rangos de alfa ácidos precargados son típicos y aproximados: carga el % de alfa
          que trae impreso el empaque de tu lote, que es el que se usa para calcular los IBU. En cada receta, los lúpulos
          se agregan desde aquí y puedes cambiar el % y la presentación de cada adición.
        </p>
      </section>

      {draft && (
        <section className="card">
          <h2>{hops.some((x) => x.id === draft.id) ? 'Editar lúpulo' : 'Nuevo lúpulo'}</h2>
          <div className="grid">
            <label>Variedad
              <input value={draft.name} placeholder="Ej.: Citra" onChange={(e) => set('name', e.target.value)} />
            </label>
            <label>País de origen
              <input list="hop-origins" value={draft.origin} placeholder="Ej.: EE.UU." onChange={(e) => set('origin', e.target.value)} />
            </label>
            <label>Uso
              <select value={draft.purpose} onChange={(e) => set('purpose', e.target.value as HopPurpose)}>
                {Object.entries(HOP_PURPOSE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Presentación
              <select value={draft.form} onChange={(e) => set('form', e.target.value as HopForm)}>
                {Object.entries(HOP_FORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <datalist id="hop-origins">{origins.map((o) => <option key={o} value={o} />)}</datalist>

          <fieldset className="ions">
            <legend>Alfa ácidos <small>%</small></legend>
            <div className="grid">
              <label>Rango típico: mínimo<NumField value={draft.alphaMin} placeholder="Ej.: 11" onChange={(v) => set('alphaMin', v)} /></label>
              <label>Rango típico: máximo<NumField value={draft.alphaMax} placeholder="Ej.: 13" onChange={(v) => set('alphaMax', v)} /></label>
              <label>% alfa de mi lote (empaque)
                <NumField value={draft.alphaLot} placeholder={`vacío = ${fmt(lotAlpha(draft))}`} onChange={(v) => set('alphaLot', v)} />
              </label>
            </div>
            <p className="hint">
              En la receta se usará {fmt(lotAlpha(draft))} % de alfa
              {draft.alphaLot > 0 ? ' (tu lote).' : ' (promedio del rango; carga el de tu empaque).'}
              {' '}Utilización de la presentación: {HOP_FORM_UTILIZATION[draft.form] === 0
                ? 'no aporta amargor.'
                : `×${HOP_FORM_UTILIZATION[draft.form].toFixed(2)} respecto a la flor.`}
            </p>
          </fieldset>

          <div className="grid" style={{ marginTop: 12 }}>
            <label>Aromas<input value={draft.aroma} placeholder="Ej.: maracuyá, lima" onChange={(e) => set('aroma', e.target.value)} /></label>
            <label>Precio por kg<NumField value={draft.pricePerKg} placeholder="0 = sin precio" onChange={(v) => set('pricePerKg', v)} /></label>
            <label>Stock en bodega (g)<NumField value={draft.stockG} placeholder="0 = sin control" onChange={(v) => set('stockG', v)} /></label>
          </div>
          <label className="full">Notas
            <textarea rows={2} value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>
          <div className="row actions">
            <button className="primary" onClick={save}>Guardar lúpulo</button>
            <button onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Mi catálogo <small>{shown.length} de {hops.length}</small></h2>
        <div className="grid filters">
          <label>Buscar<input value={query} placeholder="Variedad, origen o aroma" onChange={(e) => setQuery(e.target.value)} /></label>
          <label>Uso
            <select value={purpose} onChange={(e) => setPurpose(e.target.value as HopPurpose | '')}>
              <option value="">Todos</option>
              {Object.entries(HOP_PURPOSE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Origen
            <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
              <option value="">Todos</option>
              {origins.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        </div>
        <table className="malt-table">
          <thead>
            <tr>
              <th>Variedad</th><th>Origen</th><th>Uso</th><th>Alfa típico</th><th>Mi lote</th>
              <th>Presentación</th><th>Aromas</th><th>$/kg</th><th>Stock g</th><th />
            </tr>
          </thead>
          <tbody>
            {shown.map((h) => (
              <tr key={h.id}>
                <td>{h.name}</td>
                <td>{h.origin || '—'}</td>
                <td>{HOP_PURPOSE_LABELS[h.purpose]}</td>
                <td className="num">{h.alphaMax ? `${fmt(h.alphaMin)}–${fmt(h.alphaMax)} %` : '—'}</td>
                <td className="num">{h.alphaLot ? `${fmt(h.alphaLot)} %` : '—'}</td>
                <td>{HOP_FORM_LABELS[h.form]}</td>
                <td className="aroma">{h.aroma}</td>
                <td className="num">{h.pricePerKg ? fmt(h.pricePerKg, 2) : '—'}</td>
                <td className="num">{h.stockG ? fmt(h.stockG, 0) : '—'}</td>
                <td className="row-actions">
                  <button onClick={() => setDraft({ ...h })}>Editar</button>
                  <button className="danger" onClick={() => remove(h)}>Borrar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="hint">No hay lúpulos con ese filtro.</p>}
        {missing > 0 && (
          <p className="hint">
            Faltan {missing} variedades del catálogo base (las borraste o son nuevas).{' '}
            <button onClick={() => onChange([...hops, ...missingBaseHops(hops)])}>Recuperarlas</button>
          </p>
        )}
      </section>
    </div>
  );
}
