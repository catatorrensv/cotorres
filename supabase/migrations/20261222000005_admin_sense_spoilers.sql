-- =============================================================================
-- Cotorrades · 0005 · L'admin tampoc veu els esborranys de les altres
-- =============================================================================
-- L'administradora també juga: abans que un pla s'anunciï, només el veu
-- l'organitzadora (l'admin, com totes, veu només la pista). Les correccions
-- d'admin es fan sobre plans ja anunciats.
-- =============================================================================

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
  select (p.anunciat_at is not null or public.es_organitzadora(s.id)) as visible
) v
where public.es_cotorra();

revoke all on public.v_plans from anon, authenticated;
grant select on public.v_plans to authenticated;
