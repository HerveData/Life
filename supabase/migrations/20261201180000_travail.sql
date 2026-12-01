-- =====================================================================
-- Lot 6 — Travail : tâches, contrôles et rendus
-- À exécuter une fois dans Supabase > SQL Editor.
-- =====================================================================

create table public.taches (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titre      text not null check (length(trim(titre)) > 0),
  -- tache : to-do classique ; controle / rendu : date à venir avec compte à rebours
  nature     text not null default 'tache' check (nature in ('tache', 'controle', 'rendu')),
  categorie  text not null default 'cours' check (categorie in ('cours', 'alternance', 'projet')),
  priorite   smallint not null default 2 check (priorite between 1 and 3), -- 1 haute, 2 normale, 3 basse
  echeance   date,
  faite      boolean not null default false,
  faite_le   timestamptz,
  notes      text,
  cree_le    timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  -- un contrôle ou un rendu a forcément une date
  check (nature = 'tache' or echeance is not null)
);

create index taches_user_faite_echeance_idx on public.taches (user_id, faite, echeance);

create trigger taches_modifie_le
  before update on public.taches
  for each row execute function public.maj_modifie_le();

revoke all on public.taches from anon, authenticated;
grant select, insert, update, delete on public.taches to authenticated;

alter table public.taches enable row level security;

create policy "taches : propriétaire" on public.taches
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
