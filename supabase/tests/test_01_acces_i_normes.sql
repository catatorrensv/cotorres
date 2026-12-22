-- =============================================================================
-- Proves de seguretat (RLS) i de normes del joc. S'executen sobre el seed.
-- Cada bloc fa ROLLBACK, així que no deixen rastre.
-- =============================================================================

-- Ajuda: "inicia sessió" com una usuària (o com cap si p_email és null).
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

-- ---------------------------------------------------------------------------
-- 1. Accés: una usuària d'Auth sense perfil no veu res; una cotorra sí.
-- ---------------------------------------------------------------------------
begin;
  insert into auth.users (id, email) values (gen_random_uuid(), 'intrusa@exemple.com');
  select pg_temp.entrar('intrusa@exemple.com');
  do $$ begin
    assert (select count(*) from public.profiles) = 0, 'una intrusa no hauria de veure perfils';
    assert (select count(*) from public.v_plans) = 0, 'una intrusa no hauria de veure plans';
    assert (select count(*) from public.perfils_lliures()) = 0, 'una intrusa no veu perfils lliures';
  end $$;
  select pg_temp.esperar_error($$select * from public.app_secrets$$, 'permission denied');
  select pg_temp.esperar_error($$select public.agafar_perfil((select id from public.profiles limit 1))$$, 'invitació');
  reset role;

  select pg_temp.entrar('marta@cotorrades.test');
  do $$ begin
    assert (select count(*) from public.profiles) = 8, 'una cotorra veu els 8 perfils';
    assert (select count(*) from public.v_plans) = 12, 'una cotorra veu els 12 mesos';
    assert (select count(*) from public.calendar_tokens) = 1, 'cadascuna només veu el seu token';
  end $$;
  select pg_temp.esperar_error($$update public.profiles set is_admin = true$$, 'permission denied');
  select pg_temp.esperar_error($$select * from public.plans$$, 'permission denied');
  select pg_temp.esperar_error($$select * from public.signup_allowlist$$, 'permission denied');
  -- Pot canviar el seu nom, però no el de les altres (la política ho filtra).
  update public.profiles set nom = 'Martona';
  reset role;
  do $$ begin
    assert (select count(*) from public.profiles where nom = 'Martona') = 1, 'només s''edita el propi perfil';
  end $$;
rollback;

-- ---------------------------------------------------------------------------
-- 2. Hook d'Auth: llista tancada.
-- ---------------------------------------------------------------------------
do $$ begin
  assert public.hook_abans_crear_usuaria('{"user":{"email":"desconeguda@exemple.com"}}') ? 'error',
    'el hook ha de rebutjar correus sense invitació';
  assert public.hook_abans_crear_usuaria('{"user":{"email":"MARTA@cotorrades.test"}}') = '{}'::jsonb,
    'el hook ha d''acceptar correus convidats (sense distingir majúscules)';
  assert not public.acceptar_invitacio('nova@exemple.com', 'codi-dolent'), 'codi dolent → false';
  assert public.acceptar_invitacio('Nova@Exemple.com', 'COTORRES'), 'codi bo → true';
  assert public.correu_convidat('nova@exemple.com'), 'el correu queda a la llista';
end $$;
delete from public.signup_allowlist where email = 'nova@exemple.com';

-- ---------------------------------------------------------------------------
-- 3. Agafar perfil: el d'admin està reservat al correu configurat.
-- ---------------------------------------------------------------------------
begin;
  update public.profiles set user_id = null, email = null where ordre in (3, 8);
  insert into auth.users (id, email) values (gen_random_uuid(), 'nova@exemple.com');
  insert into public.signup_allowlist values ('nova@exemple.com');
  select pg_temp.entrar('nova@exemple.com');
  do $$ begin
    assert (select count(*) from public.perfils_lliures()) = 2, 'veu els 2 perfils lliures';
  end $$;
  select pg_temp.esperar_error(
    $$select public.agafar_perfil((select id from public.perfils_lliures() where ordre = 8))$$, 'reservat');
  select public.agafar_perfil((select id from public.perfils_lliures() where ordre = 3));
  select pg_temp.esperar_error(
    $$select public.agafar_perfil((select id from public.perfils_lliures() where ordre = 8))$$, 'Ja tens');
  do $$ begin
    assert public.es_cotorra(), 'després d''agafar el perfil ja és cotorra';
    assert not public.es_admin(), 'i no és admin';
  end $$;
rollback;

-- ---------------------------------------------------------------------------
-- 4. Sortejos: només l'admin, una sola vegada, amb reset.
-- ---------------------------------------------------------------------------
begin;
  select pg_temp.entrar('marta@cotorrades.test');
  select pg_temp.esperar_error($$select public.admin_sorteig_ordre()$$, 'administradora');
  reset role;

  select pg_temp.entrar('cata@cotorrades.test');
  select pg_temp.esperar_error($$select public.admin_sorteig_ordre()$$, 'ja s''ha fet');
  select public.admin_reset_sorteig('ordre_individual');
  select public.admin_sorteig_ordre();
  do $$ begin
    assert (select count(distinct organizer_id) from public.slots where tipus = 'sola') = 8,
      'cada cotorra té exactament un mes individual';
  end $$;

  select public.admin_sorteig_parelles();
  do $$ begin
    assert (select count(*) from public.pairs) = 4, '4 parelles';
    assert (select count(*) from (
              select member_a from public.pairs union select member_b from public.pairs) x) = 8,
      'cada cotorra és exactament en una parella';
    assert (select count(*) from public.slots where tipus = 'parella' and pair_id is not null) = 4,
      'cada mes de set–des té parella';
  end $$;
  select pg_temp.esperar_error($$select public.admin_sorteig_parelles()$$, 'ja s''ha fet');
rollback;

-- ---------------------------------------------------------------------------
-- 5. Plans: permisos, mes, 7 dies d'antelació, ±7 dies, secrets.
--    (Movem l'any dels slots a l'any vinent perquè la prova no caduqui.)
-- ---------------------------------------------------------------------------
begin;
  delete from public.plans;
  update public.slots set year = extract(year from now())::int + 1;

  -- La Laura (ordre 6) organitza el juny; la Marta no hi pot tocar.
  select pg_temp.entrar('marta@cotorrades.test');
  select pg_temp.esperar_error(
    $$select public.desar_pla(6::smallint, 'x', null, null, null, null, null, null)$$, 'organitzadora');
  reset role;

  select pg_temp.entrar('laura@cotorrades.test');
  -- Data fora del mes → error.
  select pg_temp.esperar_error(format(
    $$select public.desar_pla(6::smallint, 'Ceràmica', null, %L::timestamptz, null, null, null, 30)$$,
    make_timestamptz(extract(year from now())::int + 1, 7, 2, 18, 0, 0, 'Europe/Madrid')), 'dins es teu mes');
  -- Data dins del mes → bé.
  select public.desar_pla(6::smallint, 'Ceràmica', 'Torn i sopar',
    make_timestamptz(extract(year from now())::int + 1, 6, 28, 18, 0, 0, 'Europe/Madrid'),
    null, 'Taller', 'https://maps.google.com/?q=taller', 30);
  select public.publicar_pista(6::smallint, 'Fang! 🏺');
  reset role;

  -- Abans d'anunciar, la Marta només veu la pista.
  select pg_temp.entrar('marta@cotorrades.test');
  do $$ begin
    assert (select titol is null and inici is null and pista = 'Fang! 🏺' and estat = 'pista'
              from public.v_plans where slot_id = 6), 'abans d''anunciar només es veu la pista';
  end $$;
  reset role;

  -- L'admin tampoc veu l'esborrany (també juga: res de spoilers).
  select pg_temp.entrar('cata@cotorrades.test');
  do $$ begin
    assert (select titol is null and inici is null from public.v_plans where slot_id = 6),
      'l''admin no veu esborranys de les altres';
  end $$;
  reset role;

  select pg_temp.entrar('laura@cotorrades.test');
  do $$ begin
    assert (select titol = 'Ceràmica' and es_meva from public.v_plans where slot_id = 6),
      'l''organitzadora veu el seu esborrany';
  end $$;
  select public.anunciar_pla(6::smallint);
  select pg_temp.esperar_error($$select public.anunciar_pla(6::smallint)$$, 'ja està anunciat');
  -- Moure +8 dies → error; +3 dies → bé (i es registra el canvi, creuant de mes).
  select pg_temp.esperar_error(format(
    $$select public.desar_pla(6::smallint, 'Ceràmica', null, %L::timestamptz, null, null, null, 30)$$,
    make_timestamptz(extract(year from now())::int + 1, 7, 6, 18, 0, 0, 'Europe/Madrid')), '7 dies');
  select public.desar_pla(6::smallint, 'Ceràmica', 'Torn i sopar',
    make_timestamptz(extract(year from now())::int + 1, 7, 1, 18, 0, 0, 'Europe/Madrid'),
    null, 'Taller', null, 30);
  -- Respecte de la data ORIGINAL: ara +7 des de l'1/7 seria +10 des del 28/6 → error.
  select pg_temp.esperar_error(format(
    $$select public.desar_pla(6::smallint, 'Ceràmica', null, %L::timestamptz, null, null, null, 30)$$,
    make_timestamptz(extract(year from now())::int + 1, 7, 8, 18, 0, 0, 'Europe/Madrid')), '7 dies');
  reset role;

  select pg_temp.entrar('marta@cotorrades.test');
  do $$ begin
    assert (select titol = 'Ceràmica' and estat = 'anunciat' from public.v_plans where slot_id = 6),
      'un cop anunciat, totes el veuen';
    assert (select count(*) from public.plan_date_changes) = 1, 's''ha registrat el canvi de data';
  end $$;
  reset role;

  -- Anunciar amb menys de 7 dies → error (per a no admins). Simulem un slot
  -- del mes actual amb una data d'aquí a 3 dies.
  update public.slots set year = extract(year from now() + interval '3 days')::int,
                          mes  = extract(month from now() + interval '3 days')::int
   where id = 7;
  select pg_temp.entrar('irene@cotorrades.test');
  select public.desar_pla(7::smallint, 'Pizzes', null, now() + interval '3 days', null, null, null, 10);
  select pg_temp.esperar_error($$select public.anunciar_pla(7::smallint)$$, '7 dies abans');
  reset role;

  -- L'admin sí que pot (correccions).
  select pg_temp.entrar('cata@cotorrades.test');
  select public.anunciar_pla(7::smallint);
  reset role;
rollback;

\echo '  ✔ accés, hook, perfils, sortejos i normes de plans'
