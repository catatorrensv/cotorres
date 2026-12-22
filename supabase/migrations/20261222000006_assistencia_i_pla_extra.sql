-- =============================================================================
-- Cotorrades · 0006 · Assistència i pla extra
-- =============================================================================
--   * L'organitzadora pot posar una data límit per confirmar l'assistència.
--   * Cada cotorra respon "Hi vaig" / "No hi puc anar" (i, si n'hi ha, si es
--     queda al pla extra). Les organitzadores hi van per defecte.
--   * Pla extra: opcional i FORA del pressupost (p. ex. un sopar després).
--   * Només voten (Fase 2) les que hi han anat.
-- =============================================================================

alter table public.plans
  add column limit_confirmacio timestamptz,
  add column extra_titol       text check (char_length(extra_titol) <= 120),
  add column extra_descripcio  text check (char_length(extra_descripcio) <= 2000),
  add column extra_cost        numeric(7, 2) check (extra_cost >= 0);

create table public.assistencia (
  plan_id    uuid not null references public.plans (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  ve         boolean not null,
  extra      boolean,                      -- null si no hi ha pla extra
  updated_at timestamptz not null default now(),
  primary key (plan_id, profile_id)
);
alter table public.assistencia enable row level security;
revoke all on table public.assistencia from anon, authenticated;
grant select on table public.assistencia to authenticated;
create policy "cotorres veuen qui hi va" on public.assistencia
  for select to authenticated using ((select public.es_cotorra()));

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
  p.updated_at,
  -- 0006: confirmació d'assistència i pla extra (al final: una vista només pot afegir columnes)
  case when v.visible then p.limit_confirmacio end as limit_confirmacio,
  case when v.visible then p.extra_titol       end as extra_titol,
  case when v.visible then p.extra_descripcio  end as extra_descripcio,
  case when v.visible then p.extra_cost        end as extra_cost
from public.slots s
left join public.plans p on p.slot_id = s.id
cross join lateral (
  select (p.anunciat_at is not null or public.es_organitzadora(s.id)) as visible
) v
where public.es_cotorra();

revoke all on public.v_plans from anon, authenticated;
grant select on public.v_plans to authenticated;


-- desar_pla amb els camps nous (es manté la signatura antiga fora d'ús).
drop function if exists public.desar_pla(smallint, text, text, timestamptz, timestamptz, text, text, numeric);
create or replace function public.desar_pla(
  p_slot         smallint,
  p_titol        text,
  p_descripcio   text,
  p_inici        timestamptz,
  p_final_aprox  timestamptz,
  p_lloc_nom     text,
  p_lloc_url     text,
  p_cost_previst numeric,
  p_limit_confirmacio timestamptz default null,
  p_extra_titol       text default null,
  p_extra_descripcio  text default null,
  p_extra_cost        numeric default null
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
        raise exception 'Sa data ha de ser dins es teu mes' using errcode = '22023';
      end if;
    else
      -- Un cop anunciat: màxim ±7 dies respecte de la data anunciada.
      if v_plan.inici <= now() then
        raise exception 'Aquest pla ja s''ha fet: no se''n pot canviar sa data' using errcode = '22023';
      end if;
      if public._dies_entre(p_inici, v_plan.inici_anunciat) > 7 then
        raise exception 'Un cop anunciat, es pla només es pot moure 7 dies endavant o enrere' using errcode = '22023';
      end if;
      if p_inici <= now() then
        raise exception 'No es pot moure un pla al passat' using errcode = '22023';
      end if;
    end if;
  end if;

  -- Data límit per confirmar l'assistència: abans que comenci el pla.
  if not v_admin and p_limit_confirmacio is not null and p_inici is not null
     and p_limit_confirmacio >= p_inici then
    raise exception 'Sa data límit per confirmar ha de ser abans des pla' using errcode = '22023';
  end if;

  if v_plan.anunciat_at is not null and p_inici is null and not v_admin then
    raise exception 'Un pla anunciat ha de tenir data' using errcode = '22023';
  end if;

  insert into public.plans as pl (
    slot_id, titol, descripcio, inici, final_aprox, lloc_nom, lloc_url, cost_previst,
    limit_confirmacio, extra_titol, extra_descripcio, extra_cost, created_by)
  values (
    p_slot, nullif(trim(p_titol), ''), nullif(trim(p_descripcio), ''), p_inici, p_final_aprox,
    nullif(trim(p_lloc_nom), ''), nullif(trim(p_lloc_url), ''), p_cost_previst,
    p_limit_confirmacio, nullif(trim(p_extra_titol), ''), nullif(trim(p_extra_descripcio), ''),
    case when nullif(trim(p_extra_titol), '') is null then null else p_extra_cost end,
    public.current_profile_id())
  on conflict (slot_id) do update set
    titol        = excluded.titol,
    descripcio   = excluded.descripcio,
    inici        = excluded.inici,
    final_aprox  = excluded.final_aprox,
    lloc_nom     = excluded.lloc_nom,
    lloc_url     = excluded.lloc_url,
    cost_previst = excluded.cost_previst,
    limit_confirmacio = excluded.limit_confirmacio,
    extra_titol       = excluded.extra_titol,
    extra_descripcio  = excluded.extra_descripcio,
    extra_cost        = excluded.extra_cost,
    updated_at   = now()
  returning pl.id into v_id;

  if v_plan.anunciat_at is not null and p_inici is distinct from v_plan.inici then
    insert into public.plan_date_changes (plan_id, data_antiga, data_nova, canviat_per)
    values (v_id, v_plan.inici, p_inici, public.current_profile_id());
  end if;

  return v_id;
end;
$$;

revoke execute on function public.desar_pla(smallint, text, text, timestamptz, timestamptz, text, text, numeric,
  timestamptz, text, text, numeric) from public, anon;
grant execute on function public.desar_pla(smallint, text, text, timestamptz, timestamptz, text, text, numeric,
  timestamptz, text, text, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- Respondre l'assistència. L'admin pot respondre per una altra (p_perfil).
-- ---------------------------------------------------------------------------
create or replace function public.respondre_assistencia(
  p_slot smallint, p_ve boolean, p_extra boolean default null, p_perfil uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_plan   public.plans%rowtype;
  v_admin  boolean := public.es_admin();
  v_perfil uuid := coalesce(p_perfil, public.current_profile_id());
begin
  if not public.es_cotorra() then
    raise exception 'No autoritzada' using errcode = '42501';
  end if;
  if v_perfil <> public.current_profile_id() and not v_admin then
    raise exception 'Només pots respondre per tu' using errcode = '42501';
  end if;
  select * into v_plan from public.plans where slot_id = p_slot;
  if not found or v_plan.anunciat_at is null then
    raise exception 'Aquest pla encara no s''ha anunciat' using errcode = 'P0002';
  end if;
  if not v_admin then
    if v_plan.inici <= now() then
      raise exception 'Aquest pla ja ha començat' using errcode = '22023';
    end if;
    if v_plan.limit_confirmacio is not null and v_plan.limit_confirmacio < now() then
      raise exception 'Sa data límit per confirmar ja ha passat. Parla amb s''organitzadora.' using errcode = '22023';
    end if;
  end if;
  insert into public.assistencia (plan_id, profile_id, ve, extra)
  values (v_plan.id, v_perfil, p_ve,
          case when v_plan.extra_titol is null or not p_ve then null else coalesce(p_extra, false) end)
  on conflict (plan_id, profile_id) do update set
    ve = excluded.ve, extra = excluded.extra, updated_at = now();
end;
$$;
revoke execute on function public.respondre_assistencia(smallint, boolean, boolean, uuid) from public, anon;
grant execute on function public.respondre_assistencia(smallint, boolean, boolean, uuid) to authenticated;
