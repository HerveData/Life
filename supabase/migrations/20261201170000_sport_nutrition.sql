-- =====================================================================
-- Lot 5 — Sport & Nutrition : journal de musculation, objectifs nutritionnels
-- À exécuter une fois dans Supabase > SQL Editor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- muscu_series : une ligne par série saisie à la main
-- ---------------------------------------------------------------------
create table public.muscu_series (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date      date not null,
  exercice  text not null check (length(trim(exercice)) > 0),
  serie     smallint not null check (serie >= 1),
  reps      smallint not null check (reps between 1 and 500),
  charge_kg numeric not null default 0 check (charge_kg >= 0 and charge_kg < 1000),
  cree_le   timestamptz not null default now()
);

create index muscu_series_user_date_idx on public.muscu_series (user_id, date);
create index muscu_series_user_exercice_idx on public.muscu_series (user_id, exercice, date);

-- ---------------------------------------------------------------------
-- objectifs_nutrition : cibles quotidiennes (une ligne par compte)
-- ---------------------------------------------------------------------
create table public.objectifs_nutrition (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kcal       numeric check (kcal > 0),
  proteines  numeric check (proteines > 0),  -- g
  glucides   numeric check (glucides > 0),
  lipides    numeric check (lipides > 0),
  modifie_le timestamptz not null default now()
);

create trigger objectifs_nutrition_modifie_le
  before update on public.objectifs_nutrition
  for each row execute function public.maj_modifie_le();

-- ---------------------------------------------------------------------
-- Droits et RLS
-- ---------------------------------------------------------------------
revoke all on public.muscu_series, public.objectifs_nutrition from anon, authenticated;
grant select, insert, update, delete on public.muscu_series to authenticated;
grant select, insert, update on public.objectifs_nutrition to authenticated;

alter table public.muscu_series enable row level security;
alter table public.objectifs_nutrition enable row level security;

create policy "muscu_series : propriétaire" on public.muscu_series
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "objectifs_nutrition : propriétaire" on public.objectifs_nutrition
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Cibles de départ (cahier des charges : ex. 140 g de protéines), modifiables dans l'app
insert into public.objectifs_nutrition (user_id, kcal, proteines, glucides, lipides)
select id, 2400, 140, 280, 75 from auth.users
on conflict (user_id) do nothing;
