# Life

Web app perso (PWA) de suivi du quotidien : objectifs du jour, sport, nutrition, santé, travail.
Voir `CAHIER_DES_CHARGES.md`.

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # puis remplir l'URL et la clé publishable Supabase
npm run dev                  # http://localhost:5173
```

Autres commandes :

- `npm run build` : vérifie les types et construit `dist/` (avec le service worker)
- `npm run preview` : sert le build pour tester la PWA
- `npm run lint` : analyse du code

## Déploiement

Chaque push sur `main` est déployé automatiquement par Vercel.
Les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont définies dans les réglages du projet Vercel.
