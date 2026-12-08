# personalstudy

Plateformes d'apprentissage personnelles, publiées avec GitHub Pages.

- **MSP216 — Semaine 1 : Hématurie** — `msp216/s1-hematurie.html` (+ synthèse par objectifs)
- **MSP216 — Semaine 2 : Œdème (hyper et hyponatrémie)** — `msp216/s2-oedeme.html` (+ synthèse par objectifs)

Chaque plateforme est un fichier HTML autonome (aucune dépendance sauf Google Fonts).
La progression est stockée dans le `localStorage` du navigateur, séparément par plateforme.

## Publication

Settings → Pages → Source: *Deploy from a branch* → branche `main`, dossier `/ (root)`.
Le site est ensuite servi à `https://ajmasta.github.io/personalstudy/`.

## Ajouter une semaine

1. Copier le fichier HTML de la plateforme dans `msp216/` (ou `mspXXX/` pour un autre cours).
2. Ajouter une carte dans `index.html`.
3. `git add -A && git commit -m "add ..." && git push`.
