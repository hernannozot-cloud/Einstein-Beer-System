// Perfiles de agua predefinidos, en ppm. Son valores de REFERENCIA aproximados:
// las ciudades históricas varían según la fuente y los perfiles por estilo son
// puntos de partida habituales, no reglas. Todos se pueden editar en la receta.
import type { WaterProfile } from '../lib/types';

/** Aguas de partida típicas. Para tu agua de la llave usa el análisis de tu proveedor. */
export const SOURCE_PROFILES: WaterProfile[] = [
  { name: 'Destilada / ósmosis inversa', ca: 0, mg: 0, na: 0, cl: 0, so4: 0, hco3: 0 },
  { name: 'Agua blanda (ejemplo)', ca: 15, mg: 4, na: 10, cl: 15, so4: 10, hco3: 50 },
  { name: 'Agua dura (ejemplo)', ca: 90, mg: 25, na: 30, cl: 50, so4: 60, hco3: 250 },
];

/** Perfiles objetivo: por estilo de cerveza y ciudades cerveceras históricas. */
export const TARGET_PROFILES: WaterProfile[] = [
  { name: 'Lager clara y suave (Pilsner)', ca: 25, mg: 3, na: 5, cl: 30, so4: 25, hco3: 0 },
  { name: 'Balanceada', ca: 60, mg: 10, na: 15, cl: 75, so4: 80, hco3: 0 },
  { name: 'Clara y amarga (Pale Ale / IPA)', ca: 110, mg: 18, na: 16, cl: 50, so4: 275, hco3: 0 },
  { name: 'Lupulada jugosa (NEIPA)', ca: 120, mg: 15, na: 20, cl: 200, so4: 100, hco3: 0 },
  { name: 'Maltosa (ámbar / Märzen)', ca: 60, mg: 10, na: 20, cl: 100, so4: 50, hco3: 40 },
  { name: 'Oscura (Porter / Stout)', ca: 60, mg: 10, na: 30, cl: 60, so4: 50, hco3: 120 },
  { name: 'Ciudad: Pilsen', ca: 7, mg: 2, na: 2, cl: 5, so4: 5, hco3: 25 },
  { name: 'Ciudad: Burton upon Trent', ca: 295, mg: 45, na: 55, cl: 25, so4: 725, hco3: 300 },
  { name: 'Ciudad: Dublín', ca: 118, mg: 4, na: 12, cl: 19, so4: 55, hco3: 319 },
  { name: 'Ciudad: Múnich', ca: 76, mg: 18, na: 2, cl: 2, so4: 10, hco3: 152 },
  { name: 'Ciudad: Londres', ca: 52, mg: 32, na: 86, cl: 34, so4: 32, hco3: 104 },
];
