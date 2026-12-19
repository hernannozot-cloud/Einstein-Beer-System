import { useEffect, useState } from 'react';
import type { Malt, Recipe } from './lib/types';
import { blankRecipe, loadMalts, loadRecipes, sampleRecipe, saveMalts, saveRecipes } from './lib/storage';
import { RecipeEditor } from './components/RecipeEditor';
import { WaterProfilesPage } from './components/WaterProfilesPage';
import { MaltsPage } from './components/MaltsPage';

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const stored = loadRecipes();
    return stored.length ? stored : [sampleRecipe()];
  });
  const [selectedId, setSelectedId] = useState<string>(() => recipes[0]?.id ?? '');
  const [view, setView] = useState<'recipes' | 'water' | 'malts'>('recipes');
  const [malts, setMalts] = useState<Malt[]>(loadMalts);

  useEffect(() => saveRecipes(recipes), [recipes]);
  // Se guarda también la primera vez, para que las recetas encuentren las maltas del catálogo base por id.
  useEffect(() => saveMalts(malts), [malts]);

  const selected = recipes.find((r) => r.id === selectedId) ?? recipes[0];

  const update = (r: Recipe) =>
    setRecipes((list) => list.map((x) => (x.id === r.id ? { ...r, updatedAt: new Date().toISOString() } : x)));

  const add = (r: Recipe) => {
    setRecipes((list) => [...list, r]);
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
        <p className="hint">Las recetas se guardan en este navegador.</p>
      </aside>
      <main>
        {view === 'water' && <WaterProfilesPage />}
        {view === 'malts' && <MaltsPage malts={malts} onChange={setMalts} />}
        {view === 'recipes' && selected && (
          <RecipeEditor
            key={selected.id}
            recipe={selected}
            malts={malts}
            onChange={update}
            onCreate={add}
            onDelete={() => remove(selected.id)}
          />
        )}
      </main>
    </div>
  );
}
