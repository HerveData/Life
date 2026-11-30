-- =====================================================================
-- Lot 3 — Import Santé : sante_jour, entrainements, import, coche auto
-- À exécuter une fois dans Supabase > SQL Editor.
-- =====================================================================

-- Fuseau utilisé pour savoir quel jour un objectif a été créé ou retiré
-- (les dates de l'app sont en heure locale).
-- Si tu changes de fuseau, modifie 'Europe/Paris' dans objectifs_sante_du_jour().

-- ---------------------------------------------------------------------
-- Suivi : une coche peut venir de Santé (auto = true) ou de la saisie
-- ---------------------------------------------------------------------
alter table public.suivi_objectifs
  add column auto boolean not null default false;

-- ---------------------------------------------------------------------
-- Catégorie d'un entraînement à partir de son type (texte de l'app Santé)
-- ---------------------------------------------------------------------
create or replace function public.categorie_entrainement(p_type text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_type ~* '(muscu|force|strength|renforc|halt[eé]ro|fonctionnel|functional|crossfit|weight|core|gainage)'
      then 'musculation'
    when p_type ~* '(course|run|jog|v[eé]lo|cycl|bike|natation|swim|rame|row|elliptique|elliptical|hiit|cardio|randonn|hik|corde|stair|escalier|boxe|boxing|danse|dance|ski)'
      then 'cardio'
    else 'autre'
  end
$$;

-- ---------------------------------------------------------------------
-- sante_jour : une ligne par jour, remplacée à chaque import
-- ---------------------------------------------------------------------
create table public.sante_jour (
  user_id      uuid not null references auth.users (id) on delete cascade,
  date         date not null,
  pas          integer check (pas >= 0),
  kcal_actives numeric check (kcal_actives >= 0),
  sommeil_min  integer check (sommeil_min between 0 and 1440), -- nuit qui se termine ce jour-là
  coucher      time,
  lever        time,
  fc_repos     numeric check (fc_repos > 0),
  vfc          numeric check (vfc >= 0),                       -- ms
  kcal_conso   numeric check (kcal_conso >= 0),
  proteines    numeric check (proteines >= 0),                  -- g
  glucides     numeric check (glucides >= 0),
  lipides      numeric check (lipides >= 0),
  poids        numeric check (poids > 0),                       -- kg
  importe_le   timestamptz not null default now(),
  primary key (user_id, date)
);

-- ---------------------------------------------------------------------
-- entrainements : remplacés en bloc pour une date à chaque import
-- ---------------------------------------------------------------------
create table public.entrainements (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  date       date not null,
  type       text not null,
  categorie  text generated always as (public.categorie_entrainement(type)) stored,
  duree_min  numeric check (duree_min >= 0),
  kcal       numeric check (kcal >= 0),
  fc_moy     numeric check (fc_moy > 0)
);

create index entrainements_user_date_idx on public.entrainements (user_id, date);

-- ---------------------------------------------------------------------
-- Droits : l'app lit seulement ; l'écriture passe par l'Edge Function
-- (clé service_role, côté serveur) via importer_sante().
-- ---------------------------------------------------------------------
revoke all on public.sante_jour, public.entrainements from anon, authenticated;
grant select on public.sante_jour, public.entrainements to authenticated;

alter table public.sante_jour enable row level security;
alter table public.entrainements enable row level security;

create policy "sante_jour : lecture" on public.sante_jour
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "entrainements : lecture" on public.entrainements
  for select to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- Objectifs liés à Santé qui existaient ce jour-là
-- ---------------------------------------------------------------------
create or replace function public.objectifs_sante_du_jour(p_user_id uuid, p_date date)
returns setof public.objectifs
language sql
stable
set search_path = ''
as $$
  select o.*
  from public.objectifs o
  where o.user_id = p_user_id
    and o.source_sante is not null
    and (o.cree_le at time zone 'Europe/Paris')::date <= p_date
    and (o.retire_le is null or (o.retire_le at time zone 'Europe/Paris')::date > p_date)
$$;

-- ---------------------------------------------------------------------
-- Coche automatique pour un jour (après l'import de ce jour)
-- ---------------------------------------------------------------------
create or replace function public.cocher_objectifs_sante(p_user_id uuid, p_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Pas : la valeur importée remplace la saisie ; coché si cible atteinte.
  -- Ligne créée si l'objectif était au programme ce jour-là, ou s'il est atteint (bonus).
  insert into public.suivi_objectifs as so (user_id, objectif_id, date, valeur, cible_du_jour, fait, auto)
  select p_user_id, o.id, p_date, s.pas, o.cible, s.pas >= o.cible, true
  from public.objectifs_sante_du_jour(p_user_id, p_date) o
  join public.sante_jour s on s.user_id = p_user_id and s.date = p_date
  where o.source_sante = 'pas'
    and s.pas is not null
    and (extract(isodow from p_date)::smallint = any (o.jours) or s.pas >= o.cible)
  on conflict (objectif_id, date) do update
    set valeur = excluded.valeur,
        fait   = excluded.valeur >= so.cible_du_jour,
        auto   = true;

  -- Salle / cardio : coché si un entraînement de la bonne catégorie existe.
  -- Ne décoche jamais (une séance cochée à la main reste cochée).
  insert into public.suivi_objectifs as so (user_id, objectif_id, date, valeur, cible_du_jour, fait, auto)
  select p_user_id, o.id, p_date, 1, o.cible, true, true
  from public.objectifs_sante_du_jour(p_user_id, p_date) o
  where o.source_sante in ('musculation', 'cardio')
    and exists (
      select 1 from public.entrainements e
      where e.user_id = p_user_id and e.date = p_date and e.categorie = o.source_sante
    )
  on conflict (objectif_id, date) do update
    set valeur = greatest(so.valeur, 1),
        fait   = true,
        auto   = true;
end;
$$;

-- ---------------------------------------------------------------------
-- Import d'un lot de jours (appelé par l'Edge Function import-sante).
-- p_jours = [{ date, pas, kcal_actives, sommeil_min, coucher, lever, fc_repos,
--              vfc, kcal_conso, proteines, glucides, lipides, poids,
--              entrainements: [{ type, duree_min, kcal, fc_moy }] }]
-- Tout est fait dans une seule transaction.
-- ---------------------------------------------------------------------
create or replace function public.importer_sante(p_user_id uuid, p_jours jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j jsonb;
  d date;
begin
  for j in select value from jsonb_array_elements(p_jours) loop
    d := (j ->> 'date')::date;

    insert into public.sante_jour (
      user_id, date, pas, kcal_actives, sommeil_min, coucher, lever, fc_repos, vfc,
      kcal_conso, proteines, glucides, lipides, poids, importe_le
    ) values (
      p_user_id, d,
      (j ->> 'pas')::integer,
      (j ->> 'kcal_actives')::numeric,
      (j ->> 'sommeil_min')::integer,
      (j ->> 'coucher')::time,
      (j ->> 'lever')::time,
      (j ->> 'fc_repos')::numeric,
      (j ->> 'vfc')::numeric,
      (j ->> 'kcal_conso')::numeric,
      (j ->> 'proteines')::numeric,
      (j ->> 'glucides')::numeric,
      (j ->> 'lipides')::numeric,
      (j ->> 'poids')::numeric,
      now()
    )
    on conflict (user_id, date) do update set
      pas          = excluded.pas,
      kcal_actives = excluded.kcal_actives,
      sommeil_min  = excluded.sommeil_min,
      coucher      = excluded.coucher,
      lever        = excluded.lever,
      fc_repos     = excluded.fc_repos,
      vfc          = excluded.vfc,
      kcal_conso   = excluded.kcal_conso,
      proteines    = excluded.proteines,
      glucides     = excluded.glucides,
      lipides      = excluded.lipides,
      poids        = excluded.poids,
      importe_le   = now();

    delete from public.entrainements where user_id = p_user_id and date = d;
    insert into public.entrainements (user_id, date, type, duree_min, kcal, fc_moy)
    select p_user_id, d, e ->> 'type', (e ->> 'duree_min')::numeric, (e ->> 'kcal')::numeric, (e ->> 'fc_moy')::numeric
    from jsonb_array_elements(coalesce(j -> 'entrainements', '[]'::jsonb)) as e;

    perform public.cocher_objectifs_sante(p_user_id, d);
  end loop;
end;
$$;

-- Ces fonctions écrivent pour n'importe quel utilisateur : réservées au serveur.
revoke execute on function public.importer_sante(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.cocher_objectifs_sante(uuid, date) from public, anon, authenticated;
revoke execute on function public.objectifs_sante_du_jour(uuid, date) from public, anon, authenticated;
grant execute on function public.importer_sante(uuid, jsonb) to service_role;
grant execute on function public.cocher_objectifs_sante(uuid, date) to service_role;
grant execute on function public.objectifs_sante_du_jour(uuid, date) to service_role;
