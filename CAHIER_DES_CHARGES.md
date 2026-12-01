# Cahier des charges — Life

Version du 30 novembre 2026

## 1. Contexte et objectifs

Life centralise au même endroit le suivi du quotidien : habitudes, sport, nutrition, santé, travail et journal. Elle s'installe sur iPhone et iPad comme une web app (PWA), sans Mac ni App Store.

Objectifs :

- Voir chaque jour si les objectifs personnels sont atteints (salle, 10 000 pas, 50 pompes, 50 pages…).
- Mesurer sa progression dans le temps avec des graphiques sur 7 jours, 30 jours et 6 mois.
- Récupérer automatiquement les données de l'app Santé (Apple Watch et VirtualFood) sans ressaisie.
- Organiser son travail avec des tâches et des deadlines.
- Garder une trace de chaque journée avec une chose notable.

## 2. Périmètre

La V1 couvre cinq modules ; les finances et le calendrier sont exclus.

| Module | Contenu | Source des données |
| --- | --- | --- |
| Ma journée | Objectifs du jour, chose notable, humeur, séries | Saisie + Santé (coche auto) |
| Sport | Séances, entraînements, pas, calories actives | Santé + saisie (muscu) |
| Nutrition | Calories, protéines, glucides, lipides | Santé (VirtualFood) |
| Santé | Sommeil, fréquence cardiaque, poids | Santé (Apple Watch) |
| Travail | Tâches, deadlines, contrôles, alternance | Saisie |

Hors périmètre V1 : finances et budget, abonnements, calendrier (géré dans l'app Calendrier d'Apple), publication sur l'App Store.

## 3. Contraintes techniques

L'app est une PWA : un site web installé sur l'écran d'accueil, qui s'ouvre en plein écran comme une app native.

- **Pas de Mac** : impossible de compiler une app iOS native, d'où le choix de la PWA.
- **HealthKit inaccessible depuis le web** : les données Santé passent par un raccourci de l'app Raccourcis, lancé automatiquement chaque soir, qui les envoie à la base de données.
- **Stockage local fragile sur iOS** : les données sont stockées dans une base en ligne, ce qui assure aussi la synchronisation entre iPhone et iPad.
- **Hébergement en HTTPS obligatoire** : Vercel (gratuit).
- **Notifications** : possibles uniquement si l'app est ajoutée à l'écran d'accueil (iOS 16.4 et plus).

## 4. Fonctionnalités par onglet

L'app compte cinq onglets dans une barre de navigation en bas de l'écran : Accueil, Ma journée, Sport & Nutrition, Santé, Travail. Les Statistiques s'y rattachent.

### Accueil (tableau de bord)

- Checklist du jour avec la progression (ex. 4/7 objectifs).
- Résumé santé de la nuit et du jour : sommeil, pas, calories.
- Tâches urgentes et prochain contrôle.
- Séries en cours (ex. 12 jours d'affilée à 10 000 pas).
- Accès direct à « Ma journée » pour cocher et écrire la chose notable.

### Ma journée (objectifs quotidiens + chose notable)

Un seul écran regroupe tout ce qui se remplit une fois par jour. La chose notable est un élément de la checklist comme les autres.

- Liste du jour : cases à cocher ou valeurs chiffrées (ex. 35 pompes sur 50).
- Coche automatique des objectifs liés à Santé (ex. pas ≥ 10 000), avec la valeur affichée.
- Chose notable du jour : une seule entrée en texte libre, cochée dès qu'elle est remplie.
- Humeur et énergie notées de 1 à 5.
- Progression du jour (ex. 6/7) et séries en cours.
- Navigation d'un jour à l'autre pour compléter un oubli de la veille.
- Historique : heatmap du taux de réussite ; un jour touché affiche sa checklist et sa chose notable.
- Gestion des objectifs directement dans l'app, sans toucher au code : ajouter, renommer, changer la cible ou les jours, retirer. Un objectif retiré disparaît de la checklist mais tout son historique est conservé.
- Statistiques par objectif : taux de réussite, meilleure série, série actuelle.
- Recherche par mot-clé dans les choses notables.

### Sport & Nutrition

- Entraînements importés de Santé : type, durée, calories, fréquence cardiaque moyenne.
- Journal de musculation saisi à la main : exercices, séries, répétitions, charges.
- Progression d'un exercice dans le temps (charge max, volume).
- Nutrition du jour importée depuis VirtualFood (via Santé) : calories, protéines, glucides, lipides.
- Objectifs nutritionnels avec jauge (ex. 140 g de protéines).

### Santé

- Sommeil : durée, heures de coucher et de lever.
- Fréquence cardiaque au repos et variabilité (VFC).
- Poids, avec une courbe.

### Travail

- To-do avec priorité, date limite et catégorie (cours, alternance, projet).
- Liste des contrôles et rendus à venir, avec compte à rebours.
- Temps de travail par matière ou projet (optionnel).

### Statistiques (transverse)

- Choix de la période : 7 jours, 30 jours, 6 mois, 1 an.
- Graphiques : taux de réussite des objectifs, pas, sommeil, calories, poids, humeur.
- Croisements simples : sommeil vs humeur, sport vs énergie.
- Bilan hebdomadaire automatique le dimanche.

## 5. Données Santé importées

Un raccourci iOS lit ces données dans l'app Santé chaque soir et les envoie à la base de données.

| Donnée | Origine | Agrégat par jour | Utilisée dans |
| --- | --- | --- | --- |
| Pas | iPhone / Apple Watch | Somme | Ma journée, Sport, Stats |
| Énergie active (kcal) | Apple Watch | Somme | Sport, Stats |
| Entraînements | Apple Watch | Liste (type, durée, kcal) | Sport, Ma journée |
| Sommeil | Apple Watch | Durée totale, coucher, lever | Santé, Stats |
| Fréquence cardiaque au repos | Apple Watch | Valeur du jour | Santé |
| Variabilité cardiaque (VFC) | Apple Watch | Moyenne | Santé |
| Calories consommées | VirtualFood | Somme | Nutrition |
| Protéines, glucides, lipides | VirtualFood | Somme (g) | Nutrition |
| Poids | Balance ou saisie | Dernière valeur | Santé |

Fonctionnement du raccourci :

1. Automatisation personnelle « Heure de la journée » à 23 h 30, sans demande de confirmation.
2. Pour chaque type, action « Rechercher des échantillons de santé » sur la journée.
3. Construction d'un JSON avec la date et les valeurs.
4. Envoi par « Obtenir le contenu de l'URL » (POST) vers une fonction Supabase, avec une clé secrète.
5. Un bouton « Synchroniser » dans l'app peut aussi lancer le raccourci à la demande.

**Dédoublonnage** : l'iPhone et l'Apple Watch enregistrent tous les deux les pas et les calories actives. Raccourcis additionne les deux sources (test réel : montre 5 401 + iPhone 5 077 = 10 478, compté en double). Le raccourci enverra donc pour ces deux mesures les valeurs heure par heure et par source (watch / iphone). L'Edge Function garde, pour chaque heure, le maximum entre les deux sources, puis additionne les heures. Les autres données (sommeil, fréquence cardiaque, VFC, entraînements, nutrition VirtualFood, poids) arrivent en valeurs journalières simples.

Règles de l'import :

Format du JSON : chaque mesure est un dictionnaire, sans liste imbriquée, pour être facile à construire dans Raccourcis (exemple complet dans `supabase/functions/import-sante/exemple.json`).

| Clé | Format | Contenu |
| --- | --- | --- |
| `pas`, `kcal_actives` | `{ "watch": { "AAAA-MM-JJ HH": valeur }, "iphone": { … } }` | Valeurs horaires par source |
| `kcal_conso`, `proteines`, `glucides`, `lipides`, `fc_repos`, `vfc`, `poids` | `{ "AAAA-MM-JJ": valeur }` | Valeur du jour |
| `sommeil` | `{ "AAAA-MM-JJ": minutes }` | Durée de la nuit |
| `entrainements` | `{ "AAAA-MM-JJ HH:mm": "type" }` | Un entraînement par clé (heure de début) |

Règles de l'import :

- À chaque exécution, le raccourci envoie la veille **et** le jour même. L'import fait un upsert par date : un nouvel envoi remplace entièrement l'ancien pour cette date (une mesure absente pour cette date devient vide, et la liste des entraînements est remplacée).
- Toute clé absente, vide ou illisible est ignorée sans erreur. Les nombres peuvent arriver en texte (« 74,2 »).
- Authentification par une clé secrète dans l'en-tête `x-cle-sante`. La clé est stockée dans les secrets Supabase, jamais dans le front ni dans Git.
- Le sommeil est rattaché au jour du réveil (la nuit du 30 novembre au 1er décembre compte pour le 1er décembre). Les heures de coucher et de lever sont laissées de côté pour l'instant.
- Coche automatique, faite par la base au moment de l'import :
  - objectif lié aux pas : la valeur prend le total importé, et l'objectif est coché si elle atteint la cible du jour ;
  - « Séance à la salle » : cochée si le type d'un entraînement du jour contient « Musculation » ou « Renforcement musculaire » ;
  - « Séance cardio » : cochée si le type d'un entraînement du jour contient course, vélo, marche, elliptique, rameur ou natation ;
  - la comparaison ignore les majuscules ;
  - l'import ne décoche jamais une séance cochée à la main.

## 6. Architecture technique et modèle de données

Trois briques : la web app sur iPhone et iPad, une base Supabase (PostgreSQL) en ligne, et le raccourci iOS qui alimente la base avec les données Santé.

```
Apple Watch + VirtualFood ──► App Santé (HealthKit) ──► Raccourci iOS (23 h 30)
                                                              │ envoi JSON
                                                              ▼
                      Web app Life (PWA, Vercel) ◄──────► Supabase (PostgreSQL)
                                                 lecture / écriture
```

L'app ne parle jamais à HealthKit : elle lit seulement la base, que le raccourci remplit chaque soir.

| Brique | Choix | Rôle |
| --- | --- | --- |
| Front | React + Vite + TypeScript, PWA (manifest + service worker) | Interface, graphiques, mode hors ligne |
| Graphiques | Recharts | Courbes et barres sur 7 j / 30 j / 6 mois |
| Animations | Framer Motion | Coches, jauges, transitions |
| Base de données | Supabase (PostgreSQL, gratuit) | Stockage, API REST, connexion sécurisée |
| Import Santé | Raccourci iOS → fonction Supabase (Edge Function) | Envoi quotidien des données Santé |
| Hébergement | Vercel | HTTPS, déploiement à chaque push sur GitHub |

Tables principales :

| Table | Colonnes clés |
| --- | --- |
| objectifs | id, nom, icone, type (case / valeur / texte), cible, unite, jours, source_sante, ordre, actif |
| suivi_objectifs | id, objectif_id, date, valeur, cible_du_jour, fait |
| sante_jour | date, pas, kcal_actives, sommeil_min, coucher, lever, fc_repos, vfc, kcal_conso, proteines, glucides, lipides, poids |
| entrainements | id, date, type, duree_min, kcal, fc_moy |
| muscu_series | id, date, exercice, serie, reps, charge_kg |
| taches | id, titre, categorie, priorite, echeance, faite |
| journal | date, chose_notable, humeur, energie |

La coche automatique d'un objectif lié à Santé compare la valeur de `sante_jour` à sa cible (ex. `pas >= 10000`).

Un objectif retiré n'est jamais effacé : il passe à `actif = false` et ses lignes dans `suivi_objectifs` restent. La cible est recopiée chaque jour dans `cible_du_jour`, donc changer une cible (ex. 50 → 80 pompes) ne fausse pas les jours passés.

## 7. Exigences non fonctionnelles

- **Rapidité** : cocher un objectif en 2 touches maximum depuis l'accueil.
- **Ergonomie mobile** : boutons d'au moins 44 px, navigation au pouce, adaptation iPhone (portrait) et iPad (deux colonnes).
- **Apparence native** : plein écran, icône, écran de démarrage, respect de l'encoche et de la barre d'accueil.
- **Thème** : mode clair et sombre selon le réglage de l'iPhone.
- **Hors ligne** : consultation et saisie sans réseau, synchronisation au retour de la connexion.
- **Sécurité** : connexion par compte (e-mail ou lien magique), données accessibles par le seul propriétaire (règles RLS de Supabase), clé du raccourci jamais exposée dans le front.
- **Fiabilité de l'import** : un envoi en double pour la même date remplace l'ancien au lieu de créer un doublon.
- **Coût** : 0 € (offres gratuites de Supabase et de Vercel).
- **Export** : export CSV de toutes les données.

### Style visuel

Life est moderne et épuré : on comprend chaque écran d'un coup d'œil.

- **Une info par carte** : beaucoup d'espace, chiffres clés en grand, détails au toucher.
- **Typographie** : police système d'Apple (SF Pro), deux ou trois tailles seulement.
- **Couleurs** : fond neutre, une couleur d'accent par module (ex. vert Ma journée, orange Sport, bleu Santé, violet Travail). Couleur de marque : or (#D4A73C).
- **Animations** : coche animée avec légère vibration, anneaux et barres de progression qui se remplissent, chiffres qui défilent, transitions douces entre onglets.
- **Sobriété des animations** : 200 à 400 ms, et désactivées si le réglage « Réduire les animations » de l'iPhone est actif.
- **Outils** : Framer Motion pour les animations, icônes Lucide.

## 8. Découpage en lots

Chaque lot donne une app utilisable ; on ne passe au suivant qu'une fois le précédent installé et testé sur l'iPhone.

1. **Socle** : projet PWA, installation sur l'écran d'accueil, navigation par onglets, connexion Supabase et compte utilisateur.
2. **Ma journée** : objectifs quotidiens, chose notable, humeur, séries, historique.
3. **Import Santé** : raccourci iOS, table `sante_jour`, coche automatique, onglet Santé.
4. **Statistiques** : graphiques sur 7 jours, 30 jours et 6 mois.
5. **Sport & Nutrition** : entraînements importés, journal de muscu, jauges nutrition.
6. **Travail** : tâches, deadlines, contrôles à venir.
7. **Finitions** : tableau de bord complet, notifications, bilan du dimanche, export CSV.

## 9. Objectifs de départ et icône

La checklist démarre avec ces sept éléments, tous modifiables ensuite dans l'app.

| Objectif | Type | Cible | Validation |
| --- | --- | --- | --- |
| Pompes | Valeur | 50 | Saisie |
| Pas | Valeur | 10 000 | Automatique (Santé) |
| Lecture | Valeur | 50 pages | Saisie |
| Eau | Valeur | 2 L | Saisie (VirtualFood ne l'envoie pas) |
| Séance à la salle | Case | 1 | Automatique si entraînement « Musculation » dans Santé, sinon saisie |
| Séance cardio | Case | 1 | Automatique si entraînement course, vélo, etc. dans Santé, sinon saisie |
| Chose notable | Texte | 1 | Cochée dès qu'elle est écrite |

Icône : un cœur doré épuré sur fond sombre, sans texte, dans le format carré arrondi d'iOS (fichiers `icon.svg`, `icon-180.png`, `icon-192.png`, `icon-512.png`).
