# 🦜 Cotorrades

App privada (PWA) per a les 8 cotorres: un pla cada mes durant el 2027, amb sortejos,
puntuacions, fotos, rànquing i premis. Tota en català.

- **Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 · Supabase (Postgres, Auth,
  Storage, RLS) · Vercel
- **Instal·lable** a la pantalla d'inici d'iPhone i Android (sense App Store ni APK).

---

## Índex

1. [Com funciona l'accés](#1-com-funciona-laccés)
2. [Desplegament (primer cop)](#2-desplegament-primer-cop)
3. [Desenvolupament en local](#3-desenvolupament-en-local)
4. [Proves](#4-proves)
5. [Estructura del projecte](#5-estructura-del-projecte)
6. [Normes del joc i on es fan complir](#6-normes-del-joc-i-on-es-fan-complir)
7. [Límits dels plans gratuïts](#7-límits-dels-plans-gratuïts)

---

## 1. Com funciona l'accés

- Hi ha **8 perfils fixos** creats per la base de dades (Marta, Cataina, Catalina Arbona, Antònia,
  Espe, Laura, Irene i Cata). El de na Cata és l'**administradora**.
- L'admin comparteix per WhatsApp un **enllaç d'invitació** amb un codi secret:
  `https://cotorrades.vercel.app/entrar?invitacio=CODI`
- Cada amiga escriu el seu correu, rep un **codi de 6 xifres** i el posa a l'app.
  (Fem servir codi en lloc d'enllaç màgic perquè a l'iPhone la PWA instal·lada no comparteix la
  sessió amb Safari.)
- El primer cop tria **"Quina cotorra ets?"**: cada nom només es pot agafar una vegada. El perfil
  d'admin només el pot agafar el correu configurat com a `correu_admin`.
- Seguretat en 3 capes:
  1. Un **hook d'Auth** (`hook_abans_crear_usuaria`) impedeix crear comptes a correus que no hagin
     passat per l'enllaç d'invitació.
  2. Una usuària d'Auth **sense perfil agafat no veu res** (RLS: `es_cotorra()`).
  3. Totes les escriptures sensibles (plans, sortejos) passen per **funcions SQL** que comproven
     permisos i normes.

## 2. Desplegament (primer cop)

### 2.1 Supabase

1. Crea un compte a [supabase.com](https://supabase.com) i un **projecte nou** (pla Free, regió
   europea, p. ex. *Frankfurt*). Desa la contrasenya de la base de dades.
2. Aplica les migracions. Opció A (recomanada), des d'aquest repositori:
   ```bash
   npx supabase login
   npx supabase link --project-ref <REF_DEL_PROJECTE>   # el "ref" és a la URL del projecte
   npx supabase db push
   ```
   Opció B: obre **SQL Editor** i executa, per ordre, tots els fitxers de `supabase/migrations/`
   (ara en són 6).
   (No executis `supabase/seed.sql` a producció: són dades de prova.)
3. **Configura el correu de l'admin** (SQL Editor):
   ```sql
   insert into public.app_secrets (clau, valor) values ('correu_admin', 'EL-TEU-CORREU@gmail.com');
   -- I consulta el codi d'invitació:
   select valor from public.app_secrets where clau = 'codi_invitacio';
   ```
4. **Authentication → Sign In / Providers → Email:** activat. Longitud de l'OTP: **6**.
5. **Authentication → Auth Hooks → Add hook → "Before User Created"** → tipus *Postgres* →
   esquema `public`, funció `hook_abans_crear_usuaria`.
6. **Authentication → Emails → Templates:** a **"Magic Link"** i a **"Confirm signup"** posa com a
   assumpte `Es teu codi per entrar a Cotorrades` i enganxa el contingut de
   [`supabase/templates/codi.html`](supabase/templates/codi.html).
7. **Authentication → URL Configuration:** *Site URL* = `https://cotorrades.vercel.app`.

### 2.2 Enviar els correus des del teu Gmail

El servidor de correu de Supabase per defecte no envia a adreces externes. Fes servir el teu
Gmail (gratis, fins a 500 correus/dia):

1. Activa la **verificació en dos passos** al teu compte de Google.
2. Crea una **contrasenya d'aplicació** a <https://myaccount.google.com/apppasswords>
   (nom: "Cotorrades"). Et donarà 16 lletres.
3. Supabase → **Authentication → Emails → SMTP Settings** → *Enable custom SMTP*:
   | Camp | Valor |
   |---|---|
   | Sender email | el teu Gmail |
   | Sender name | `Cotorrades 🦜` |
   | Host | `smtp.gmail.com` |
   | Port | `465` |
   | Username | el teu Gmail |
   | Password | la contrasenya d'aplicació (16 lletres, sense espais) |
4. A **Authentication → Rate Limits**, deixa uns 30 correus/hora (de sobres per a 8 persones).

### 2.3 Vercel

1. Crea un compte a [vercel.com](https://vercel.com) (pla Hobby) i connecta-hi GitHub.
2. **Add New → Project** → importa aquest repositori. Posa-li de nom `cotorrades` perquè la URL
   sigui `cotorrades.vercel.app`.
3. A **Environment Variables** afegeix (valors a Supabase → *Project Settings → API Keys*):
   | Variable | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | clau *publishable* (o l'antiga *anon*) |
   | `SUPABASE_SECRET_KEY` | clau *secret* (o l'antiga *service_role*). **No la comparteixis mai.** |
   | `NEXT_PUBLIC_SITE_URL` | `https://cotorrades.vercel.app` |
4. **Deploy**.

### 2.4 Primera entrada

1. Entra **tu primer** a `https://cotorrades.vercel.app/entrar?invitacio=<CODI>` i tria
   "Cata Torrens".
2. Comparteix el mateix enllaç al grup de WhatsApp.
3. Tot es gestiona des de **Perfil → 👑 Panell d'admin**:
   - copiar o enviar per WhatsApp l'enllaç d'invitació, i canviar-ne el codi;
   - veure qui ha entrat i **alliberar** un nom triat per error;
   - **llançar el sorteig** de l'ordre (31 de desembre) i el de parelles (finals d'agost), i
     anul·lar-los si cal;
   - tornar un pla a esborrany ("desanunciar"). A la fitxa d'un pla ja anunciat, l'admin té un
     desplegable tancat «Corregir com a administradora» per editar-ho tot sense les normes de
     dates. Els plans de les altres es veuen en mode lectura, i l'admin tampoc veu els
     esborranys abans que s'anunciïn (també juga!).

### 2.5 El 31 de desembre

1. Comprova al panell d'admin que les 8 han entrat (8/8). El sorteig també funciona si en falta
   alguna: el seu mes queda assignat igualment i ho veurà quan entri.
2. Toca **🎲 Llançar el sorteig!** L'app t'obre l'animació de revelació.
3. Cada cotorra veurà la mateixa animació el primer cop que obri l'app després del sorteig.

### 2.6 Notificacions push i cron *(Fase 2)*

Pendent: claus VAPID i el cron diari de Vercel (recordatori a l'organitzadora quan queden
14 dies i no ha anunciat el pla; avisos 1 setmana i 1 dia abans; vots...) (que també evita que Supabase Free pausi el
projecte per inactivitat).

## 3. Desenvolupament en local

Cal [Docker](https://docs.docker.com/get-docker/) per a Supabase local.

```bash
npm install
npx supabase start          # arrenca Postgres, Auth, Storage i Mailpit en local
npx supabase db reset       # aplica migracions + seed (8 usuàries de prova)
cp .env.example .env.local  # posa-hi l'API URL i les claus que mostra `supabase status`
npm run dev                 # http://localhost:3000
```

- Usuàries de prova: `marta@cotorrades.test`, `cataina@…`, `catalina@…`, `antonia@…`,
  `espe@…`, `laura@…`, `irene@…`, `cata@cotorrades.test` (admin).
- Els codis d'accés arriben a **Mailpit**: <http://127.0.0.1:54324>.
- Codi d'invitació del seed: `COTORRES` → <http://localhost:3000/entrar?invitacio=COTORRES>.
- Per provar al mòbil dins la mateixa xarxa: `npm run dev -- -H 0.0.0.0` i obre la IP de
  l'ordinador.
- Icones: si canvies la mascota (`public/icones/mascota.svg` i `src/components/Mascota.tsx`),
  regenera-les amb `npm run icones`.

## 4. Proves

```bash
npm test          # regles del joc en TypeScript (Vitest)
npm run test:db   # migracions + RLS + normes en SQL sobre un Postgres local (sense Docker)
npm run lint && npm run typecheck
```

`test:db` crea una base de dades `cotorrades_test`, hi simula l'entorn de Supabase
(`supabase/tests/stub_supabase.sql`), aplica totes les migracions i el seed, i comprova:
qui pot veure què, el hook de la llista tancada, els sortejos i les normes de dates dels plans.

## 5. Estructura del projecte

```
src/
  app/
    entrar/            login amb codi de 6 xifres (+ invitació)
    qui-ets/           triar el teu nom el primer cop
    (app)/             app privada (layout amb barra inferior)
      page.tsx         inici: compte enrere, el teu pla, guardiola
      benvinguda/      onboarding: instal·lar (iPhone/Android), avisos, calendari
      calendari/       els 12 mesos
      pla/[mes]/       fitxa del pla + editor (pista, anunci, resultat) + .ics
      sorteig/[id]/    animació de revelació del sorteig
      perfil/          foto, nom, subscripció al calendari
      admin/           panell de l'administradora
      normes/
    api/cal/[token]/   calendari de subscripció (webcal://) amb token personal
    manifest.ts        manifest de la PWA
  components/          Mascota (SVG), UI (Boto, Targeta), barra inferior
  lib/
    supabase/          clients (servidor, navegador, admin)
    dades.ts           dades de l'any (plans + perfils) per petició
    ics.ts             generació .ics i enllaços de Google Calendar
    imatges.ts         compressió d'imatges al navegador
    regles/            normes del joc i dates (Europe/Madrid) + tests
    sessio.ts          sessió i perfil de la petició
    text.ts            ajudes de català de Mallorca ("na Marta", "n'Antònia")
  proxy.ts             refresca la sessió i protegeix les rutes
supabase/
  migrations/          esquema, RLS i funcions (sortejos, plans…)
  seed.sql             dades de prova (només local)
  templates/codi.html  correu del codi d'accés
  tests/               proves SQL
scripts/generar-icones.mjs
```

## 6. Normes del joc i on es fan complir

| Norma | On |
|---|---|
| Només 8 persones | hook d'Auth + perfils fixos + RLS |
| Sorteig una sola vegada (excepte reset d'admin) | `admin_sorteig_ordre`, índex únic a `draws` |
| Data inicial dins del mes | `desar_pla`, `anunciar_pla` |
| Anunciar com a mínim 7 dies abans | `anunciar_pla` |
| Moure la data ±7 dies respecte de l'anunciada | `desar_pla` (es registra a `plan_date_changes`) |
| Ningú veu el pla abans que s'anunciï (només la pista) | vista `v_plans` |
| Confirmar assistència abans de la data límit | `respondre_assistencia` |
| Pla extra opcional, fora de pressupost | camps `extra_*` de `plans` (no compta a la guardiola) |
| Sobrant d'un bloc passa al següent (un cop fet el bloc); el dèficit no | `guardiola()` a `src/lib/regles/normes.ts` |
| L'admin pot corregir-ho tot | totes les funcions comproven `es_admin()` |

Les mateixes regles són a `src/lib/regles/normes.ts` per avisar a la UI abans d'enviar.

## 7. Llengua: català de Mallorca

Som de Mallorca i salam, així que tots els textos de l'app segueixen aquestes pautes:

| | Estàndard | A Cotorrades |
|---|---|---|
| Article personal | la Marta, l'Antònia | **na** Marta, **n'**Antònia, **n'**Espe, na Irene |
| Article salat | el pla, la data, l'app, els plans, les normes | **es** pla, **sa** data, **s'**app, **es** plans, **ses** normes |
| Contraccions | del pla, al calendari | **des** pla, **al** calendari (no «an es») |
| 1a persona plural | comencem, organitzem | **començam**, **organitzam** |

- L'article personal es genera amb `ambArticle()` de `src/lib/text.ts` (si cal una forma
  concreta per a algun nom, s'afegeix a `EXCEPCIONS`).
- Excepció: les opcions de menú de Safari i Chrome («Afegeix a la pantalla d'inici»,
  «Instal·la l'aplicació») es copien tal com les mostra el mòbil.
- Els missatges d'error de la base de dades també són en mallorquí
  (migració `…_missatges_mallorquins.sql`).

## 8. Límits dels plans gratuïts

- **Supabase Free:** 500 MB de base de dades, 1 GB de fitxers, ~5 GB/mes de trànsit. Les fotos
  es comprimiran al mòbil (~1600 px) i es guardaran amb miniatura. **El projecte es pausa després
  de 7 dies sense activitat**: el cron diari de la Fase 2 ho evita.
- **Vercel Hobby:** crons com a màxim un cop al dia (suficient).
- **Gmail SMTP:** 500 correus/dia.
