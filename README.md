<p align="center"><img src="docs/logo.png" alt="Gonzalez &amp; Nozot" width="480"></p>

# Beer Software

Sistema de gestión de recetas de cerveza que corre en el navegador. Versión 0.1: base del sistema y calculadora de recetas.

## Qué hace hoy

- Crear, editar, duplicar por escalado y borrar recetas (se guardan en el navegador; opcionalmente se sincronizan entre computadoras).
- **Sincronización entre computadoras** con inicio de sesión por correo (Supabase). Cada persona ve solo sus datos y la app sigue funcionando sin internet. Configuración paso a paso: [docs/sincronizacion.md](docs/sincronizacion.md).
- Maltas y fermentables, lúpulos y levadura, con un catálogo inicial de valores típicos editables.
- Cálculos: **OG**, **FG**, **ABV**, **IBU (Tinseth)**, **color SRM (Morey)** y EBC, BU:GU, y **tasa de inoculación de levadura**.
- **Kilos de malta por objetivo**: eliges las maltas y el % de cada una en la molienda, fijas un % de alcohol o una OG (o lo dejas vacío y usa el punto medio del estilo BJCP) y la app calcula los kg con el lote, la eficiencia y el PPG. También se pueden cargar los kg a mano.
- **Brewday** (menú lateral): registro de cada lote producido. Se crea desde una receta (copia lo planeado: OG, FG, ABV, volúmenes, agua, pH de macerado, eficiencia; si el lote es de otro tamaño se escala). Se cargan los valores del día de cocción (agua y temperatura de macerado y lavado, pH, volumen y densidad pre-hervor, volumen al final del hervor, OG, litros al fermentador, temperatura de inoculación, FG, pH final, litros envasados) y una lista libre de mediciones con fecha y hora (densidad, temperatura, pH, volumen, nota) para seguir la fermentación. Muestra planeado vs real con ABV, atenuación, eficiencia pre-hervor y al fermentador, y evaporación reales. Se sincroniza igual que las recetas.
- **Brewhouse** (menú lateral): perfiles de tu equipo con capacidad del HLT y su fondo muerto con tuberías (se suma al agua a calentar y a cada llenado), macerador y olla de hervor/whirlpool, % libre en la olla, evaporación, contracción, pérdidas en olla y mangueras, absorción del lúpulo y del grano, fondo muerto y volumen del grano. Uno es el predeterminado para las recetas nuevas; si cambias un perfil, se actualizan las recetas que lo usan.
- **Volúmenes del lote**: en cada receta eliges el brewhouse y la app calcula de atrás para adelante, desde los litros netos al fermentador, el **volumen pre-hervor** y el **agua total**. Solo avisa en la receta si algún tanque no alcanza (y el lote máximo de la olla); el detalle va plegado en "Ver el cálculo".
- **Escalado** a otro tamaño de lote y/o a otra eficiencia.
- Comparación contra los rangos de los **110 estilos de la guía BJCP 2021**.
- **Perfil de agua** (menú): alta de tus análisis de agua con nombre, fuente (red municipal, lluvia, manantial, pozo), pH, cationes y aniones en mg/L, con chequeo de balance iónico.
- **Maltas** (menú lateral): catálogo editable con ~140 maltas de Weyermann, Château, Briess, BestMalz, Viking, Crisp, Simpsons, Dingemans, Rahr, Gladfield, Malteurop, Avangard y genéricas; tipo (base, trigo, especial de horno, caramelo, tostada, ácida, ahumada, adjunto, extracto, azúcar), color en °Lovibond con SRM/EBC, extracto FGDB, humedad, poder diastásico, uso máximo, precio y stock. En la receta avisa si te pasas del uso máximo, si no alcanza el poder diastásico o el stock, y suma el costo de las maltas.
- **Lúpulos** (menú lateral): ~110 variedades (EE.UU., Alemania, Reino Unido, Rep. Checa, Eslovenia, Francia, Polonia, Nueva Zelanda, Australia, Japón, Sudáfrica) con origen, uso, rango típico de alfa, % de alfa de tu lote, presentación (pellet T90, T45, Cryo/LupuLN2, flor, extracto CO2, aceite), aromas, precio y stock. En la receta el IBU usa el % de alfa de cada adición y la utilización de su presentación.
- **Levaduras** (menú lateral): ~165 cepas de Fermentis, Lallemand/LalBrew, White Labs, Wyeast, Imperial, Omega, Mangrove Jack's, CellarScience, Lalvin y slurry cosechado, con tipo, formato (seca, líquida, slurry), atenuación mín–máx, temperatura, floculación, tolerancia al alcohol, células y precio por paquete. Datos aproximados. En la receta se elige la cepa: su atenuación promedio da la FG y su formato define la unidad (g, sobres, mL), las células y la cantidad sugerida para la tasa de inoculación.
- **Agua y sales**: agua de partida y objetivo (Ca, Mg, Na, Cl, SO₄, HCO₃) con perfiles predefinidos editables y perfiles propios guardados; gramos de yeso, cloruro de calcio, Epsom, sal y bicarbonato repartidos entre macerado y lavado; ratio sulfato/cloruro; **pH de macerado estimado** y ácido láctico sugerido.

El costeo del lote toma solo los gramos de sales calculados en "Agua y sales".

## Cómo usarla en tu computadora

Necesitas [Node.js](https://nodejs.org) 20 o más reciente.

```bash
npm install
npm run dev      # abre http://localhost:5173
npm test         # corre las pruebas de los cálculos
npm run build    # genera la versión publicable en dist/
```

## Publicarla en internet (GitHub Pages)

El repositorio trae un flujo que publica la app cada vez que algo entra a `main`.
Solo hay que activarlo una vez: en GitHub, **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Fórmulas y supuestos

Todas las unidades son métricas (L, kg, g, °C).

| Cálculo | Fórmula | Supuestos |
|---|---|---|
| OG | Σ(kg × PPG × 8.3454 × eficiencia) / L | La eficiencia solo se aplica a granos y adjuntos macerados; extractos y azúcares aportan el 100 %. El volumen es el que entra al fermentador. |
| kg por objetivo | kg totales = puntos objetivo × L / Σ(%ᵢ × PPGᵢ × 8.3454 × eficiencia) | ABV → OG: OG = 1 + ABV / (131.25 × atenuación). Si el objetivo queda vacío se usa el punto medio del rango BJCP del estilo. Si los % no suman 100 se reparten en proporción. El % es por peso. |
| FG | 1 + (OG − 1) × (1 − atenuación) | Atenuación aparente de la ficha de la levadura. |
| ABV | (OG − FG) × 131.25 | Fórmula estándar; pierde precisión arriba de ~8 %. |
| IBU | Tinseth con el % de alfa del lote | Densidad de hervor = promedio entre pre-hervor y OG. Utilización vs. flor: pellet T90/T45, Cryo y extracto CO2 ×1.10 (CO2 = supuesto); aceite/extracto de aroma = 0. Dry hop = 0. Whirlpool se calcula con sus minutos como si fuera hervor (sobreestima). |
| PPG de una malta | 46.214 × FGDB % × (1 − humedad %) | No resta la diferencia molienda fina/gruesa (≈1.5 %): queda dentro de tu eficiencia. Valores del catálogo base aproximados: corrígelos con la hoja de análisis de tu lote. |
| Color de malta | SRM = 1.3546 × °L − 0.76; EBC = SRM × 1.97 | Se guarda en °L. |
| Poder diastásico | promedio ponderado de lo que se macera | Aviso si baja de 35 °Lintner (supuesto). °WK ≈ 3.5 × °L − 16. |
| SRM | Morey: 1.4922 × MCU^0.6859 | EBC = SRM × 1.97. |
| Levadura | tasa × mL × °Plato | Tasa automática: ale 0.75 (1.0 si OG > 1.060), lager 1.5 (2.0 si OG > 1.060) millones/mL/°P. Seca: 15 mil millones de células por gramo (supuesto editable). Líquida: 100 mil millones por sobre, ajustar viabilidad (~0.7 % menos por día desde su fabricación). |
| Sales | ppm = g / L × aporte de cada sal | Formas hidratadas: CaSO₄·2H₂O, CaCl₂·2H₂O, MgSO₄·7H₂O. Las sales se calculan para el agua total y se reparten por volumen, así macerado y lavado quedan con el mismo perfil. Sugerencia secuencial: Epsom → Mg, bicarbonato → HCO₃, NaCl → Na, yeso → SO₄, CaCl₂ → Cl; el Ca queda como resultado. Las sales no bajan iones (para eso, diluir). |
| Volúmenes de agua | automáticos si se dejan en 0 | Macerado 3 L/kg de grano. Lavado = pre-hervor + 1 L/kg absorbido por el grano − macerado. |
| pH de macerado | pH_DI + (alcalinidad residual mEq − ácido mEq) / buffer | pH en agua destilada por tipo de malta (aprox. mediciones de Kai Troester): base 5.72 − 0.023 × °L, caramelo 5.22 − 0.00504 × °L, tostada 4.71; buffer 40–45 mEq/kg·pH. Tipo de malta deducido del nombre. Alcalinidad residual de Kolbach. Error esperado ±0.1–0.2. |
| Ácido láctico | mEq/mL según concentración | 88 % ≈ 11.5 mEq/mL a pH 5.4 (pKa 3.86). Solo al macerado. |
| Eficiencia real (Brewday) | eficiencia de la receta × (puntos medidos × L) / (puntos planeados × L) | Puntos = (SG − 1) × 1000. Pre-hervor: densidad y litros en caliente contra los planeados en caliente. Al fermentador: OG y litros al fermentador. |
| Evaporación real | (L pre-hervor − L al final del hervor) / horas de hervor | Los dos volúmenes en caliente. |
| Escalado | cantidades × (lote nuevo / lote original) | Si cambia la eficiencia, los granos se multiplican por (eficiencia original / nueva). Supone la misma utilización de lúpulo. |

Los rangos BJCP 2021 vienen de [beerjson/bjcp-json](https://github.com/beerjson/bjcp-json). Los estilos de especialidad (categorías 28 a 34) no tienen rangos fijos.

## Estructura

```
src/lib/calc.ts       motor de cálculos (funciones puras, con pruebas en calc.test.ts)
src/lib/scale.ts      escalado de recetas
src/lib/styles.ts     estilos BJCP y comparación de rangos
src/lib/water.ts      agua, sales y pH de macerado (pruebas en water.test.ts)
src/lib/malts.ts      catálogo de maltas: PPG, color, chequeos de la receta (pruebas en malts.test.ts)
src/lib/hops.ts       catálogo de lúpulos: % alfa del lote, presentación, chequeos (pruebas en hops.test.ts)
src/lib/yeasts.ts     catálogo de levaduras: nombre en receta, cantidad sugerida, avisos (pruebas en yeasts.test.ts)
src/lib/batches.ts    Brewday: lotes, planeado vs real (pruebas en batches.test.ts)
src/lib/syncEngine.ts sincronización entre computadoras: versiones y combinación de datos (pruebas en syncEngine.test.ts)
src/lib/cloud.ts      conexión con Supabase (sesión por correo); apagada si no hay variables
supabase/schema.sql   tablas, lista de correos permitidos y permisos por usuario
src/data/             estilos BJCP 2021, catálogo de ingredientes y perfiles de agua
src/components/       interfaz (React)
```
