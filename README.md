# personalstudy

Plateformes d'apprentissage personnelles, publiées avec GitHub Pages :
**https://ajmasta.github.io/personalstudy/**

## MSP216 — Néphrologie et urologie

| Semaine | Plateforme | Synthèse par objectifs |
| --- | --- | --- |
| 1 — Hématurie | `msp216/s1-hematurie.html` | `msp216/s1-synthese.html` |
| 2 — Œdème (hyper et hyponatrémie) | `msp216/s2-oedeme.html` | `msp216/s2-synthese.html` |
| 3 — Insuffisance rénale aigüe ou chronique | `msp216/s3-insuffisance-renale.html` | `msp216/s3-synthese.html` |

## MSP221 — Situations fréquentes ou graves thoraciques

| Semaine | Plateforme | Synthèse par objectifs |
| --- | --- | --- |
| 1 — Palpitations et syncope | `msp221/s1-palpitations-syncope.html` | `msp221/s1-synthese.html` |
| 2 — Douleur thoracique et dyspepsie | `msp221/s2-douleur-thoracique.html` | `msp221/s2-synthese.html` |

Chaque plateforme est un fichier HTML autonome (aucune dépendance sauf Google Fonts).
La progression est stockée dans le `localStorage` du navigateur, sous une clé propre à
chaque semaine.

## Ajouter une semaine

**→ [PUBLISH.md](PUBLISH.md)** : la procédure complète, à suivre par l'agent qui vient de
terminer la plateforme de la semaine.

En bref : copier les deux HTML dans `mspXXX/`, ajouter un objet au manifeste `COURSES` de
`index.html`, lancer `node tools/check.js`, commiter, pousser.

## Outils

| Commande | Rôle |
| --- | --- |
| `node tools/webify.js <src> <dest>` | copie une plateforme dans le site en activant la synchro |
| `node tools/modules.js <plateforme.html>` | extrait la liste des modules au format du manifeste |
| `node tools/check.js` | valide le manifeste et les liens avant de pousser |

## Synchronisation entre appareils

Connexion avec un compte Google : la progression se retrouve alors sur tous les appareils
de la même personne, et chacun ne voit que la sienne (`users/<uid>/progress/<module>` dans
Firestore, cloisonné par [`firestore.rules`](firestore.rules)). La fusion se fait module
par module, le `updatedAt` le plus récent gagne.

Les clés du projet vont dans [`sync/firebase-config.js`](sync/firebase-config.js) ; tant
qu'elles valent `null`, le site marche normalement avec une progression locale. Ces clés
sont publiques par conception — ce sont les règles Firestore qui protègent les données.

## Publication

*Settings → Pages → Source : Deploy from a branch → `main` / `/ (root)`.*
Le dépôt est **public** : n'y mettre que du contenu d'étude, jamais de données de patient
ni de documents de cours.
