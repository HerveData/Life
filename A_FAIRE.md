# À faire de ton côté

Actions que Claude ne peut pas faire seul (accès à ton compte Supabase, à ton iPhone…).
Coche chaque case une fois l'action faite. Pour exécuter un fichier SQL : Supabase →
**SQL Editor** → **New query** → colle **tout** le contenu du fichier → **Run**.

## Lot 3 — Import Santé

- [ ] **Supprimer les données de test du 30/11 et du 01/12** (si ce n'est pas déjà fait).
  Dans le SQL Editor :
  ```sql
  with
    coches as (delete from public.suivi_objectifs where auto = true and date in ('2026-11-30', '2026-12-01') returning 1),
    seances as (delete from public.entrainements where date in ('2026-11-30', '2026-12-01') returning 1),
    jours as (delete from public.sante_jour where date in ('2026-11-30', '2026-12-01') returning 1)
  select (select count(*) from coches) as coches_auto, (select count(*) from seances) as entrainements,
         (select count(*) from jours) as jours_sante;
  ```
  Les saisies manuelles (`auto = false`), la chose notable, l'humeur et l'énergie ne sont pas touchées.

- [ ] **Exécuter la migration** `supabase/migrations/20261201160000_salle_renforcement.sql`.
  Elle contient aussi la règle de `20261201150000_categories_entrainements.sql` : inutile d'exécuter cette
  dernière si ce n'est pas déjà fait. Effet : la salle est cochée pour « Musculation » **ou** « Renforcement
  musculaire » ; le cardio pour course, vélo, marche, elliptique, rameur, natation.

- [ ] **Redéployer la fonction `import-sante`** (nouveau format « un dictionnaire par mesure »), au choix :
  - **A (recommandé)** : dans le terminal VS Code, `npx supabase login` (une seule fois), puis :
    ```powershell
    npx supabase functions deploy import-sante --project-ref kqxjvndgglwonemlksue --no-verify-jwt --use-api
    ```
    Ensuite, Claude pourra redéployer lui-même.
  - **B** : Supabase → **Edge Functions** → `import-sante` → **Code** → remplace tout par
    `supabase/functions/import-sante/index.ts` → **Deploy**. Vérifie que **Verify JWT** reste désactivé.

- [ ] **Tester sans écrire de données** (mode simulation) :
  ```powershell
  $json = Get-Content supabase/functions/import-sante/exemple.json -Raw -Encoding UTF8
  Invoke-RestMethod -Method Post -Uri "https://kqxjvndgglwonemlksue.supabase.co/functions/v1/import-sante?simulation=1" -Headers @{ "x-cle-sante" = "TA_CLE" } -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($json)) | ConvertTo-Json -Depth 5
  ```
  Attendu : le 30/11 → `pas` 6001, `kcal_actives` 305.5, entraînement « Musculation » ; le 01/12 → « Course à pied ».
  ⚠️ Garder `-Encoding UTF8` : sans lui, Windows PowerShell 5.1 lit le fichier en Windows-1252 et envoie
  « Course Ã  pied » (la fonction renvoie alors le texte déjà abîmé).

- [ ] **Construire le raccourci « Life Santé »** (nom exact, utilisé par le bouton Synchroniser) au format
  de `exemple.json`, sur la veille et le jour même, puis l'automatisation « Heure de la journée » à 23 h 30
  sans confirmation. URL **sans** `?simulation=1`, en-tête `x-cle-sante`.

- [ ] **Valider le lot 3 sur l'iPhone** : après un vrai import, vérifier l'onglet Santé, le badge cœur bleu
  sur Pas / Salle / Cardio dans Ma journée, et la carte Santé de l'Accueil.

## Lot 4 — Statistiques

Aucune action SQL. Déjà déployé.

- [ ] **Valider sur l'iPhone** : Accueil → carte **Statistiques**. Vérifier les 4 périodes (7 j, 30 j, 6 mois,
  1 an), toucher une barre ou une courbe pour voir l'infobulle, ouvrir « Voir les valeurs », et contrôler la
  lisibilité en mode sombre. Les cartes marquées « Exemple » affichent des valeurs fictives tant qu'il n'y a pas
  de vraies données sur la période (normal avant les premiers imports Santé).

## Lot 5 — Sport & Nutrition

- [ ] **Exécuter la migration** `supabase/migrations/20261201170000_sport_nutrition.sql` (SQL Editor → Run).
  Elle crée le journal de musculation (`muscu_series`) et les objectifs nutritionnels (`objectifs_nutrition`,
  avec 2 400 kcal / 140 g de protéines / 280 g de glucides / 75 g de lipides au départ).
  Tant qu'elle n'est pas lancée, l'onglet Sport affiche « migration du lot 5 à exécuter » à la place du journal.
- [ ] **Ajuster tes objectifs nutritionnels** : onglet Sport → carte Nutrition → icône réglages en haut à droite.
- [ ] **Valider sur l'iPhone** : saisir quelques séries (bouton « Série identique » pour enchaîner),
  ouvrir la Progression (icône en haut à droite de l'onglet Sport), vérifier les jauges après un import
  VirtualFood.

## Lot 6 — Travail

- [ ] **Exécuter la migration** `supabase/migrations/20261201180000_travail.sql` (SQL Editor → Run).
  Elle crée la table `taches` (tâches, contrôles et rendus). Tant qu'elle n'est pas lancée, l'onglet Travail
  affiche « migration du lot 6 à exécuter » et la carte Travail de l'Accueil reste masquée.
- [ ] **Valider sur l'iPhone** : ajouter un contrôle (bouton + de l'onglet Travail, type « Contrôle »), une tâche
  urgente et une tâche sans date ; vérifier le compte à rebours, la coche, le filtre par catégorie, la
  suppression, et la carte Travail de l'Accueil. Vérifier aussi que le sélecteur de date iOS s'affiche bien.

## Récapitulatif des migrations, dans l'ordre

Si tu n'as encore lancé aucune migration depuis le lot 3, exécute dans cet ordre :

1. `20261201160000_salle_renforcement.sql` (inclut la règle de `…150000`)
2. `20261201170000_sport_nutrition.sql`
3. `20261201180000_travail.sql`

Chaque fichier ne doit être exécuté **qu'une fois** : relancer `…170000` ou `…180000` renvoie une erreur
« already exists », sans conséquence.
