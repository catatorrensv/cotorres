-- =============================================================================
-- Cotorrades · 0004 · Missatges en català de Mallorca
-- =============================================================================
-- Som de Mallorca i salam: els missatges d'error que veuen les usuàries passen
-- a l'article salat (sa/es/s') i a l'article personal "na". Es redefineixen
-- les funcions afectades amb el mateix cos; els permisos (grants) es mantenen.
-- =============================================================================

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
      'message', 'Aquest correu no té invitació. Demana s''enllaç a na Cata.'));
  end if;
  -- Límit de seguretat: 8 cotorres + marge per a errors (correus mal escrits).
  if (select count(*) from auth.users) >= 12 then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403,
      'message', 'Ja no hi caben més cotorres a sa gàbia.'));
  end if;
  return '{}'::jsonb;
end;
$$;

create or replace function public.admin_alliberar_perfil(p_profile_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Només s''administradora' using errcode = '42501';
  end if;
  if p_profile_id = public.current_profile_id() then
    raise exception 'No pots alliberar es teu propi perfil' using errcode = 'P0001';
  end if;
  update public.profiles
     set user_id = null, email = null, claimed_at = null, onboarded_at = null
   where id = p_profile_id;
end;
$$;

create or replace function public.admin_codi_invitacio(p_nou text default null)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v text;
begin
  if not public.es_admin() then
    raise exception 'Només s''administradora' using errcode = '42501';
  end if;
  if p_nou is not null then
    if char_length(trim(p_nou)) < 6 then
      raise exception 'Es codi ha de tenir com a mínim 6 caràcters' using errcode = '22023';
    end if;
    update public.app_secrets set valor = trim(p_nou) where clau = 'codi_invitacio';
  end if;
  select valor into v from public.app_secrets where clau = 'codi_invitacio';
  return v;
end;
$$;

create or replace function public.admin_sorteig_ordre()
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_draw  uuid;
  v_res   jsonb;
begin
  if not public.es_admin() then
    raise exception 'Només s''administradora pot llançar es sorteig' using errcode = '42501';
  end if;
  if exists (select 1 from public.draws where tipus = 'ordre_individual' and anulat_at is null) then
    raise exception 'Es sorteig ja s''ha fet' using errcode = 'P0001';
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
    raise exception 'Només s''administradora pot llançar es sorteig' using errcode = '42501';
  end if;
  if exists (select 1 from public.draws where tipus = 'parelles' and anulat_at is null) then
    raise exception 'Es sorteig de parelles ja s''ha fet' using errcode = 'P0001';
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

create or replace function public.admin_reset_sorteig(p_tipus text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Només s''administradora' using errcode = '42501';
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

create or replace function public._comprovar_permis(p_slot smallint)
returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.es_admin() or public.es_organitzadora(p_slot)) then
    raise exception 'Només s''organitzadora d''aquest mes pot editar es pla' using errcode = '42501';
  end if;
end;
$$;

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
        raise exception 'No es pot moure un pla an es passat' using errcode = '22023';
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
    raise exception 'Primer desa es pla' using errcode = 'P0002';
  end if;
  if v_plan.anunciat_at is not null then
    raise exception 'Aquest pla ja està anunciat' using errcode = 'P0001';
  end if;
  if v_plan.titol is null or v_plan.inici is null then
    raise exception 'Per anunciar es pla cal com a mínim un títol i una data' using errcode = '22023';
  end if;
  if not public.es_admin() then
    if v_plan.inici < now() + interval '7 days' then
      raise exception 'Cal anunciar es pla com a mínim 7 dies abans' using errcode = '22023';
    end if;
    if (select (y, m) from public._mes_madrid(v_plan.inici)) <> (v_slot.year::int, v_slot.mes::int) then
      raise exception 'Sa data ha de ser dins es teu mes' using errcode = '22023';
    end if;
  end if;

  update public.plans
     set anunciat_at = now(), inici_anunciat = inici, updated_at = now()
   where id = v_plan.id;
end;
$$;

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
    raise exception 'Es resultat s''omple després des pla' using errcode = '22023';
  end if;
  update public.plans
     set cost_real = p_cost_real, hores_juntes = p_hores_juntes, updated_at = now()
   where id = v_plan.id;
end;
$$;

create or replace function public.admin_desanunciar_pla(p_slot smallint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'Només s''administradora' using errcode = '42501';
  end if;
  update public.plans set anunciat_at = null, inici_anunciat = null, updated_at = now()
   where slot_id = p_slot;
end;
$$;
