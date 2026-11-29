-- =============================================================================
-- Cotorrades · 0002 · Estructura de l'any i sortejos
-- =============================================================================
--   * 12 "slots" (un per mes de 2027). Gen–ago: organitza una sola.
--     Set–des: organitza una parella.
--   * Blocs de pressupost: 1 = gen–mar, 2 = abr–jun, 3 = jul–set, 4 = oct–des.
--   * Els sortejos els llança l'admin; el resultat queda desat i no es pot
--     repetir excepte amb un reset explícit d'admin.
-- =============================================================================

create table public.pairs (
  id         uuid primary key default gen_random_uuid(),
  member_a   uuid not null references public.profiles (id),
  member_b   uuid not null references public.profiles (id),
  draw_id    uuid,                                   -- sorteig que l'ha creat
  created_at timestamptz not null default now(),
  check (member_a <> member_b)
);

create table public.slots (
  id           smallint primary key,                  -- = mes (1..12)
  year         smallint not null default 2027,
  mes          smallint not null check (mes between 1 and 12),
  tipus        text not null check (tipus in ('sola', 'parella')),
  bloc         smallint not null check (bloc between 1 and 4),
  organizer_id uuid references public.profiles (id),  -- només si tipus = 'sola'
  pair_id      uuid references public.pairs (id),     -- només si tipus = 'parella'
  unique (year, mes),
  check (tipus = 'sola' or organizer_id is null),
  check (tipus = 'parella' or pair_id is null)
);

insert into public.slots (id, mes, tipus, bloc)
select m, m, case when m <= 8 then 'sola' else 'parella' end, ((m - 1) / 3) + 1
  from generate_series(1, 12) as m;

create table public.draws (
  id          uuid primary key default gen_random_uuid(),
  tipus       text not null check (tipus in ('ordre_individual', 'parelles')),
  resultat    jsonb not null,           -- [{ "mes": 1, "profile_ids": [...] }, ...]
  llancat_per uuid references public.profiles (id),
  llancat_at  timestamptz not null default now(),
  anulat_at   timestamptz               -- reset manual d'admin
);
-- Només un sorteig actiu per tipus.
create unique index draws_un_actiu_per_tipus on public.draws (tipus) where anulat_at is null;

alter table public.pairs add constraint pairs_draw_fk
  foreign key (draw_id) references public.draws (id) on delete set null;

-- Quina usuària ja ha vist l'animació de revelació de cada sorteig.
create table public.draw_views (
  draw_id    uuid not null references public.draws (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  vist_at    timestamptz not null default now(),
  primary key (draw_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- RLS: tot llegible per les cotorres; escriptura només via funcions.
-- ---------------------------------------------------------------------------
alter table public.pairs      enable row level security;
alter table public.slots      enable row level security;
alter table public.draws      enable row level security;
alter table public.draw_views enable row level security;

revoke all on table public.pairs, public.slots, public.draws, public.draw_views from anon, authenticated;
grant select on table public.pairs, public.slots, public.draws, public.draw_views to authenticated;
grant insert on table public.draw_views to authenticated;

create policy "cotorres llegeixen parelles" on public.pairs
  for select to authenticated using ((select public.es_cotorra()));
create policy "cotorres llegeixen slots" on public.slots
  for select to authenticated using ((select public.es_cotorra()));
create policy "cotorres llegeixen sortejos" on public.draws
  for select to authenticated using ((select public.es_cotorra()));
create policy "cotorres llegeixen qui ha vist" on public.draw_views
  for select to authenticated using ((select public.es_cotorra()));
create policy "cadascuna marca que ho ha vist" on public.draw_views
  for insert to authenticated
  with check (profile_id = (select public.current_profile_id()));

-- Organitzadores d'un slot (1 o 2 perfils).
create or replace function public.organitzadores_slot(p_slot smallint)
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select s.organizer_id from public.slots s where s.id = p_slot and s.organizer_id is not null
  union all
  select x from public.slots s
    join public.pairs pr on pr.id = s.pair_id
    cross join lateral (values (pr.member_a), (pr.member_b)) v(x)
   where s.id = p_slot
$$;

create or replace function public.es_organitzadora(p_slot smallint)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.current_profile_id() in (select public.organitzadores_slot(p_slot))
$$;

-- ---------------------------------------------------------------------------
-- Sorteig 1 · ordre dels mesos individuals (gen–ago).
-- gen_random_uuid() fa servir un generador aleatori criptogràfic.
-- ---------------------------------------------------------------------------
create or replace function public.admin_sorteig_ordre()
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_draw  uuid;
  v_res   jsonb;
begin
  if not public.es_admin() then
    raise exception 'Només l''administradora pot llançar el sorteig' using errcode = '42501';
  end if;
  if exists (select 1 from public.draws where tipus = 'ordre_individual' and anulat_at is null) then
    raise exception 'El sorteig ja s''ha fet' using errcode = 'P0001';
  end if;

  with barrejat as (
    select p.id, row_number() over (order by gen_random_uuid()) as mes
      from public.profiles p
  )
  select jsonb_agg(jsonb_build_object('mes', mes, 'profile_ids', jsonb_build_array(id)) order by mes)
    into v_res
    from barrejat;

  insert into public.draws (tipus, resultat, llancat_per)
  values ('ordre_individual', v_res, public.current_profile_id())
  returning id into v_draw;

  update public.slots s
     set organizer_id = (x -> 'profile_ids' ->> 0)::uuid
    from jsonb_array_elements(v_res) x
   where s.id = (x ->> 'mes')::smallint;

  return v_draw;
end;
$$;

-- ---------------------------------------------------------------------------
-- Sorteig 2 · parelles i ordre dels mesos de set–des.
-- ---------------------------------------------------------------------------
create or replace function public.admin_sorteig_parelles()
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_draw uuid;
  v_ids  uuid[];
  v_mes  smallint;
  v_pair uuid;
  v_res  jsonb := '[]'::jsonb;
  i      int;
begin
  if not public.es_admin() then
    raise exception 'Només l''administradora pot llançar el sorteig' using errcode = '42501';
  end if;
  if exists (select 1 from public.draws where tipus = 'parelles' and anulat_at is null) then
    raise exception 'El sorteig de parelles ja s''ha fet' using errcode = 'P0001';
  end if;

  select array_agg(id order by gen_random_uuid()) into v_ids from public.profiles;

  insert into public.draws (tipus, resultat, llancat_per)
  values ('parelles', '[]'::jsonb, public.current_profile_id())
  returning id into v_draw;

  -- Les persones barrejades s'agrupen de 2 en 2 i cada parella va al mes
  -- 9, 10, 11, 12 en aquest ordre (l'ordre ja és aleatori).
  for i in 0..3 loop
    v_mes := 9 + i;
    insert into public.pairs (member_a, member_b, draw_id)
    values (v_ids[2 * i + 1], v_ids[2 * i + 2], v_draw)
    returning id into v_pair;
    update public.slots set pair_id = v_pair where id = v_mes;
    v_res := v_res || jsonb_build_array(jsonb_build_object(
      'mes', v_mes, 'pair_id', v_pair,
      'profile_ids', jsonb_build_array(v_ids[2 * i + 1], v_ids[2 * i + 2])));
  end loop;

  update public.draws set resultat = v_res where id = v_draw;
  return v_draw;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reset manual d'admin (per si s'ha fet una prova o hi ha hagut un error).
-- ---------------------------------------------------------------------------
create or replace function public.admin_reset_sorteig(p_tipus text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Només l''administradora' using errcode = '42501';
  end if;
  update public.draws set anulat_at = now() where tipus = p_tipus and anulat_at is null;
  if p_tipus = 'ordre_individual' then
    update public.slots set organizer_id = null where tipus = 'sola';
  elsif p_tipus = 'parelles' then
    update public.slots set pair_id = null where tipus = 'parella';
    delete from public.pairs p
     where not exists (select 1 from public.slots s where s.pair_id = p.id);
  else
    raise exception 'Tipus de sorteig desconegut' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.admin_sorteig_ordre(), public.admin_sorteig_parelles(),
  public.admin_reset_sorteig(text) from public, anon;
grant execute on function public.admin_sorteig_ordre(), public.admin_sorteig_parelles(),
  public.admin_reset_sorteig(text) to authenticated;
