-- =====================================================================
-- Lot 3 — La salle accepte aussi « Renforcement musculaire »
-- (nom donné par l'app Santé en français à certaines séances de musculation)
--   salle (musculation) : le type contient « Musculation » ou « Renforcement musculaire »
--   cardio              : le type contient course, vélo, marche, elliptique,
--                         rameur ou natation
-- (insensible à la casse)
-- =====================================================================

create or replace function public.categorie_entrainement(p_type text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_type ~* '(musculation|renforcement musculaire)' then 'musculation'
    when p_type ~* '(course|v[eé]lo|marche|elliptique|rameur|natation)' then 'cardio'
    else 'autre'
  end
$$;

-- Recalcule la catégorie des entraînements déjà importés
update public.entrainements set type = type;

-- Recoche la salle pour les jours déjà importés qui contiennent une séance
-- « Renforcement musculaire » (l'import ne décoche jamais : sans risque)
do $$
declare
  r record;
begin
  for r in select distinct user_id, date from public.entrainements where categorie = 'musculation' loop
    perform public.cocher_objectifs_sante(r.user_id, r.date);
  end loop;
end;
$$;
