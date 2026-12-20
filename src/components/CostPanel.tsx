import { useEffect, useMemo, useState } from 'react';
import type { HopVariety, Malt, Recipe, YeastStrain } from '../lib/types';
import { DRY_BRICK_G, findYeast } from '../lib/yeasts';
import {
  carbonationCo2Kg, computeCost, costInputsOf, DEFAULT_CARBONATION, DRY_YEAST_PACK_G, fillsOf, formatMoney, waterSaltUses, WATER_SALT_PRICE_NAMES,
  type CostCategory, type CostLine, type PackageFill, type PackageOption, type PriceBook, type RecipeCostInputs,
} from '../lib/cost';
import { CURRENCIES, loadPriceBook, SALTS, savePriceBook } from '../lib/priceBook';
import { NumField } from './NumField';

interface Props {
  recipe: Recipe;
  onChange: (c: RecipeCostInputs) => void;
  /** Catálogos de Maltas y Lúpulos: su precio por kg manda sobre la lista de precios. */
  malts: Malt[];
  hopCatalog: HopVariety[];
  onMaltsChange: (m: Malt[]) => void;
  onHopsChange: (h: HopVariety[]) => void;
  /** Catálogo de Levaduras: el precio por paquete de la cepa de la receta manda sobre la lista. */
  yeastCatalog: YeastStrain[];
  onYeastsChange: (y: YeastStrain[]) => void;
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Lista de precios con los precios de los catálogos encima (los que tienen precio > 0). */
function withCatalogPrices(p: PriceBook, malts: Malt[], hops: HopVariety[]): PriceBook {
  const over = (table: Record<string, number>, items: { name: string; pricePerKg: number }[]) => {
    const out = { ...table };
    for (const it of items) {
      if (it.pricePerKg <= 0) continue;
      const key = Object.keys(out).find((k) => sameName(k, it.name)) ?? it.name;
      out[key] = it.pricePerKg;
    }
    return out;
  };
  return { ...p, fermentablesPerKg: over(p.fermentablesPerKg, malts), hopsPerKg: over(p.hopsPerKg, hops) };
}

const CATEGORY_LABEL: Record<CostCategory, string> = {
  malta: 'Maltas', lupulo: 'Lúpulos', levadura: 'Levadura', sales: 'Sales',
  servicios: 'Energía, agua, gas y CO₂', envasado: 'Envasado', otros: 'Otros',
};

/** Tabla de la lista de precios donde vive el precio de cada categoría de ingrediente. */
const PRICE_TABLE: Partial<Record<CostCategory, keyof PriceBook>> = {
  malta: 'fermentablesPerKg', lupulo: 'hopsPerKg', levadura: 'yeastPerPack', sales: 'saltsPerKg',
};

export function CostPanel({
  recipe: r, onChange, malts, hopCatalog, onMaltsChange, onHopsChange, yeastCatalog, onYeastsChange,
}: Props) {
  const [storedPrices, setPrices] = useState<PriceBook>(loadPriceBook);
  useEffect(() => savePriceBook(storedPrices), [storedPrices]);
  const strain = findYeast(r.yeast, yeastCatalog);
  const prices = useMemo(() => {
    const p = withCatalogPrices(storedPrices, malts, hopCatalog);
    if (!strain || strain.pricePerPack <= 0 || !r.yeast.name.trim()) return p;
    const key = Object.keys(p.yeastPerPack).find((k) => sameName(k, r.yeast.name)) ?? r.yeast.name;
    return { ...p, yeastPerPack: { ...p.yeastPerPack, [key]: strain.pricePerPack } };
  }, [storedPrices, malts, hopCatalog, strain, r.yeast.name]);

  const inputs = costInputsOf(r);
  const waterNames = new Set(Object.values(WATER_SALT_PRICE_NAMES).map((n) => n.toLowerCase()));
  const set = (patch: Partial<RecipeCostInputs>) => onChange({ ...inputs, ...patch });
  // La presentación (sobre o ladrillo y su tamaño) se toma del catálogo, para que cambiarla ahí
  // actualice el costeo de las recetas que ya usan la cepa.
  const costRecipe = strain && strain.form === r.yeast.form
    ? { ...r, yeast: { ...r.yeast, packSize: strain.packSize, bulk: strain.form === 'dry' && strain.bulk ? true : undefined } }
    : r;
  const y = costRecipe.yeast;
  const c = computeCost(costRecipe, inputs, prices);
  const money = (v: number) => formatMoney(v, prices.currency);

  /** Cambia la presentación de la cepa en el catálogo, conservando el precio por gramo si ya había uno. */
  const setYeastBulk = (bulk: boolean) => {
    if (!strain) return;
    const oldG = strain.packSize || DRY_YEAST_PACK_G;
    const newG = bulk ? DRY_BRICK_G : DRY_YEAST_PACK_G;
    const perG = strain.pricePerPack > 0 ? strain.pricePerPack / oldG : 0;
    const pricePerPack = Math.round(perG * newG * 100) / 100;
    onYeastsChange(yeastCatalog.map((s) => (s.id === strain.id
      ? { ...s, bulk: bulk || undefined, packSize: newG, pricePerPack } : s)));
    if (pricePerPack > 0) {
      setPrices((p) => {
        const key = Object.keys(p.yeastPerPack).find((k) => sameName(k, r.yeast.name)) ?? r.yeast.name;
        return { ...p, yeastPerPack: { ...p.yeastPerPack, [key]: pricePerPack } };
      });
    }
  };

  /** Guarda el precio con la misma llave que ya existe (sin importar mayúsculas) o con el nombre tal cual. */
  const setIngredientPrice = (table: keyof PriceBook, name: string, value: number) => {
    // Si la malta o el lúpulo está en su catálogo, el precio se guarda también ahí.
    if (table === 'fermentablesPerKg' && malts.some((m) => sameName(m.name, name))) {
      onMaltsChange(malts.map((m) => (sameName(m.name, name) ? { ...m, pricePerKg: value } : m)));
    }
    if (table === 'hopsPerKg' && hopCatalog.some((h) => sameName(h.name, name))) {
      onHopsChange(hopCatalog.map((h) => (sameName(h.name, name) ? { ...h, pricePerKg: value } : h)));
    }
    // Levadura en ladrillo: en el costeo se escribe el precio por gramo; se guarda como precio del ladrillo.
    if (table === 'yeastPerPack' && y.form === 'dry' && y.bulk && sameName(r.yeast.name, name)) {
      value = Math.round(value * (y.packSize || 500) * 100) / 100;
    }
    if (table === 'yeastPerPack' && strain && sameName(r.yeast.name, name)) {
      onYeastsChange(yeastCatalog.map((s) => (s.id === strain.id ? { ...s, pricePerPack: value } : s)));
    }
    setPrices((p) => {
      const current = p[table] as Record<string, number>;
      const key = Object.keys(current).find((k) => k.trim().toLowerCase() === name.trim().toLowerCase()) ?? name.trim();
      return { ...p, [table]: { ...current, [key]: value } };
    });
  };

  const fills = fillsOf(inputs, c.availableL, prices.packages);
  const setFills = (f: PackageFill[]) => set({ fills: f });
  const setFill = (i: number, patch: Partial<PackageFill>) => setFills(fills.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const pkgOf = (id: string) => prices.packages.find((p) => p.id === id);
  /** Piezas que caben en lo que sobra, contando las que esta fila ya tiene. */
  const fitRest = (i: number) => {
    const pkg = pkgOf(fills[i].packageId);
    if (!pkg || pkg.volumeMl <= 0) return;
    const otherL = fills.reduce((sum, f, j) => (j === i ? sum : sum + (Math.max(Math.floor(f.count || 0), 0) * (pkgOf(f.packageId)?.volumeMl ?? 0)) / 1000), 0);
    setFill(i, { count: Math.max(Math.floor(((c.availableL - otherL) * 1000) / pkg.volumeMl + 1e-9), 0) });
  };
  const setPkg = (id: string, patch: Partial<PackageOption>) =>
    setPrices((p) => ({ ...p, packages: p.packages.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const usedPkgs = prices.packages.filter((p) => fills.some((f) => f.packageId === p.id));
  const fmtL = (l: number) => l.toLocaleString('es-MX', { maximumFractionDigits: 1 });

  const ingredientLines = c.lines.filter((l) => PRICE_TABLE[l.category]);
  const priceInput = (l: CostLine) => {
    if (l.priceField) {
      const field = l.priceField;
      return <NumField value={prices[field] ?? 0} placeholder="sin precio" onChange={(v) => setPrices((p) => ({ ...p, [field]: v }))} />;
    }
    const table = PRICE_TABLE[l.category]!;
    return (
      <NumField value={l.unitPrice} placeholder="sin precio" onChange={(v) => setIngredientPrice(table, l.name, v)} />
    );
  };

  return (
    <section className="card">
      <h2>Costeo del lote <small>{money(c.total)}</small></h2>

      <div className="metrics">
        <div className="metric">
          <div className="metric-label">Total del lote</div>
          <div className="metric-value">{money(c.total)}</div>
          <div className="metric-range">{r.batchSizeL} L al fermentador</div>
        </div>
        <div className="metric">
          <div className="metric-label">Por litro envasado</div>
          <div className="metric-value">{money(c.perLiter)}</div>
          <div className="metric-range">{fmtL(c.packagedL)} de {fmtL(c.availableL)} L envasados</div>
        </div>
        {c.formats.map((f) => (
          <div className="metric" key={f.package.id}>
            <div className="metric-label">Por {f.package.name}</div>
            <div className="metric-value">{money(f.perUnit)}</div>
            <div className="metric-range">{f.count} pzas · {money(f.perLiter)}/L</div>
          </div>
        ))}
        {(['malta', 'lupulo'] as CostCategory[]).map((k) => (
          <div className="metric" key={k}>
            <div className="metric-label">{CATEGORY_LABEL[k]}</div>
            <div className="metric-value">{money(c.byCategory[k])}</div>
            <div className="metric-range">{c.total ? ((c.byCategory[k] / c.total) * 100).toFixed(0) : 0} % del total</div>
          </div>
        ))}
      </div>

      <h3>Ingredientes</h3>
      <table>
        <thead><tr><th>Ingrediente</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th><th /></tr></thead>
        <tbody>
          {ingredientLines.map((l) => (
            <tr key={l.category + l.name}>
              <td>{l.name}{l.missingPrice && <span className="warn-text"> · sin precio</span>}</td>
              <td className="num">{l.amount.toLocaleString('es-MX', { maximumFractionDigits: 3 })} {l.unit}</td>
              <td>{priceInput(l)} <small>/ {l.priceUnit}</small></td>
              <td className="num">{money(l.cost)}</td>
              <td>
                {l.category === 'sales' && inputs.salts.some((s) => s.name.trim().toLowerCase() === l.name.trim().toLowerCase()) && (
                  <button className="icon" aria-label="Quitar"
                    onClick={() => set({ salts: inputs.salts.filter((s) => s.name.trim().toLowerCase() !== l.name.trim().toLowerCase()) })}>×</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {y.form === 'dry' && (
        <div className="grid">
          <label>La levadura seca la compro en
            <select value={y.bulk ? 'bulk' : 'pack'} disabled={!strain}
              onChange={(e) => strain && setYeastBulk(e.target.value === 'bulk')}>
              <option value="pack">Sobres de {y.bulk ? DRY_YEAST_PACK_G : (y.packSize || DRY_YEAST_PACK_G)} g</option>
              <option value="bulk">Ladrillo de {y.bulk ? (y.packSize || 500) : 500} g (por gramo)</option>
            </select>
          </label>
          <p className="hint">
            {y.bulk
              ? 'Escribe arriba el precio por gramo (precio del ladrillo ÷ sus gramos); se cobran solo los gramos usados.'
              : 'Se cuentan sobres enteros; el precio de arriba es por sobre.'}
            {!strain && ' Elige la levadura del catálogo en la receta para poder cambiar la presentación.'}
          </p>
        </div>
      )}
      {r.yeast.form === 'slurry' && (
        <p className="hint">Slurry: se cobra proporcional a los mL (precio por {r.yeast.packSize || 1000} mL; 0 si es cosecha propia).</p>
      )}

      <h3>Sales para el agua</h3>
      {waterSaltUses(r).length > 0 ? (
        <p className="hint">
          De "Agua y sales": {waterSaltUses(r).map((s) => `${s.name} ${s.amountG.toFixed(2)} g`).join(' · ')}.
          Se cuentan solas; para cambiarlas, edítalas en esa sección.
        </p>
      ) : (
        <p className="hint">Las sales que calcules en "Agua y sales" se suman aquí solas.</p>
      )}
      <table>
        <tbody>
          {inputs.salts.map((s, i) => (
            <tr key={i}>
              <td>{s.name}{waterNames.has(s.name.trim().toLowerCase()) && <span className="warn-text"> · también está en Agua y sales: se suma</span>}</td>
              <td><NumField value={s.amountG} onChange={(v) => set({ salts: inputs.salts.map((x, j) => (j === i ? { ...x, amountG: v } : x)) })} /> g</td>
            </tr>
          ))}
        </tbody>
      </table>
      <select value="" onChange={(e) => e.target.value && set({ salts: [...inputs.salts, { name: e.target.value, amountG: 1 }] })}>
        <option value="">+ Agregar otra sal a mano…</option>
        {SALTS.filter((s) => !waterNames.has(s.toLowerCase())).map((s) => <option key={s} value={s}>{s}</option>)}
      </select>

      <h3>Energía, agua y gas</h3>
      <div className="grid">
        <label>Electricidad usada (kWh)<NumField value={inputs.electricityKwh} onChange={(v) => set({ electricityKwh: v })} /></label>
        <label>Precio por kWh<NumField value={prices.electricityPerKwh} onChange={(v) => setPrices({ ...prices, electricityPerKwh: v })} /></label>
        <label>Agua usada (L)<NumField value={inputs.waterL} onChange={(v) => set({ waterL: v })} /></label>
        <label>Precio por m³ de agua<NumField value={prices.waterPerM3} onChange={(v) => setPrices({ ...prices, waterPerM3: v })} /></label>
        <label>Gas usado (kg)<NumField value={inputs.gasKg} onChange={(v) => set({ gasKg: v })} /></label>
        <label>Precio por kg de gas<NumField value={prices.gasPerKg} onChange={(v) => setPrices({ ...prices, gasPerKg: v })} /></label>
      </div>
      <p className="hint">Agua: incluye macerado, lavado, enfriado y limpieza si quieres el costo real.</p>

      <h3>Carbonatación en unitanque</h3>
      <label className="check">
        <input type="checkbox" checked={!!inputs.carbonation}
          onChange={(e) => set({ carbonation: e.target.checked ? DEFAULT_CARBONATION : undefined })} />
        Carbonato con CO₂ en el unitanque
      </label>
      {inputs.carbonation && (() => {
        const carb = inputs.carbonation;
        const setCarb = (patch: Partial<typeof carb>) => set({ carbonation: { ...carb, ...patch } });
        const co2 = carbonationCo2Kg(r.batchSizeL, carb);
        return <>
          <div className="grid">
            <label>Volúmenes de CO₂ objetivo<NumField value={carb.targetVolumes} onChange={(v) => setCarb({ targetVolumes: v })} /></label>
            <label>Temp. más alta tras fermentar (°C)<NumField value={carb.beerTempC} onChange={(v) => setCarb({ beerTempC: v })} /></label>
            <label>Consumo real (× el teórico)<NumField value={carb.usageFactor} onChange={(v) => setCarb({ usageFactor: v })} /></label>
            <label>Precio por kg de CO₂<NumField value={prices.co2PerKg ?? 0} onChange={(v) => setPrices({ ...prices, co2PerKg: v })} /></label>
          </div>
          <p className="hint">
            La cerveza ya trae {co2.residual.toFixed(2)} vol. de la fermentación; faltan {co2.volumesToAdd.toFixed(2)} vol.
            para {r.batchSizeL} L = {co2.theoreticalKg.toFixed(2)} kg disueltos. Con purgas, piedra y contrapresión se
            gastan ≈ {co2.realKg.toFixed(2)} kg → {money(co2.realKg * (prices.co2PerKg ?? 0))}.
            Referencia de volúmenes: ales británicas 1.5–2.2, ales y lagers americanas 2.2–2.7, trigo y belgas 2.8–4.5.
            El factor de consumo es un supuesto: ajústalo con lo que baje tu cilindro en un lote real.
          </p>
        </>;
      })()}

      <h3>Envasado</h3>
      <div className="grid">
        <label>Pérdidas al envasar (%)<NumField value={inputs.packagingLossPct} onChange={(v) => set({ packagingLossPct: v })} /></label>
      </div>
      <p className="hint">
        Quedan {fmtL(c.availableL)} L para envasar ({r.batchSizeL} L al fermentador menos {inputs.packagingLossPct} % de pérdidas).
        Reparte esos litros entre barriles y botellas.
      </p>
      <table>
        <thead><tr><th>Formato</th><th>Piezas</th><th>Litros</th><th>Costo por pieza</th><th /></tr></thead>
        <tbody>
          {fills.map((f, i) => {
            const pkg = pkgOf(f.packageId);
            const fc = c.formats.find((x) => x.package.id === f.packageId);
            const liters = pkg ? (Math.max(Math.floor(f.count || 0), 0) * pkg.volumeMl) / 1000 : 0;
            return (
              <tr key={i}>
                <td>
                  <select value={f.packageId} onChange={(e) => setFill(i, { packageId: e.target.value })}>
                    {!pkg && <option value={f.packageId}>(envase borrado)</option>}
                    {prices.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </td>
                <td><NumField value={f.count} onChange={(v) => setFill(i, { count: Math.max(Math.floor(v), 0) })} /></td>
                <td className="num">{fmtL(liters)} L</td>
                <td className="num">{fc ? money(fc.perUnit) : '—'}</td>
                <td>
                  <button onClick={() => fitRest(i)} title="Llenar con este formato todo lo que falta">Llenar el resto</button>
                  <button className="icon" aria-label="Quitar" onClick={() => setFills(fills.filter((_, j) => j !== i))}>×</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <select value="" onChange={(e) => e.target.value && setFills([...fills, { packageId: e.target.value, count: 0 }])}>
        <option value="">+ Agregar formato (barril, botella, growler)…</option>
        {prices.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      {c.unassignedL < -0.05 && (
        <p className="warn-text">
          El plan pide {fmtL(c.packagedL)} L y solo hay {fmtL(c.availableL)} L: sobran {fmtL(-c.unassignedL)} L de envases.
        </p>
      )}
      {c.unassignedL > 0.05 && fills.length > 0 && (
        <p className="hint">
          Quedan {fmtL(c.unassignedL)} L sin envasar. El costo por litro y por pieza se calcula solo sobre lo envasado,
          así que la cerveza que no se envasa encarece lo demás.
        </p>
      )}
      {usedPkgs.length > 0 && (
        <table>
          <thead><tr><th>Precios por pieza</th><th>Volumen (mL)</th><th>Envase</th><th>Tapa</th><th>Etiqueta</th></tr></thead>
          <tbody>
            {usedPkgs.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td><NumField value={p.volumeMl} onChange={(v) => setPkg(p.id, { volumeMl: v })} /></td>
                <td><NumField value={p.containerPrice} onChange={(v) => setPkg(p.id, { containerPrice: v })} /></td>
                <td><NumField value={p.closurePrice} onChange={(v) => setPkg(p.id, { closurePrice: v })} /></td>
                <td><NumField value={p.labelPrice} onChange={(v) => setPkg(p.id, { labelPrice: v })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="hint">
        Barriles retornables y growlers que trae el cliente van con envase en 0; si quieres cargar lavado, CO₂ o el
        desgaste del barril, ponlo en "Envase". El costo por pieza = cerveza ({money(c.liquidPerLiter)}/L) × volumen + envase, tapa y etiqueta.
      </p>

      <h3>Otros gastos del lote</h3>
      <table>
        <tbody>
          {inputs.extras.map((e, i) => (
            <tr key={i}>
              <td><input value={e.name} placeholder="Ej.: CO₂, clarificante" onChange={(ev) => set({ extras: inputs.extras.map((x, j) => (j === i ? { ...x, name: ev.target.value } : x)) })} /></td>
              <td><NumField value={e.cost} onChange={(v) => set({ extras: inputs.extras.map((x, j) => (j === i ? { ...x, cost: v } : x)) })} /></td>
              <td><button className="icon" aria-label="Quitar" onClick={() => set({ extras: inputs.extras.filter((_, j) => j !== i) })}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button onClick={() => set({ extras: [...inputs.extras, { name: '', cost: 0 }] })}>+ Agregar gasto</button>

      <h3>Desglose</h3>
      <table>
        <tbody>
          {(Object.keys(CATEGORY_LABEL) as CostCategory[]).map((k) => (
            <tr key={k}>
              <td>{CATEGORY_LABEL[k]}</td>
              <td className="num">{money(c.byCategory[k])}</td>
              <td className="num">{c.total ? ((c.byCategory[k] / c.total) * 100).toFixed(1) : '0'} %</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="grid">
        <label>Moneda
          <select value={prices.currency} onChange={(e) => setPrices({ ...prices, currency: e.target.value })}>
            {CURRENCIES.map((cur) => <option key={cur} value={cur}>{cur}</option>)}
          </select>
        </label>
      </div>
      {c.missingPrices.length > 0 && (
        <p className="warn-text">Sin precio (cuentan como 0): {c.missingPrices.join(', ')}.</p>
      )}
      <p className="hint">
        Los precios se guardan en este navegador y valen para todas tus recetas. Los que vienen cargados son
        ejemplos aproximados, no cotizaciones: cámbialos por los de tu proveedor. Cambiar la moneda no convierte los montos.
      </p>
    </section>
  );
}
