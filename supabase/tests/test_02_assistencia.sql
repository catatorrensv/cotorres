-- =============================================================================
-- Proves d'assistència, data límit i pla extra.
-- =============================================================================
create or replace function pg_temp.entrar(p_email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub',
    coalesce((select id::text from auth.users where email = p_email), ''), true);
  execute 'set local role authenticated';
end $$;

create or replace function pg_temp.esperar_error(p_sql text, p_fragment text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_fragment in sqlerrm) = 0 then
      raise exception 'Error inesperat per «%»: % (esperava «%»)', p_sql, sqlerrm, p_fragment;
    end if;
    return;
  end;
  raise exception 'Esperava un error per «%» però ha funcionat', p_sql;
end $$;

begin;
  delete from public.plans;
  update public.slots set year = extract(year from now())::int + 1;

  -- Na Laura (juny) desa el pla amb data límit i pla extra, i l'anuncia.
  select pg_temp.entrar('laura@cotorrades.test');
  -- Data límit després des pla → error.
  select pg_temp.esperar_error(format(
    $$select public.desar_pla(6::smallint, 'Ceràmica', null, %L::timestamptz, null, null, null, 30, %L::timestamptz)$$,
    make_timestamptz(extract(year from now())::int + 1, 6, 20, 18, 0, 0, 'Europe/Madrid'),
    make_timestamptz(extract(year from now())::int + 1, 6, 21, 18, 0, 0, 'Europe/Madrid')), 'data límit');
  select public.desar_pla(6::smallint, 'Ceràmica', null,
    make_timestamptz(extract(year from now())::int + 1, 6, 20, 18, 0, 0, 'Europe/Madrid'), null, null, null, 30,
    make_timestamptz(extract(year from now())::int + 1, 6, 15, 23, 59, 0, 'Europe/Madrid'),
    'Sopar a sa pizzeria', 'Qui vulgui, ens quedam a sopar', 20);
  select public.anunciar_pla(6::smallint);
  reset role;

  -- Na Marta hi va i es queda al sopar; veu es pla extra.
  select pg_temp.entrar('marta@cotorrades.test');
  do $$ begin
    assert (select extra_titol = 'Sopar a sa pizzeria' and extra_cost = 20 and limit_confirmacio is not null
              from public.v_plans where slot_id = 6), 'es pla extra es veu un cop anunciat';
  end $$;
  select public.respondre_assistencia(6::smallint, true, true);
  -- No pot respondre per una altra.
  select pg_temp.esperar_error(
    $$select public.respondre_assistencia(6::smallint, false, null, (select id from public.profiles where nom = 'Irene'))$$,
    'Només pots respondre per tu');
  reset role;

  -- N'Espe no hi pot anar: s'extra queda null encara que digui que sí.
  select pg_temp.entrar('espe@cotorrades.test');
  select public.respondre_assistencia(6::smallint, false, true);
  do $$ begin
    assert (select count(*) from public.assistencia) = 2, 'totes veuen ses respostes';
    assert (select extra is null from public.assistencia a join public.profiles p on p.id = a.profile_id
             where p.nom = 'Espe'), 'si no hi va, tampoc al pla extra';
  end $$;
  -- Canvia d'opinió (abans de sa data límit).
  select public.respondre_assistencia(6::smallint, true, false);
  reset role;

  -- Passada sa data límit, ja no es pot respondre (l'admin sí).
  update public.plans set limit_confirmacio = now() - interval '1 hour' where slot_id = 6;
  select pg_temp.entrar('irene@cotorrades.test');
  select pg_temp.esperar_error($$select public.respondre_assistencia(6::smallint, true)$$, 'data límit');
  reset role;
  select pg_temp.entrar('cata@cotorrades.test');
  select public.respondre_assistencia(6::smallint, true, false, (select id from public.profiles where nom = 'Irene'));
  reset role;
  do $$ begin
    assert (select count(*) from public.assistencia where ve) = 3, 'Marta, Espe i Irene hi van';
  end $$;

  -- Abans d'anunciar, no es pot respondre.
  select pg_temp.entrar('marta@cotorrades.test');
  select pg_temp.esperar_error($$select public.respondre_assistencia(7::smallint, true)$$, 'no s''ha anunciat');
  reset role;
rollback;

\echo '  ✔ assistència, data límit i pla extra'
