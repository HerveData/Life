-- =====================================================================
-- Lot 3 — Règle de classement des entraînements simplifiée
--   salle (musculation) : le type contient « Musculation »
--   cardio              : le type contient course, vélo, marche, elliptique,
--                         rameur ou natation
-- (insensible à la casse ; « velo » sans accent accepté)
-- =====================================================================

create or replace function public.categorie_entrainement(p_type text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_type ~* 'musculation' then 'musculation'
    when p_type ~* '(course|v[eé]lo|marche|elliptique|rameur|natation)' then 'cardio'
    else 'autre'
  end
$$;

-- La colonne entrainements.categorie est calculée à l'écriture :
-- on la recalcule pour les lignes existantes.
update public.entrainements set type = type;
