-- =============================================================================
-- Cotorrades · 0001 · Base: perfils, invitació i accés tancat
-- =============================================================================
-- Model d'accés:
--   * Hi ha exactament 8 perfils, creats aquí mateix (un per cotorra).
--   * Cada perfil té `user_id` NULL fins que una persona l'"agafa".
--   * Per crear un compte cal passar per l'enllaç d'invitació (codi secret):
--     el servidor (service role) afegeix el correu a `signup_allowlist` i
--     el hook `hook_abans_crear_usuaria` rebutja qualsevol altre correu.
--   * Una usuària d'Auth sense perfil agafat no veu res (RLS: es_cotorra()).
--
-- Convenció: tota la lògica sensible està en funcions SECURITY DEFINER amb
-- search_path fix, i les taules tenen permisos explícits (revoke + grant).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Secrets de l'app (codi d'invitació, correu de l'admin). Sense cap política:
-- només el service role i les funcions SECURITY DEFINER hi poden accedir.
-- ---------------------------------------------------------------------------
create table public.app_secrets (
  clau  text primary key,
  valor text not null
);
alter table public.app_secrets enable row level security;
revoke all on table public.app_secrets from anon, authenticated;

-- Codi d'invitació inicial aleatori (es pot canviar des del panell d'admin).
insert into public.app_secrets (clau, valor)
values ('codi_invitacio', substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
-- 'correu_admin' s'ha d'inserir a mà (vegeu README): només aquest correu pot
-- agafar el perfil d'administradora.

-- ---------------------------------------------------------------------------
-- Correus que han entrat amb una invitació vàlida.
-- ---------------------------------------------------------------------------
create table public.signup_allowlist (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.signup_allowlist enable row level security;
revoke all on table public.signup_allowlist from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Perfils de les 8 cotorres.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key default gen_random_uuid(),
  nom           text not null check (char_length(nom) between 1 and 40),
  nom_complet   text not null unique,          -- el que es veu a "Qui ets?"
  ordre         smallint not null unique,      -- ordre fix a les llistes
  is_admin      boolean not null default false,
  user_id       uuid unique references auth.users (id) on delete set null,
  email         text unique,
  avatar_path   text,                          -- ruta al bucket 'avatars'
  onboarded_at  timestamptz,
  comodi_usat   boolean not null default false,
  claimed_at    timestamptz,
  created_at    timestamptz not null default now()
);
alter table public.profiles enable row level security;

insert into public.profiles (nom, nom_complet, ordre, is_admin) values
  ('Marta',           'Marta',                     1, false),
  ('Cataina',         'Catalina Aina (Cataina)',   2, false),
  ('Catalina Arbona', 'Catalina Arbona',           3, false),
  ('Antònia',         'Antònia',                   4, false),
  ('Espe',            'Espe',                      5, false),
  ('Laura',           'Laura',                     6, false),
  ('Irene',           'Irene',                     7, false),
  ('Cata',            'Cata Torrens',              8, true);

-- Token personal del calendari (.ics). Taula a part perquè les altres no el
-- vegin: cadascuna només llegeix el seu.
create table public.calendar_tokens (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  token      text not null unique default replace(gen_random_uuid()::text, '-', '')
                                      || replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
alter table public.calendar_tokens enable row level security;
insert into public.calendar_tokens (profile_id) select id from public.profiles;

-- ---------------------------------------------------------------------------
-- Funcions d'ajuda per a RLS
-- ---------------------------------------------------------------------------
create or replace function public.current_profile_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select p.id from public.profiles p where p.user_id = (select auth.uid())
$$;

create or replace function public.es_cotorra()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.user_id = (select auth.uid()))
$$;

create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.user_id = (select auth.uid())),
    false)
$$;

-- ---------------------------------------------------------------------------
-- Polítiques i permisos de profiles
-- ---------------------------------------------------------------------------
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
-- Cadascuna només pot canviar aquests camps del seu perfil (la resta,
-- incloent is_admin i user_id, queda protegida per permisos de columna).
grant update (nom, avatar_path, onboarded_at) on table public.profiles to authenticated;

create policy "les cotorres veuen tots els perfils"
  on public.profiles for select to authenticated
  using ((select public.es_cotorra()));

create policy "cadascuna edita el seu perfil"
  on public.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.calendar_tokens from anon, authenticated;
grant select on table public.calendar_tokens to authenticated;
create policy "cadascuna veu el seu token"
  on public.calendar_tokens for select to authenticated
  using (profile_id = (select public.current_profile_id()));

-- Regenerar el token del calendari (si l'enllaç s'ha compartit per error).
create or replace function public.regenerar_token_calendari()
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_token text;
begin
  if not public.es_cotorra() then
    raise exception 'No autoritzada' using errcode = '42501';
  end if;
  update public.calendar_tokens
     set token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
         created_at = now()
   where profile_id = public.current_profile_id()
  returning token into v_token;
  return v_token;
end;
$$;

-- ---------------------------------------------------------------------------
-- Hook d'Auth "Before User Created": llista tancada.
-- Documentació: https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook
-- ---------------------------------------------------------------------------
create or replace function public.hook_abans_crear_usuaria(event jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_email text := lower(coalesce(event -> 'user' ->> 'email', ''));
begin
  if not exists (select 1 from public.signup_allowlist a where a.email = v_email) then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403,
      'message', 'Aquest correu no té invitació. Demana l''enllaç a la Cata 🦜'));
  end if;
  -- Límit de seguretat: 8 cotorres + marge per a errors (correus mal escrits).
  if (select count(*) from auth.users) >= 12 then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403,
      'message', 'Ja no hi caben més cotorres a la gàbia 🦜'));
  end if;
  return '{}'::jsonb;
end;
$$;

revoke execute on function public.hook_abans_crear_usuaria(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_abans_crear_usuaria(jsonb) to supabase_auth_admin;
grant select on table public.signup_allowlist to supabase_auth_admin;
-- El hook s'executa com a supabase_auth_admin; li cal una política per llegir.
create policy "el hook d'auth llegeix la llista"
  on public.signup_allowlist for select to supabase_auth_admin using (true);

-- ---------------------------------------------------------------------------
-- Invitació: el servidor (service role) comprova el codi i afegeix el correu.
-- ---------------------------------------------------------------------------
create or replace function public.acceptar_invitacio(p_email text, p_codi text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
begin
  if not exists (
    select 1 from public.app_secrets s
     where s.clau = 'codi_invitacio' and s.valor = trim(p_codi)
  ) then
    return false;
  end if;
  insert into public.signup_allowlist (email) values (v_email) on conflict do nothing;
  return true;
end;
$$;
revoke execute on function public.acceptar_invitacio(text, text) from public, anon, authenticated;
grant execute on function public.acceptar_invitacio(text, text) to service_role;

-- Està aquest correu ja a la llista? (per decidir si cal invitació)
create or replace function public.correu_convidat(p_email text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.signup_allowlist a where a.email = lower(trim(p_email)))
$$;
revoke execute on function public.correu_convidat(text) from public, anon, authenticated;
grant execute on function public.correu_convidat(text) to service_role;

-- ---------------------------------------------------------------------------
-- "Qui ets?": llista de perfils lliures i agafar-ne un.
-- ---------------------------------------------------------------------------
create or replace function public.perfils_lliures()
returns table (id uuid, nom_complet text, ordre smallint)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nom_complet, p.ordre
    from public.profiles p
   where p.user_id is null
     and (select auth.uid()) is not null
     and exists (
       select 1 from auth.users u
         join public.signup_allowlist a on a.email = lower(u.email)
        where u.id = (select auth.uid()))
   order by p.ordre
$$;
revoke execute on function public.perfils_lliures() from public, anon;
grant execute on function public.perfils_lliures() to authenticated;

create or replace function public.agafar_perfil(p_profile_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_admin boolean;
begin
  if v_uid is null then
    raise exception 'Cal iniciar sessió' using errcode = '42501';
  end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_uid;
  if not exists (select 1 from public.signup_allowlist a where a.email = v_email) then
    raise exception 'Aquest correu no té invitació' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles p where p.user_id = v_uid) then
    raise exception 'Ja tens un perfil' using errcode = 'P0001';
  end if;

  select p.is_admin into v_admin from public.profiles p where p.id = p_profile_id for update;
  if not found then
    raise exception 'Aquest perfil no existeix' using errcode = 'P0002';
  end if;
  -- El perfil d'admin només el pot agafar el correu configurat a app_secrets.
  if v_admin and not exists (
    select 1 from public.app_secrets s where s.clau = 'correu_admin' and lower(s.valor) = v_email
  ) then
    raise exception 'Aquest perfil està reservat' using errcode = '42501';
  end if;

  update public.profiles
     set user_id = v_uid, email = v_email, claimed_at = now()
   where id = p_profile_id and user_id is null;
  if not found then
    raise exception 'Algú ja ha agafat aquest nom' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function public.agafar_perfil(uuid) from public, anon;
grant execute on function public.agafar_perfil(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin: alliberar un perfil, consultar/canviar el codi d'invitació.
-- ---------------------------------------------------------------------------
create or replace function public.admin_alliberar_perfil(p_profile_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Només l''administradora' using errcode = '42501';
  end if;
  if p_profile_id = public.current_profile_id() then
    raise exception 'No pots alliberar el teu propi perfil' using errcode = 'P0001';
  end if;
  update public.profiles
     set user_id = null, email = null, claimed_at = null, onboarded_at = null
   where id = p_profile_id;
end;
$$;
revoke execute on function public.admin_alliberar_perfil(uuid) from public, anon;
grant execute on function public.admin_alliberar_perfil(uuid) to authenticated;

create or replace function public.admin_codi_invitacio(p_nou text default null)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v text;
begin
  if not public.es_admin() then
    raise exception 'Només l''administradora' using errcode = '42501';
  end if;
  if p_nou is not null then
    if char_length(trim(p_nou)) < 6 then
      raise exception 'El codi ha de tenir com a mínim 6 caràcters' using errcode = '22023';
    end if;
    update public.app_secrets set valor = trim(p_nou) where clau = 'codi_invitacio';
  end if;
  select valor into v from public.app_secrets where clau = 'codi_invitacio';
  return v;
end;
$$;
revoke execute on function public.admin_codi_invitacio(text) from public, anon;
grant execute on function public.admin_codi_invitacio(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: avatars (bucket públic amb noms aleatoris; cadascuna escriu a la
-- seva carpeta = el seu profile_id).
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "avatars: cadascuna puja a la seva carpeta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select public.current_profile_id())::text
  );

create policy "avatars: cadascuna esborra les seves"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select public.current_profile_id())::text
  );
