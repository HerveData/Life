-- =====================================================================
-- Lot 2 — Ma journée : objectifs, suivi quotidien, journal
-- À exécuter une fois dans Supabase > SQL Editor.
-- =====================================================================

-- Met à jour la colonne modifie_le à chaque UPDATE
create or replace function public.maj_modifie_le()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_le = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- objectifs : la définition des objectifs (des données, pas du code)
-- ---------------------------------------------------------------------
create table public.objectifs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom          text not null check (length(trim(nom)) > 0),
  icone        text not null default 'circle-check',            -- nom d'icône Lucide (kebab-case)
  type         text not null check (type in ('case', 'valeur', 'texte')),
  cible        numeric not null default 1 check (cible > 0),
  unite        text,
  jours        smallint[] not null default '{1,2,3,4,5,6,7}'    -- 1 = lundi … 7 = dimanche
               check (cardinality(jours) > 0 and jours <@ '{1,2,3,4,5,6,7}'::smallint[]),
  source_sante text check (source_sante in ('pas', 'musculation', 'cardio')), -- coche auto (lot 3)
  ordre        integer not null default 0,
  actif        boolean not null default true,                    -- jamais supprimé : actif = false
  cree_le      timestamptz not null default now(),
  retire_le    timestamptz                                       -- date du retrait (null si actif)
);

create index objectifs_user_ordre_idx on public.objectifs (user_id, ordre);

-- ---------------------------------------------------------------------
-- suivi_objectifs : une ligne par objectif et par jour
-- La cible est recopiée dans cible_du_jour : changer une cible
-- ne fausse pas les jours passés.
-- ---------------------------------------------------------------------
create table public.suivi_objectifs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  objectif_id   uuid not null references public.objectifs (id) on delete restrict,
  date          date not null,
  valeur        numeric not null default 0 check (valeur >= 0),
  cible_du_jour numeric not null check (cible_du_jour > 0),
  fait          boolean not null default false,
  modifie_le    timestamptz not null default now(),
  unique (objectif_id, date)
);

create index suivi_objectifs_user_date_idx on public.suivi_objectifs (user_id, date);

create trigger suivi_objectifs_modifie_le
  before update on public.suivi_objectifs
  for each row execute function public.maj_modifie_le();

-- ---------------------------------------------------------------------
-- journal : chose notable, humeur et énergie (une ligne par jour)
-- ---------------------------------------------------------------------
create table public.journal (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date          date not null,
  chose_notable text,
  humeur        smallint check (humeur between 1 and 5),
  energie       smallint check (energie between 1 and 5),
  modifie_le    timestamptz not null default now(),
  primary key (user_id, date)
);

create trigger journal_modifie_le
  before update on public.journal
  for each row execute function public.maj_modifie_le();

-- ---------------------------------------------------------------------
-- Droits et sécurité (RLS) : chaque ligne n'est visible que par son propriétaire
-- ---------------------------------------------------------------------
-- On retire tous les droits par défaut, puis on redonne uniquement le nécessaire.
revoke all on public.objectifs, public.suivi_objectifs, public.journal from anon, authenticated;
grant select, insert, update on public.objectifs to authenticated;  -- pas de DELETE : jamais supprimé
grant select, insert, update, delete on public.suivi_objectifs, public.journal to authenticated;

alter table public.objectifs enable row level security;
alter table public.suivi_objectifs enable row level security;
alter table public.journal enable row level security;

create policy "objectifs : lecture" on public.objectifs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "objectifs : ajout" on public.objectifs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "objectifs : modification" on public.objectifs
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Pas de policy DELETE sur objectifs (volontaire).

create policy "suivi_objectifs : propriétaire" on public.suivi_objectifs
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "journal : propriétaire" on public.journal
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- Objectifs de départ (cahier des charges §9), pour chaque compte existant
-- qui n'a encore aucun objectif.
-- ---------------------------------------------------------------------
insert into public.objectifs (user_id, nom, icone, type, cible, unite, source_sante, ordre)
select u.id, o.nom, o.icone, o.type, o.cible, o.unite, o.source_sante, o.ordre
from auth.users u
cross join (values
  ('Pompes',            'biceps-flexed', 'valeur', 50,    'pompes', null,          1),
  ('Pas',               'footprints',    'valeur', 10000, 'pas',    'pas',         2),
  ('Lecture',           'book-open',     'valeur', 50,    'pages',  null,          3),
  ('Eau',               'glass-water',   'valeur', 2,     'L',      null,          4),
  ('Séance à la salle', 'dumbbell',      'case',   1,     null,     'musculation', 5),
  ('Séance cardio',     'bike',          'case',   1,     null,     'cardio',      6),
  ('Chose notable',     'sparkles',      'texte',  1,     null,     null,          7)
) as o (nom, icone, type, cible, unite, source_sante, ordre)
where not exists (select 1 from public.objectifs x where x.user_id = u.id);
