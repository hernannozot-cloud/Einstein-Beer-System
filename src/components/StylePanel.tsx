import type { RecipeStats } from '../lib/calc';
import { srmToHex } from '../lib/calc';
import type { BjcpStyle } from '../lib/types';
import { rangeStatus } from '../lib/styles';

interface Props {
  stats: RecipeStats;
  style?: BjcpStyle;
}

interface Metric {
  label: string;
  value: number;
  range: [number, number] | null;
  fmt: (n: number) => string;
}

const STATUS_TEXT = { low: 'Bajo', ok: 'En rango', high: 'Alto', 'n/a': 'Sin rango' } as const;

export function StylePanel({ stats, style }: Props) {
  const metrics: Metric[] = [
    { label: 'OG', value: stats.og, range: style?.og ?? null, fmt: (n) => n.toFixed(3) },
    { label: 'FG', value: stats.fg, range: style?.fg ?? null, fmt: (n) => n.toFixed(3) },
    { label: 'ABV %', value: stats.abv, range: style?.abv ?? null, fmt: (n) => n.toFixed(1) },
    { label: 'IBU', value: stats.ibu, range: style?.ibu ?? null, fmt: (n) => n.toFixed(0) },
    { label: 'SRM', value: stats.srm, range: style?.srm ?? null, fmt: (n) => n.toFixed(1) },
  ];

  return (
    <section className="card">
      <h2>
        Resultados {style && <small>vs. {style.id} {style.name}</small>}
        <span className="beer" style={{ background: srmToHex(stats.srm) }} title={`${stats.srm.toFixed(1)} SRM`} />
      </h2>
      <div className="metrics">
        {metrics.map((m) => {
          const status = rangeStatus(m.value, m.range);
          return (
            <div key={m.label} className={`metric ${status}`}>
              <div className="metric-label">{m.label}</div>
              <div className="metric-value">{m.fmt(m.value)}</div>
              <RangeBar value={m.value} range={m.range} />
              <div className="metric-range">
                {m.range ? `${m.fmt(m.range[0])} – ${m.fmt(m.range[1])}` : '—'} · {STATUS_TEXT[status]}
              </div>
            </div>
          );
        })}
      </div>
      <p className="hint">
        EBC {stats.ebc.toFixed(1)} · BU:GU {stats.buGu.toFixed(2)} · Densidad media de hervor {stats.boilSg.toFixed(3)}
        {style && !style.og && ' · Los estilos de especialidad no tienen rangos propios: compara contra el estilo base.'}
      </p>
    </section>
  );
}

function RangeBar({ value, range }: { value: number; range: [number, number] | null }) {
  if (!range) return <div className="rangebar empty" />;
  const [lo, hi] = range;
  const span = hi - lo || 1;
  // Mostrar el rango del estilo en el 25–75 % central de la barra.
  const min = lo - span * 0.5;
  const pct = Math.min(100, Math.max(0, ((value - min) / (span * 2)) * 100));
  return (
    <div className="rangebar">
      <div className="rangebar-zone" />
      <div className="rangebar-marker" style={{ left: `${pct}%` }} />
    </div>
  );
}
