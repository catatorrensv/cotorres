-- =============================================================================
-- Dades de prova per a desenvolupament local (`supabase db reset`).
-- NO s'executa a producció.
--
-- Crea les 8 usuàries amb correus fictics (nom@cotorrades.test), les connecta
-- als perfils, simula el sorteig d'ordre i deixa alguns plans de mostra.
-- Per entrar en local: posa el correu a /entrar i mira el codi a Mailpit
-- (http://127.0.0.1:54324).
-- =============================================================================

-- Codi d'invitació i correu d'admin coneguts per provar.
update public.app_secrets set valor = 'COTORRES' where clau = 'codi_invitacio';
insert into public.app_secrets (clau, valor) values ('correu_admin', 'cata@cotorrades.test')
on conflict (clau) do update set valor = excluded.valor;

with dades(ordre, email) as (
  values (1, 'marta@cotorrades.test'),   (2, 'cataina@cotorrades.test'),
         (3, 'catalina@cotorrades.test'), (4, 'antonia@cotorrades.test'),
         (5, 'espe@cotorrades.test'),     (6, 'laura@cotorrades.test'),
         (7, 'irene@cotorrades.test'),    (8, 'cata@cotorrades.test')
),
usuaries as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated',
         'authenticated', d.email, '', now(),
         '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
    from dades d
  returning id, email
),
identitats as (
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
    from usuaries u
  returning user_id
)
update public.profiles p
   set user_id = u.id, email = u.email, claimed_at = now(), onboarded_at = now()
  from usuaries u join dades d on d.email = u.email
 where p.ordre = d.ordre;

insert into public.signup_allowlist (email)
select email from public.profiles where email is not null
on conflict do nothing;

-- Sorteig d'ordre simulat (ordre fix perquè sigui previsible en local):
-- gener = Marta, febrer = Cataina, ..., agost = Cata.
with r as (
  select jsonb_agg(jsonb_build_object('mes', ordre, 'profile_ids', jsonb_build_array(id)) order by ordre) as res
    from public.profiles
)
insert into public.draws (tipus, resultat, llancat_per, llancat_at)
select 'ordre_individual', r.res, (select id from public.profiles where is_admin), '2026-12-31 20:00+01'
  from r;

update public.slots s set organizer_id = p.id
  from public.profiles p
 where s.tipus = 'sola' and p.ordre = s.mes;

-- Plans de mostra
insert into public.plans (slot_id, titol, descripcio, pista, pista_at, inici, final_aprox,
                          lloc_nom, lloc_url, cost_previst, anunciat_at, inici_anunciat, created_by)
values
  (1, 'Tast de vins a Binissalem',
      'Visita a un celler, tast de 5 vins i després sopar plegades al poble.',
      'Porta set... i ganes de brindar 🍷', '2026-12-31 22:00+01',
      '2027-01-23 18:00+01', '2027-01-23 23:30+01',
      'Celler de Binissalem', 'https://maps.google.com/?q=Binissalem',
      35, '2027-01-02 10:00+01', '2027-01-23 18:00+01',
      (select id from public.profiles where ordre = 1)),
  (2, null, null, 'Ens embrutarem ses mans 🏺', '2027-01-10 12:00+01',
      null, null, null, null, null, null, null,
      (select id from public.profiles where ordre = 2));
