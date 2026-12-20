import { useEffect, useState } from 'react';
import type { HopVariety, Malt, Recipe, YeastStrain } from './lib/types';
import {
  blankRecipe, loadHops, loadMalts, loadRecipes, loadYeasts, sampleRecipe, saveHops, saveMalts, saveRecipes, saveYeasts,
} from './lib/storage';
import { RecipeEditor } from './components/RecipeEditor';
import { WaterProfilesPage } from './components/WaterProfilesPage';
import { MaltsPage } from './components/MaltsPage';
import { HopsPage } from './components/HopsPage';
import { YeastsPage } from './components/YeastsPage';
import { CloudPanel } from './components/CloudPanel';
import { onRemoteData, startCloud } from './lib/cloud';

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const stored = loadRecipes();
    return stored.length ? stored : [sampleRecipe()];
  });
  const [selectedId, setSelectedId] = useState<string>(() => recipes[0]?.id ?? '');
  const [view, setView] = useState<'recipes' | 'water' | 'malts' | 'hops' | 'yeasts'>('recipes');
  const [malts, setMalts] = useState<Malt[]>(loadMalts);
  const [hops, setHops] = useState<HopVariety[]>(loadHops);
  const [yeasts, setYeasts] = useState<YeastStrain[]>(loadYeasts);

  useEffect(() => saveRecipes(recipes), [recipes]);
  // Se guarda también la primera vez, para que las recetas encuentren las maltas del catálogo base por id.
  useEffect(() => saveMalts(malts), [malts]);
  useEffect(() => saveHops(hops), [hops]);
  useEffect(() => saveYeasts(yeasts), [yeasts]);

  // Sincronización: cuando llegan datos de otra computadora se vuelven a leer y se redibujan
  // las pantallas que leen directo del navegador (precios, perfiles de agua).
  const [dataVersion, setDataVersion] = useState(0);
  useEffect(() => {
    startCloud();
    return onRemoteData(() => {
      const stored = loadRecipes();
      setRecipes(stored.length ? stored : [sampleRecipe()]);
      setMalts(loadMalts());
      setHops(loadHops());
      setYeasts(loadYeasts());
      setDataVersion((v) => v + 1);
    });
  }, []);

  const selected = recipes.find((r) => r.id === selectedId) ?? recipes[0];

  const update = (r: Recipe) =>
    setRecipes((list) => list.map((x) => (x.id === r.id ? { ...r, sample: undefined, updatedAt: new Date().toISOString() } : x)));

  const add = (r: Recipe) => {
    setRecipes((list) => [...list, { ...r, sample: undefined }]);
    setSelectedId(r.id);
    setView('recipes');
  };

  const remove = (id: string) => {
    const rest = recipes.filter((r) => r.id !== id);
    const next = rest.length ? rest : [blankRecipe()];
    setRecipes(next);
    setSelectedId(next[0].id);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="brand">
          <img src="logo-light.png" alt="Einstein & Nozot · ¡Haz cerveza, carajo!" />
          <span>Einstein Beer System</span>
        </h1>
        <nav className="menu">
          <button className={view === 'water' ? 'active' : ''} onClick={() => setView('water')}>
            <span className="menu-icon" aria-hidden="true">💧</span> PERFIL DE AGUA
          </button>
          <button className={view === 'malts' ? 'active' : ''} onClick={() => setView('malts')}>
            <span className="menu-icon" aria-hidden="true">🌾</span> MALTAS
          </button>
          <button className={view === 'hops' ? 'active' : ''} onClick={() => setView('hops')}>
            <span className="menu-icon" aria-hidden="true">🌿</span> LÚPULOS
          </button>
          <button className={view === 'yeasts' ? 'active' : ''} onClick={() => setView('yeasts')}>
            <span className="menu-icon" aria-hidden="true">🧫</span> LEVADURAS
          </button>
        </nav>
        <button className="primary" onClick={() => add(blankRecipe())}>+ Nueva receta</button>
        <ul className="recipe-list">
          {recipes.map((r) => (
            <li key={r.id}>
              <button
                className={view === 'recipes' && r.id === selected?.id ? 'active' : ''}
                onClick={() => { setSelectedId(r.id); setView('recipes'); }}
              >
                {r.name || 'Sin nombre'}
                <small>{r.batchSizeL} L · {r.styleId}</small>
              </button>
            </li>
          ))}
        </ul>
        <CloudPanel />
      </aside>
      <main key={dataVersion}>
        {view === 'water' && <WaterProfilesPage />}
        {view === 'malts' && <MaltsPage malts={malts} onChange={setMalts} />}
        {view === 'hops' && <HopsPage hops={hops} onChange={setHops} />}
        {view === 'yeasts' && <YeastsPage yeasts={yeasts} onChange={setYeasts} />}
        {view === 'recipes' && selected && (
          <RecipeEditor
            key={selected.id}
            recipe={selected}
            malts={malts}
            hopCatalog={hops}
            yeastCatalog={yeasts}
            onYeastsChange={setYeasts}
            onMaltsChange={setMalts}
            onHopsChange={setHops}
            onChange={update}
            onCreate={add}
            onDelete={() => remove(selected.id)}
          />
        )}
      </main>
    </div>
  );
}
