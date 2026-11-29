-- =============================================================================
-- Cotorrades · 0003 · Plans
-- =============================================================================
-- Normes que es fan complir aquí (l'admin se les pot saltar):
--   * La data inicial ha de caure dins del mes del slot.
--   * Cal anunciar el pla com a mínim 7 dies abans.
--   * Un cop anunciat, la data només es pot moure ±7 dies respecte de la data
--     anunciada originalment (pot creuar de mes).
--   * Fins que s'anuncia, les altres no veuen títol, descripció, lloc, data
--     ni cost: només la pista misteriosa (si n'hi ha).
--
-- La taula `plans` no té permisos directes per a les usuàries:
--   lectura   → vista `v_plans` (amb camps emmascarats)
--   escriptura → funcions desar_pla / publicar_pista / anunciar_pla / ...
-- =============================================================================

create table public.plans (
  id              uuid primary key default gen_random_uuid(),
  slot_id         smallint not null unique references public.slots (id),
  titol           text check (char_length(titol) <= 120),
  descripcio      text check (char_length(descripcio) <= 4000),
  pista           text check (char_length(pista) <= 500),
  pista_at        timestamptz,
  inici           timestamptz,
  final_aprox     timestamptz,
  lloc_nom        text check (char_length(lloc_nom) <= 200),
  lloc_url        text check (lloc_url ~* '^https?://'),
  cost_previst    numeric(7, 2) check (cost_previst >= 0),
  cost_real       numeric(7, 2) check (cost_real >= 0),
  hores_juntes    numeric(4, 1) check (hores_juntes >= 0 and hores_juntes <= 48),
  anunciat_at     timestamptz,
  inici_anunciat  timestamptz,       -- àncora per a la norma dels ±7 dies
  created_by      uuid references public.profiles (id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (final_aprox is null or inici is null or final_aprox > inici)
);

create table public.plan_date_changes (
  id          uuid primary key default gen_random_uuid(),
  plan_id     uuid not null references public.plans (id) on delete cascade,
  data_antiga timestamptz,
  data_nova   timestamptz,
  canviat_per uuid references public.profiles (id),
  created_at  timestamptz not null default now()
);

alter table public.plans enable row level security;
alter table public.plan_date_changes enable row level security;
revoke all on table public.plans, public.plan_date_changes from anon, authenticated;
grant select on table public.plan_date_changes to authenticated;
create policy "cotorres llegeixen canvis de data" on public.plan_date_changes
  for select to authenticated using ((select public.es_cotorra()));

-- ---------------------------------------------------------------------------
-- Vista principal: els 12 mesos, amb el pla (si n'hi ha) i l'estat derivat.
-- És SECURITY DEFINER (propietari postgres) a propòsit: llegeix la taula
-- privada i emmascara el que encara és secret.
-- ---------------------------------------------------------------------------
create or replace view public.v_plans
with (security_invoker = false)
as
select
  s.id                                   as slot_id,
  s.year,
  s.mes,
  s.bloc,
  s.tipus,
  array(select public.organitzadores_slot(s.id)) as organitzadores,
  public.es_organitzadora(s.id)          as es_meva,
  p.id                                   as plan_id,
  p.pista,
  p.pista_at,
  p.anunciat_at,
  v.visible,
  case when v.visible then p.titol       end as titol,
  case when v.visible then p.descripcio  end as descripcio,
  case when v.visible then p.inici       end as inici,
  case when v.visible then p.final_aprox end as final_aprox,
  case when v.visible then p.lloc_nom    end as lloc_nom,
  case when v.visible then p.lloc_url    end as lloc_url,
  case when v.visible then p.cost_previst end as cost_previst,
  p.cost_real,
  p.hores_juntes,
  p.inici_anunciat,
  case
    when p.anunciat_at is not null and p.inici <= now() then 'fet'
    when p.anunciat_at is not null                       then 'anunciat'
    when p.pista is not null                             then 'pista'
    else 'pendent'
  end                                    as estat,
  p.updated_at
from public.slots s
left join public.plans p on p.slot_id = s.id
cross join lateral (
  select (p.anunciat_at is not null or public.es_organitzadora(s.id) or public.es_admin()) as visible
) v
where public.es_cotorra();

revoke all on public.v_plans from anon, authenticated;
grant select on public.v_plans to authenticated;

-- ---------------------------------------------------------------------------
-- Validacions compartides
-- ---------------------------------------------------------------------------
create or replace function public._mes_madrid(t timestamptz)
returns table (y int, m int)
language sql immutable set search_path = ''
as $$
  select extract(year from t at time zone 'Europe/Madrid')::int,
         extract(month from t at time zone 'Europe/Madrid')::int
$$;

create or replace function public._dies_entre(a timestamptz, b timestamptz)
returns int
language sql immutable set search_path = ''
as $$
  select abs((a at time zone 'Europe/Madrid')::date - (b at time zone 'Europe/Madrid')::date)
$$;

create or replace function public._comprovar_permis(p_slot smallint)
returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.es_admin() or public.es_organitzadora(p_slot)) then
    raise exception 'Només l''organitzadora d''aquest mes pot editar el pla' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Crear o editar un pla
-- ---------------------------------------------------------------------------
create or replace function public.desar_pla(
  p_slot         smallint,
  p_titol        text,
  p_descripcio   text,
  p_inici        timestamptz,
  p_final_aprox  timestamptz,
  p_lloc_nom     text,
  p_lloc_url     text,
  p_cost_previst numeric
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_slot  public.slots%rowtype;
  v_plan  public.plans%rowtype;
  v_admin boolean := public.es_admin();
  v_id    uuid;
begin
  perform public._comprovar_permis(p_slot);
  select * into v_slot from public.slots where id = p_slot;
  select * into v_plan from public.plans where slot_id = p_slot for update;

  if not v_admin and p_inici is not null
     and p_inici is distinct from v_plan.inici then
    if v_plan.anunciat_at is null then
      -- Abans d'anunciar: qualsevol dia del mes que toca.
      if (select (y, m) from public._mes_madrid(p_inici)) <> (v_slot.year::int, v_slot.mes::int) then
        raise exception 'La data ha de ser dins del teu mes' using errcode = '22023';
      end if;
    else
      -- Un cop anunciat: màxim ±7 dies respecte de la data anunciada.
      if v_plan.inici <= now() then
        raise exception 'Aquest pla ja s''ha fet: no se''n pot canviar la data' using errcode = '22023';
      end if;
      if public._dies_entre(p_inici, v_plan.inici_anunciat) > 7 then
        raise exception 'Un cop anunciat, el pla només es pot moure 7 dies endavant o enrere' using errcode = '22023';
      end if;
      if p_inici <= now() then
        raise exception 'No es pot moure un pla al passat' using errcode = '22023';
      end if;
    end if;
  end if;

  if v_plan.anunciat_at is not null and p_inici is null and not v_admin then
    raise exception 'Un pla anunciat ha de tenir data' using errcode = '22023';
  end if;

  insert into public.plans as pl (
    slot_id, titol, descripcio, inici, final_aprox, lloc_nom, lloc_url, cost_previst, created_by)
  values (
    p_slot, nullif(trim(p_titol), ''), nullif(trim(p_descripcio), ''), p_inici, p_final_aprox,
    nullif(trim(p_lloc_nom), ''), nullif(trim(p_lloc_url), ''), p_cost_previst,
    public.current_profile_id())
  on conflict (slot_id) do update set
    titol        = excluded.titol,
    descripcio   = excluded.descripcio,
    inici        = excluded.inici,
    final_aprox  = excluded.final_aprox,
    lloc_nom     = excluded.lloc_nom,
    lloc_url     = excluded.lloc_url,
    cost_previst = excluded.cost_previst,
    updated_at   = now()
  returning pl.id into v_id;

  if v_plan.anunciat_at is not null and p_inici is distinct from v_plan.inici then
    insert into public.plan_date_changes (plan_id, data_antiga, data_nova, canviat_per)
    values (v_id, v_plan.inici, p_inici, public.current_profile_id());
  end if;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pista misteriosa (es pot publicar abans d'anunciar). Buida = esborrar.
-- ---------------------------------------------------------------------------
create or replace function public.publicar_pista(p_slot smallint, p_pista text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_pista text := nullif(trim(p_pista), '');
begin
  perform public._comprovar_permis(p_slot);
  insert into public.plans as pl (slot_id, pista, pista_at, created_by)
  values (p_slot, v_pista, case when v_pista is not null then now() end, public.current_profile_id())
  on conflict (slot_id) do update set
    pista      = excluded.pista,
    pista_at   = case when excluded.pista is null then null
                      else coalesce(pl.pista_at, now()) end,
    updated_at = now();
end;
$$;

-- ---------------------------------------------------------------------------
-- Anunciar el pla (mínim 7 dies abans). A partir d'aquí és visible per a
-- totes i la data queda "fixada" (±7 dies).
-- ---------------------------------------------------------------------------
create or replace function public.anunciar_pla(p_slot smallint)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_slot public.slots%rowtype;
  v_plan public.plans%rowtype;
begin
  perform public._comprovar_permis(p_slot);
  select * into v_slot from public.slots where id = p_slot;
  select * into v_plan from public.plans where slot_id = p_slot for update;

  if not found then
    raise exception 'Primer desa el pla' using errcode = 'P0002';
  end if;
  if v_plan.anunciat_at is not null then
    raise exception 'Aquest pla ja està anunciat' using errcode = 'P0001';
  end if;
  if v_plan.titol is null or v_plan.inici is null then
    raise exception 'Per anunciar el pla cal com a mínim un títol i una data' using errcode = '22023';
  end if;
  if not public.es_admin() then
    if v_plan.inici < now() + interval '7 days' then
      raise exception 'Cal anunciar el pla com a mínim 7 dies abans' using errcode = '22023';
    end if;
    if (select (y, m) from public._mes_madrid(v_plan.inici)) <> (v_slot.year::int, v_slot.mes::int) then
      raise exception 'La data ha de ser dins del teu mes' using errcode = '22023';
    end if;
  end if;

  update public.plans
     set anunciat_at = now(), inici_anunciat = inici, updated_at = now()
   where id = v_plan.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Després del pla: cost real per persona i hores totals juntes.
-- ---------------------------------------------------------------------------
create or replace function public.desar_resultat_pla(
  p_slot smallint, p_cost_real numeric, p_hores_juntes numeric)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_plan public.plans%rowtype;
begin
  perform public._comprovar_permis(p_slot);
  select * into v_plan from public.plans where slot_id = p_slot for update;
  if not found or v_plan.anunciat_at is null then
    raise exception 'Aquest pla encara no s''ha anunciat' using errcode = 'P0002';
  end if;
  if v_plan.inici > now() and not public.es_admin() then
    raise exception 'El resultat s''omple després del pla' using errcode = '22023';
  end if;
  update public.plans
     set cost_real = p_cost_real, hores_juntes = p_hores_juntes, updated_at = now()
   where id = v_plan.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: tornar un pla a "no anunciat" (per corregir errors).
-- ---------------------------------------------------------------------------
create or replace function public.admin_desanunciar_pla(p_slot smallint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Només l''administradora' using errcode = '42501';
  end if;
  update public.plans set anunciat_at = null, inici_anunciat = null, updated_at = now()
   where slot_id = p_slot;
end;
$$;

revoke execute on function
  public.desar_pla(smallint, text, text, timestamptz, timestamptz, text, text, numeric),
  public.publicar_pista(smallint, text),
  public.anunciar_pla(smallint),
  public.desar_resultat_pla(smallint, numeric, numeric),
  public.admin_desanunciar_pla(smallint)
  from public, anon;
grant execute on function
  public.desar_pla(smallint, text, text, timestamptz, timestamptz, text, text, numeric),
  public.publicar_pista(smallint, text),
  public.anunciar_pla(smallint),
  public.desar_resultat_pla(smallint, numeric, numeric),
  public.admin_desanunciar_pla(smallint)
  to authenticated;

-- Les funcions internes no s'exposen a l'API.
revoke execute on function public._comprovar_permis(smallint) from public, anon, authenticated;
