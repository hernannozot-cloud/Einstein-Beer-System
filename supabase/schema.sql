-- Einstein Beer System: tablas para sincronizar los datos entre computadoras.
-- Pegar completo en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.

-- 1) Correos que pueden usar la app. Agrega aquí el tuyo y el de cada socio.
create table if not exists public.ebs_allowed_emails (
  email text primary key check (email = lower(email))
);
alter table public.ebs_allowed_emails enable row level security;
-- Sin políticas: nadie la puede leer ni cambiar desde la app, solo tú desde el panel de Supabase.

-- ¿El usuario que inició sesión está en la lista?
create or replace function public.ebs_is_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ebs_allowed_emails
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.ebs_is_allowed() from public, anon;
grant execute on function public.ebs_is_allowed() to authenticated;

-- 2) Los datos de cada persona: una fila por colección (recetas, maltas, lúpulos, perfiles de agua, precios).
create table if not exists public.ebs_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.ebs_data enable row level security;
-- Permiso explícito para la app (algunos proyectos nuevos no lo dan solo).
grant select, insert, update, delete on public.ebs_data to authenticated;
revoke all on public.ebs_data from anon;
revoke all on public.ebs_allowed_emails from anon, authenticated;

create or replace function public.ebs_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists ebs_data_touch on public.ebs_data;
create trigger ebs_data_touch before update on public.ebs_data
  for each row execute function public.ebs_touch();

-- Cada persona ve y cambia solo sus propios datos, y solo si su correo está permitido.
drop policy if exists "ebs_data_own" on public.ebs_data;
create policy "ebs_data_own" on public.ebs_data
  for all to authenticated
  using ((select auth.uid()) = user_id and (select public.ebs_is_allowed()))
  with check ((select auth.uid()) = user_id and (select public.ebs_is_allowed()));

-- 3) Tu correo (cámbialo por el tuyo, en minúsculas). Para un socio, repite la línea con su correo.
-- insert into public.ebs_allowed_emails (email) values ('tu-correo@ejemplo.com') on conflict do nothing;
