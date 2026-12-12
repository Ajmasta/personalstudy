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
index.html            page d'accueil — le manifeste WEEKS est dans le <script> en bas
msp216/               un dossier par cours
  s1-hematurie.html     la plateforme de la semaine 1
  s1-synthese.html      sa synthèse par objectifs
  s2-oedeme.html
  s2-synthese.html
tools/modules.js      extrait la liste des modules d'une plateforme (voir étape 2)
.nojekyll             empêche Jekyll de toucher aux fichiers
```

## 1. Copier les deux livrables

Depuis `<COURS>/Plateforme/`, copier **seulement** les deux HTML, sans les renommer
autrement que ci-dessous. Ne jamais copier `build/`, `.tmpdbg/`, `node_modules/`,
les `.md`, ni les fichiers de travail.

| Source | Destination |
| --- | --- |
| `MSP216_S3_<theme>.html` | `msp216/s3-<theme>.html` |
| `MSP216_S3_synthese_par_objectifs.html` | `msp216/s3-synthese.html` |

```bash
cd /c/Users/Adrien/Documents/Medecine
P=MSP216/Plateforme && D=personalstudy/msp216
cp "$P/MSP216_S3_<theme>.html"                   "$D/s3-<theme>.html"
cp "$P/MSP216_S3_synthese_par_objectifs.html"    "$D/s3-synthese.html"
```

Le fichier doit être copié **tel quel, octet pour octet** : il est autonome (seules les
Google Fonts viennent du réseau) et sa `storageKey` le distingue des autres semaines,
donc la progression ne se mélange pas. Ne rien éditer dedans.

Pour un nouveau cours : créer `mspXXX/` et adapter `COURSE` dans `index.html`.

## 2. Déclarer la semaine dans `index.html`

Le manifeste `WEEKS`, dans le `<script>` en bas de `index.html`, est la seule chose à
modifier. Les compteurs de l'en-tête et des cartes (nombre de modules, durée totale,
mention de l'examen) se calculent tout seuls : **ne rien compter à la main.**

Générer le bloc `modules` depuis la plateforme :

```bash
cd /c/Users/Adrien/Documents/Medecine/personalstudy
node tools/modules.js ../MSP216/Plateforme/MSP216_S3_<theme>.html
```

Il imprime la liste prête à coller (`["titre", minutes]`, avec `, "examen"` sur le module
d'examen) et rappelle le total en fin de ligne. Ajouter ensuite un objet **à la fin** de
`WEEKS`, après la semaine 2 :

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
> 1. copier les **deux** HTML — la plateforme et la synthèse par objectifs — dans
>    `personalstudy/msp216/`, sous les noms `s3-<theme>.html` et `s3-synthese.html`,
>    sans rien modifier dedans et sans copier `build/`, `.tmpdbg/` ni les `.md` ;
> 2. `node tools/modules.js ../MSP216/Plateforme/MSP216_S3_<theme>.html` pour générer le
>    bloc `modules`, puis ajouter un objet à la fin du manifeste `WEEKS` dans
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
