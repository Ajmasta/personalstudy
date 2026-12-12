# personalstudy

Plateformes d'apprentissage personnelles, publiées avec GitHub Pages :
**https://ajmasta.github.io/personalstudy/**

## MSP216 — Néphrologie et urologie

| Semaine | Plateforme | Synthèse par objectifs |
| --- | --- | --- |
| 1 — Hématurie | `msp216/s1-hematurie.html` | `msp216/s1-synthese.html` |
| 2 — Œdème (hyper et hyponatrémie) | `msp216/s2-oedeme.html` | `msp216/s2-synthese.html` |

Chaque plateforme est un fichier HTML autonome (aucune dépendance sauf Google Fonts).
La progression est stockée dans le `localStorage` du navigateur, sous une clé propre à
chaque semaine.

## Ajouter une semaine

**→ [PUBLISH.md](PUBLISH.md)** : la procédure complète, à suivre par l'agent qui vient de
terminer la plateforme de la semaine.

En bref : copier les deux HTML dans `msp216/`, ajouter un objet au manifeste `WEEKS` de
`index.html`, lancer `node tools/check.js`, commiter, pousser.

## Outils

| Commande | Rôle |
| --- | --- |
| `node tools/modules.js <plateforme.html>` | extrait la liste des modules au format du manifeste |
| `node tools/check.js` | valide le manifeste et les liens avant de pousser |

## Publication

*Settings → Pages → Source : Deploy from a branch → `main` / `/ (root)`.*
Le dépôt est **public** : n'y mettre que du contenu d'étude, jamais de données de patient
ni de documents de cours.
