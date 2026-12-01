# Life — instructions pour Claude Code

## Le projet

Life est une web app perso (PWA) installée sur l'écran d'accueil d'un iPhone et d'un iPad. Elle sert à suivre le quotidien : objectifs du jour, chose notable, sport, nutrition, santé, travail, avec des graphiques sur 7 jours, 30 jours et 6 mois.

**Le cahier des charges complet est dans `CAHIER_DES_CHARGES.md` : lis-le avant toute tâche importante.** Il fait foi en cas de doute.

L'utilisateur est étudiant en M1 MIAGE. Il connaît les bases du développement (Java, SQL/PostgreSQL), mais débute en React et en PWA. Explique brièvement ce que tu fais et pourquoi, en français.

## Stack technique

- React + Vite + TypeScript
- PWA : `vite-plugin-pwa` (manifest + service worker)
- Supabase : PostgreSQL, Auth, Edge Functions (`@supabase/supabase-js`)
- Graphiques : Recharts
- Animations : Framer Motion
- Icônes : Lucide (`lucide-react`)
- Hébergement : Vercel, déployé automatiquement à chaque push sur GitHub (branche `main`)
- Développement sous Windows : pas de Mac, donc rien qui exige Xcode ou une app iOS native

## Contraintes importantes

- **Pas d'accès direct à HealthKit.** Les données Santé (pas, sommeil, fréquence cardiaque, entraînements, nutrition VirtualFood) arrivent chaque soir via un raccourci iOS qui fait un POST JSON vers une Edge Function Supabase. L'app lit seulement la base.
- **Les objectifs quotidiens sont des données, pas du code.** On les ajoute, modifie et retire depuis l'app. Ne jamais supprimer un objectif : passer `actif = false`. La cible est recopiée chaque jour dans `suivi_objectifs.cible_du_jour` pour garder un historique juste.
- **Un import Santé en double pour la même date remplace l'ancien** (upsert sur la date). Le raccourci envoie la veille et le jour même à chaque exécution.
- **Pas et calories actives : dédoublonnage iPhone / Apple Watch** (cahier des charges §5). Valeurs horaires par source, maximum par heure, puis somme. Logique dans `supabase/functions/import-sante/index.ts` (`totalParJour`).
- **Import Santé** : Edge Function `import-sante`, JWT désactivé, authentifiée par l'en-tête `x-cle-sante`. Secrets Supabase : `IMPORT_SANTE_CLE`, `IMPORT_SANTE_USER_ID`. Elle appelle la fonction SQL `importer_sante()` (réservée à `service_role`), qui remplit `sante_jour` et `entrainements` puis coche les objectifs (`cocher_objectifs_sante()`). L'app ne fait que lire ces deux tables. Format JSON « un dictionnaire par mesure » (cahier des charges §5, `exemple.json`). Pour tester sans écrire de données, utiliser `?simulation=1` ; ne jamais lancer de test réel sur des dates qui contiennent de vraies données.
- **Sécurité** : RLS activé sur toutes les tables (chaque ligne liée à `user_id = auth.uid()`). Ne jamais mettre la clé `service_role` dans le front ni dans Git. Les secrets vont dans `.env.local` (ignoré par Git) et dans les variables d'environnement de Vercel.
- **Mobile d'abord** : interface pensée pour iPhone en portrait, boutons d'au moins 44 px, respect des safe areas (`env(safe-area-inset-*)`), `apple-mobile-web-app-capable`, `display: standalone`.
- **Connexion par e-mail + mot de passe, pas de lien magique** : sur iOS, le lien du mail s'ouvre dans Safari, pas dans la PWA installée (stockage séparé). Compte unique créé dans le tableau de bord Supabase, inscriptions désactivées.
- **Variables d'environnement du front** : `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` (voir `.env.example`). Elles sont publiques par nature ; la sécurité repose sur le RLS.

## Style

- Moderne, épuré, une info par carte, chiffres clés en grand.
- Police système (`-apple-system`, SF Pro).
- Mode clair et sombre automatiques (`prefers-color-scheme`).
- Couleur de marque : or `#D4A73C`. Accents par module : vert Ma journée, orange Sport, bleu Santé, violet Travail.
- Animations courtes (200 à 400 ms) avec Framer Motion, désactivées si `prefers-reduced-motion`.
- Icône de l'app : `public/icon.svg` et les PNG associés `icon-180.png`, `icon-192.png`, `icon-512.png` (cœur doré sur fond clair crème, avec des éclats).

## Organisation du code

```
src/
  components/   composants réutilisables (Card, ProgressRing, Checkbox…)
  pages/        un dossier par onglet (Accueil, MaJournee, SportNutrition, Sante, Travail)
  lib/          client Supabase, fonctions de dates, calculs (séries, taux de réussite)
  hooks/        hooks React (useObjectifs, useSanteJour…)
  types/        types TypeScript des tables
supabase/
  migrations/   fichiers SQL du schéma (tables, RLS, données de départ)
  functions/    Edge Functions (import-sante)
```

## Conventions

- Noms de tables et de colonnes en français et en snake_case, comme dans le cahier des charges.
- Composants en PascalCase, fonctions en camelCase.
- Toute modification du schéma passe par un nouveau fichier dans `supabase/migrations/`.
- Petits commits clairs en français (ex. `feat: checklist du jour`).
- Après chaque fonctionnalité : vérifier que `npm run build` passe sans erreur.

## Avancement

Le projet avance par lots (section 8 du cahier des charges). Mets à jour cette section à la fin de chaque lot.

- [x] Lot 1 — Socle : projet PWA, installation sur l'écran d'accueil, navigation par onglets, connexion Supabase, compte utilisateur
  - Vite 8 + React 19 + TS 7, `vite-plugin-pwa`, 5 onglets (`/`, `/journee`, `/sport`, `/sante`, `/travail`), écran de connexion, `AuthProvider` + `useAuth`, `vercel.json` (réécriture SPA).
  - Déployé sur Vercel (push sur `main`), compte Supabase unique, inscriptions fermées. Installé et validé sur iPhone (30/11/2026).
- [x] Lot 2 — Ma journée
  - Terminé : migration exécutée dans Supabase, déployé sur Vercel, testé en local et validé sur iPhone (01/12/2026). Migration `20261130120000_ma_journee.sql` : tables `objectifs` (+ colonne `retire_le`), `suivi_objectifs`, `journal`, RLS, pas de DELETE sur `objectifs`, 7 objectifs de départ.
  - Routes : `/journee?date=YYYY-MM-DD` (checklist, humeur/énergie, navigation entre jours), `/journee/historique` (heatmap 26 semaines, détail d'un jour, recherche), `/journee/objectifs` et `/journee/objectifs/:id|nouveau` (gestion + stats).
  - Règles de calcul dans `src/lib/objectifs.ts` : un objectif compte un jour s'il était prévu (bon jour de semaine, entre `cree_le` et `retire_le`) ou fait en bonus ; un jour non prévu ou la journée en cours ne cassent pas une série ; taux de réussite sur 30 jours. Les lignes de suivi sont créées à la première saisie (la cible est alors recopiée).
  - La chose notable est un objectif de type `texte` : le texte va dans `journal.chose_notable` et la coche dans `suivi_objectifs`.
  - Limites connues : pas de coche automatique Santé (lot 3), pas de saisie hors ligne avec synchronisation (à prévoir), retour haptique seulement sur iOS 18 ou plus.
- [ ] Lot 3 — Import Santé
  - Code terminé (01/12/2026). Migration `20261201120000_import_sante.sql` : `sante_jour`, `entrainements` (colonne `categorie` calculée : musculation / cardio / autre), `suivi_objectifs.auto`, fonctions `importer_sante` et `cocher_objectifs_sante` (fuseau `Europe/Paris`).
  - 01/12/2026 : format JSON simplifié (un dictionnaire par mesure, entraînements `{ "AAAA-MM-JJ HH:mm": "type" }`, coucher/lever pas envoyés). Migrations `20261201150000_categories_entrainements.sql` et `20261201160000_salle_renforcement.sql` : salle si le type contient « Musculation » ou « Renforcement musculaire », cardio s'il contient course, vélo, marche, elliptique, rameur ou natation.
  - Coche auto côté base : la valeur des pas remplace la saisie ; salle et cardio sont cochés si un entraînement de la bonne catégorie existe, jamais décochés. Badge cœur bleu sur les objectifs cochés par Santé ; la validation automatique se choisit dans le formulaire d'objectif.
  - Onglet Santé (`/sante?date=`) : sommeil, FC au repos, VFC, poids avec mini-courbe sur 90 jours, bouton Synchroniser (`shortcuts://run-shortcut?name=Life Santé`). Résumé santé sur l'Accueil.
  - Reste à faire : exécuter la migration, déployer la fonction et ses secrets, construire le raccourci, tester sur iPhone, cocher le lot.
- [ ] Lot 4 — Statistiques
  - Code terminé et déployé (01/12/2026), à valider sur iPhone. Page `/stats?periode=7j|30j|6m|1an` (lien depuis l'Accueil), chargée à la demande (`React.lazy`, Recharts dans un fichier séparé).
  - Cartes : objectifs atteints, pas (ligne de l'objectif), sommeil, calories (consommées / actives), poids, humeur et énergie, croisements sommeil × humeur (par tranche de sommeil) et sport × énergie. Points journaliers en 7 j / 30 j, moyennes hebdomadaires en 6 mois / 1 an.
  - Composant commun `src/components/Graphique.tsx` : une seule échelle verticale (jamais deux axes), barres arrondies, courbes de 2 px, infobulle, légende dès 2 séries, tableau des valeurs dépliable. Couleurs des graphiques `--g-vert`, `--g-orange`, `--g-bleu`, `--g-violet` (validées contraste et daltonisme, clair et sombre).
  - Données d'exemple (`src/lib/exemple.ts`, déterministes) : chaque famille (objectifs, Santé, journal) bascule sur l'exemple si elle n'a aucune vraie donnée sur la période, avec une pastille « Exemple » sur la carte.
  - Bilan hebdomadaire du dimanche : prévu au lot 7.
- [ ] Lot 5 — Sport & Nutrition
  - Code terminé et déployé (01/12/2026), à valider sur iPhone. Migration `20261201170000_sport_nutrition.sql` : `muscu_series` (date, exercice, serie, reps, charge_kg), `objectifs_nutrition` (une ligne par compte : kcal, protéines, glucides, lipides ; départ 2400 / 140 / 280 / 75).
  - Onglet `/sport?date=` : activité du jour (pas, kcal actives), entraînements importés de Santé, journal de musculation (ajout, « série identique », suppression), nutrition du jour avec une jauge par objectif (cibles modifiables dans la carte), graphique calories et protéines sur 7 jours.
  - `/sport/progression?exercice=` : charge max et volume par séance, deux graphiques séparés (jamais deux axes).
  - Exemple affiché (avec pastille) si aucune donnée VirtualFood sur 7 jours ou aucune série saisie. Une table absente (migration pas encore lancée) affiche un message au lieu de planter (`estTableManquante`).
- [ ] Lot 6 — Travail
  - Code terminé et déployé (01/12/2026), à valider sur iPhone. Migration `20261201180000_travail.sql` : table `taches` (titre, `nature` tache / controle / rendu, `categorie` cours / alternance / projet, `priorite` 1 à 3, `echeance`, `faite`, `faite_le`, `notes`). Un contrôle ou un rendu a forcément une date. Les tâches peuvent être supprimées (contrairement aux objectifs).
  - Onglet `/travail` : filtre par catégorie, contrôles et rendus à venir avec compte à rebours (J-3, orange à 2 jours ou moins, rouge si dépassé), tâches triées (en retard, priorité, échéance), terminées des 30 derniers jours. Formulaire `/travail/nouveau` et `/travail/:id`. Règles dans `src/lib/travail.ts`.
  - Accueil : carte Travail (prochain contrôle ou rendu, tâches urgentes : en retard, à 2 jours ou moins, ou priorité haute à 7 jours ou moins).
  - Pas fait : temps de travail par matière (optionnel dans le cahier des charges).
- [ ] Lot 7 — Finitions

**Lot en cours : validation des lots 3 à 6 sur iPhone (voir `A_FAIRE.md`), puis lot 7.**
