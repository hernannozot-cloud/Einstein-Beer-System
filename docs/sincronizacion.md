# Sincronizar entre computadoras (Supabase)

La app guarda todo en el navegador. Si además inicias sesión con tu correo, sube y baja tus
recetas, perfiles de agua, maltas, lúpulos, levaduras y precios a una base de datos en Supabase, así
ves lo mismo en todas tus computadoras. Cada persona ve solo sus propios datos.

Se hace **una sola vez** y toma unos 15 minutos.

## 1. Crear el proyecto en Supabase

1. Entra a <https://supabase.com>, crea una cuenta (gratis) y toca **New project**.
2. Nombre: `einstein-beer`. Inventa una contraseña de base de datos y guárdala en tu gestor
   de contraseñas (no la vas a necesitar en la app y **no la compartas**). Región: la más cercana
   (por ejemplo, *East US*). Plan: **Free**.
3. Espera a que termine de crearse (1 o 2 minutos).

## 2. Crear las tablas

1. Menú izquierdo → **SQL Editor** → **New query**.
2. Copia todo el archivo [`supabase/schema.sql`](../supabase/schema.sql), pégalo y toca **Run**.
3. Abre otra consulta nueva, pega esto con **tu** correo en minúsculas y toca **Run**:
   ```sql
   insert into public.ebs_allowed_emails (email) values ('tu-correo@ejemplo.com');
   ```
   Para cada socio, repite esa línea con su correo. Para quitar a alguien:
   `delete from public.ebs_allowed_emails where email = 'correo@ejemplo.com';`

## 3. Decirle a Supabase dónde vive la app

1. Menú izquierdo → **Authentication** → **URL Configuration**.
2. En **Site URL** pon la dirección de tu app publicada, por ejemplo
   `https://hernannozot-cloud.github.io/Einstein-Beer-System/`, y guarda.
3. En **Redirect URLs** agrega esa misma dirección (y `http://localhost:5173/` si la corres en tu compu).

## 4. Pasarle a GitHub los dos datos públicos

1. En Supabase: **Project Settings** → **Data API** (o **API**) → copia el **Project URL**.
   Luego **API Keys** → copia la **Publishable key** (empieza con `sb_publishable_`).
   La *publishable key* es pública por diseño. **La _secret key_ nunca va en ningún lado.**
2. En GitHub, en el repositorio: **Settings** → **Secrets and variables** → **Actions** →
   pestaña **Variables** → **New repository variable**, dos veces:
   - Nombre `SUPABASE_URL`, valor: el Project URL.
   - Nombre `SUPABASE_PUBLISHABLE_KEY`, valor: la publishable key.
3. Pestaña **Actions** del repositorio → **Publicar en GitHub Pages** → **Run workflow**
   (o espera al próximo cambio en `main`).

## 5. Usarla

1. Abre la app. Abajo a la izquierda aparece **☁️ Sincronizar entre computadoras**.
2. Escribe tu correo → **Entrar con enlace** → abre el correo **en el mismo navegador** y toca el enlace.
3. La primera vez, lo que ya tenías en esa computadora se sube a la nube. En la segunda
   computadora, lo de la nube se junta con lo que hubiera ahí (no se borra nada).

## Cómo funciona y qué tener en cuenta

- **Sin internet** la app sigue funcionando; los cambios se suben solos al reconectar.
- Se sincroniza al cambiar algo (a los 1.5 s), al volver a la pestaña y cada minuto.
- Si cambiaste lo mismo en dos computadoras sin conexión, las recetas, maltas, lúpulos, levaduras y perfiles
  se juntan (gana la versión editada más reciente de cada receta). En la lista de precios gana
  la última computadora que sincronizó. Una receta borrada en una computadora mientras la otra
  la editaba sin conexión puede reaparecer.
- **Salir** no borra los datos de esa computadora. En una computadora compartida, usa una
  ventana de incógnito o un perfil de navegador propio.
- Plan gratis de Supabase: si nadie usa la app en **7 días**, el proyecto se pausa. Los datos no
  se pierden: entra a supabase.com y toca **Restore project**. Además, el correo integrado de
  Supabase manda pocos correos por hora; alcanza para entrar de vez en cuando (la sesión queda abierta).
- Si alguien que no está en la lista intenta entrar, la app le dice "Correo no permitido" y no
  puede leer ni guardar nada.
