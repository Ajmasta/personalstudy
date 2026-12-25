# Mettre une nouvelle semaine en ligne

Ce dépôt est le site d'étude d'Aj, publié par GitHub Pages :
**https://ajmasta.github.io/personalstudy/**

À faire **une fois la plateforme de la semaine terminée et vérifiée**. Compter 5 minutes.
Rien à construire ici : le site n'est qu'une page d'accueil (`index.html`) plus les
fichiers HTML autonomes des plateformes.

---

## 0. Le dépôt

Dossier local : `C:\Users\Adrien\Documents\Medecine\personalstudy` (branche `main`).
S'il n'existe pas :

```bash
git clone https://github.com/Ajmasta/personalstudy.git /c/Users/Adrien/Documents/Medecine/personalstudy
```

Arborescence :

```
index.html            page d'accueil — le manifeste COURSES est dans le <script> en bas
msp216/               un dossier par cours
  s1-hematurie.html     la plateforme de la semaine 1
  s1-synthese.html      sa synthèse par objectifs
  s2-oedeme.html
  s2-synthese.html
tools/webify.js       copie une plateforme en activant la synchro (étape 1)
tools/modules.js      extrait la liste des modules d'une plateforme (étape 2)
tools/check.js        valide le manifeste et les liens (étape 3)
sync/firebase-sync.js fournit aux plateformes le `db` par compte Google
sync/firebase-config.js  les clés du projet Firebase (`null` = synchro éteinte)
firestore.rules       les règles de sécurité, à coller dans la console Firebase
.nojekyll             empêche Jekyll de toucher aux fichiers
```

## 1. Copier les deux livrables

Depuis `<COURS>/Plateforme/`, deux fichiers et deux seulement. Ne jamais copier
`build/`, `.tmpdbg/`, `node_modules/`, les `.md`, ni les fichiers de travail.

| Source | Destination | Comment |
| --- | --- | --- |
| `MSP216_S3_<theme>.html` | `msp216/s3-<theme>.html` | `node tools/webify.js` |
| `MSP216_S3_synthese_par_objectifs.html` | `msp216/s3-synthese.html` | `cp` |

```bash
cd /c/Users/Adrien/Documents/Medecine/personalstudy
node tools/webify.js ../MSP216/Plateforme/MSP216_S3_<theme>.html msp216/s3-<theme>.html
cp ../MSP216/Plateforme/MSP216_S3_synthese_par_objectifs.html msp216/s3-synthese.html
```

La plateforme passe par `webify.js` parce que la version en ligne synchronise la
progression entre appareils (voir §1 bis). Le script ne fait que deux retouches —
basculer `MSP.STANDALONE` à `false` et injecter deux balises `<script>` juste après
`<body>` — et il est idempotent : le relancer, sur la source brute comme sur une copie
déjà transformée, redonne exactement le même fichier. **Ne rien éditer d'autre dedans**,
et surtout ne pas toucher à `storageKey`, qui sépare les progressions des semaines.

La synthèse par objectifs, elle, est une page statique : simple `cp`.

Pour un nouveau cours : créer `mspXXX/` et ajouter un objet `{code, name, blurb, weeks:[…]}` à la
fin de `COURSES` dans `index.html`. L'accueil liste les cours ; `#mspXXX` ouvre la page de ses semaines.

## 1 bis. Ce que fait la synchronisation (pour comprendre, rien à faire)

Les plateformes contiennent déjà le code : au chargement elles appellent
`window.claude.use("db")`, fusionnent la progression distante **module par module**
(le `updatedAt` le plus récent gagne) puis republient ce qui manque à distance.
`sync/firebase-sync.js` leur fournit ce `db`, adossé à Firestore et limité au compte
Google connecté — voir `firestore.rules`.

Trois choses que `webify.js` et le module corrigent au passage, parce que le moteur a
été pensé pour une page = une semaine :

- **Une semaine, un espace.** Le moteur écrit `progress/<module>` sans préfixe, et
  toutes les semaines numérotent leurs modules `m1`…`m10` : à plat, elles s'écraseraient.
  Le module range donc sous `users/<uid>/weeks/<storageKey>/progress/<module>`.
- **La republication dans les deux sens.** Le moteur ne poussait que les modules absents
  à distance : un appareil plus avancé gardait sa version pour lui, indéfiniment.
  `webify.js` élargit la règle aux modules dont l'appareil a la version la plus récente.
- **Les écritures ratées sont rejouées.** Une coupure réseau mettait un module de côté
  sans retour. Elles sont gardées sur l'appareil et repartent au retour de la connexion.

Conséquences pratiques :

- Sans configuration (`sync/firebase-config.js` à `null`) ou sans connexion, le site
  fonctionne comme avant : progression locale, le bouton en haut à droite le dit.
- La fusion reste **par module** : avancer sur le module 3 au téléphone et le 5 sur
  l'ordinateur garde les deux. Seul le même module travaillé des deux côtés en même
  temps perd un côté — le plus récemment touché gagne.
- L'état de la révision espacée (`review`) se synchronise de la même façon.
- **Attention aux numéros** : l'identifiant d'un module (`m9`) n'est pas son numéro
  affiché (module 2) — l'ordre vient du champ `num`. `webify.js` écrit la correspondance
  dans `sync/modules-map.json`, et `sync/diagnostic.html` s'en sert.

`sync/diagnostic.html` compare, semaine par semaine et module par module, ce qu'un
appareil garde en local et ce qu'il y a à distance, et dit ce que la fusion ferait.
En lecture seule : à ouvrir sur chaque appareil quand une progression semble bloquée.

## 2. Déclarer la semaine dans `index.html`

Le tableau `weeks` du cours, dans `COURSES`, dans le `<script>` en bas de `index.html`, est la seule chose à
modifier. Les compteurs de l'en-tête et des cartes (nombre de modules, durée totale,
mention de l'examen) se calculent tout seuls : **ne rien compter à la main.**

Générer le bloc `modules` depuis la plateforme :

```bash
cd /c/Users/Adrien/Documents/Medecine/personalstudy
node tools/modules.js ../MSP216/Plateforme/MSP216_S3_<theme>.html
```

Il imprime la liste prête à coller (`["titre", minutes]`, avec `, "examen"` sur le module
d'examen) et rappelle le total en fin de ligne. Ajouter ensuite un objet **à la fin** de
`weeks` du bon cours, après sa dernière semaine :

```js
  {
    week: 3,
    title: "<titre de la semaine, comme dans COURSE.title>",
    blurb: "<une phrase : ce que la semaine couvre, 20-30 mots>",
    platform: "msp216/s3-<theme>.html",
    synthese: "msp216/s3-synthese.html",
    modules: [
      // ← coller la sortie de tools/modules.js
    ]
  }
```

Pièges :
- la virgule après l'accolade de la semaine précédente ;
- apostrophes et accents : le fichier est en UTF-8, écrire `L'œdème` directement ;
- une apostrophe dans un titre est sans danger (les chaînes sont en guillemets doubles).

## 3. Vérifier en local

```bash
cd /c/Users/Adrien/Documents/Medecine/personalstudy
node tools/check.js
```

Le script exécute le manifeste, imprime chaque semaine avec ses compteurs et vérifie que
les fichiers liés existent bien sur le disque. Il sort en erreur si le JavaScript est
cassé, si un module est mal formé ou si un lien pointe dans le vide. **Ne pas pousser
avant qu'il affiche `✓ tout est en place.`**

Ouvrir ensuite `index.html` dans un navigateur et vérifier à l'œil : la nouvelle carte
s'affiche, ses deux liens ouvrent les bonnes pages, la plateforme démarre (pas de
« Chargement… » qui reste figé).

## 4. Publier

```bash
cd /c/Users/Adrien/Documents/Medecine/personalstudy
git add -A
git commit -m "Add MSP216 week 3: <theme>"
git push
```

GitHub Pages reconstruit le site en une minute environ. Vérifier :

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://ajmasta.github.io/personalstudy/
curl -s -o /dev/null -w "%{http_code}\n" https://ajmasta.github.io/personalstudy/msp216/s3-<theme>.html
```

Deux fois `200` : c'est en ligne. Un `404` qui persiste au-delà de quelques minutes veut
dire que Pages n'est pas servi — le dire à Aj, le réglage est dans
*Settings → Pages → Deploy from a branch → `main` / `/ (root)`*. Ne pas y toucher soi-même.

Enfin, donner à Aj le lien direct de la semaine :
`https://ajmasta.github.io/personalstudy/msp216/s3-<theme>.html`

## 5. Le dépôt est public

Tout ce qui est poussé ici est lisible par quiconque a l'URL. N'y mettre que les
plateformes et leurs synthèses — cas cliniques fictifs, contenu d'étude. Jamais de
données de patient, de nom d'enseignant, de document de cours numérisé, de notes ou
de résultats d'Aj, ni rien qui l'identifie.

---

## Annexe — message à coller dans la conversation de l'agent

À copier tel quel à l'agent qui vient de finir la semaine, en remplaçant `3` et
`<theme>` par la semaine et le thème réels.

> Quand la plateforme de la semaine 3 est terminée et vérifiée, mets-la en ligne sur mon
> site d'étude.
>
> Le dépôt est déjà cloné dans `C:\Users\Adrien\Documents\Medecine\personalstudy`
> (`https://github.com/Ajmasta/personalstudy`, branche `main`) et publié par GitHub Pages
> à `https://ajmasta.github.io/personalstudy/`.
>
> Lis `personalstudy/PUBLISH.md` et suis-le. En résumé :
>
> 1. publier les **deux** livrables dans `personalstudy/msp216/` :
>    `node tools/webify.js ../MSP216/Plateforme/MSP216_S3_<theme>.html msp216/s3-<theme>.html`
>    pour la plateforme (le script active la synchro entre appareils), et un simple `cp`
>    de la synthèse par objectifs vers `s3-synthese.html`. Ne rien modifier d'autre
>    dedans, ne pas copier `build/`, `.tmpdbg/` ni les `.md` ;
> 2. `node tools/modules.js ../MSP216/Plateforme/MSP216_S3_<theme>.html` pour générer le
>    bloc `modules`, puis ajouter un objet à la fin des `weeks` du bon cours, dans `COURSES`, dans
>    `index.html` (`week`, `title`, `blurb`, `platform`, `synthese`, `modules`) — ne
>    compte aucun total à la main, ils se calculent ;
> 3. `node tools/check.js` — ne pousse pas avant qu'il affiche `✓ tout est en place` ;
> 4. `git add -A && git commit -m "Add MSP216 week 3: <theme>" && git push` ;
> 5. attendre une minute, vérifier que
>    `https://ajmasta.github.io/personalstudy/msp216/s3-<theme>.html` répond `200`, puis
>    me donner le lien.
>
> Ne touche pas aux semaines déjà en ligne, ni aux réglages GitHub du dépôt. Le dépôt est
> **public** : n'y mets que la plateforme et sa synthèse — aucune donnée de patient, aucun
> document de cours, aucune de mes notes.
