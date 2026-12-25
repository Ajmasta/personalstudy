/* Extrait la liste des modules d'une plateforme MSP vers le format du manifeste
   COURSES de index.html.

   Usage :  node tools/modules.js <chemin/vers/MSP216_S3_xxx.html>

   Imprime aussi, en commentaire, le titre et le code du cours lus dans COURSE,
   pour remplir le reste de l'objet de la semaine. */
const fs = require("fs");

const file = process.argv[2];
if (!file) { console.error("usage: node tools/modules.js <plateforme.html>"); process.exit(2); }
const src = fs.readFileSync(file, "utf8");

const course = src.match(/COURSE\s*=\s*\{([\s\S]{0,1500}?)\n/);
if (course) {
  const g = re => (course[1].match(re) || [, ""])[1];
  console.log("// COURSE  code:" + g(/code:"([^"]*)"/) +
              "  week:" + g(/week:\s*(\d+)/) +
              '  title:"' + g(/title:"([^"]*)"/) + '"');
}

const mods = [];
const re = /MSP\.mods\.m(\d+)\s*=\s*\{([\s\S]{0,600}?)title:"((?:[^"\\]|\\.)*)"/g;
let m;
while ((m = re.exec(src)) !== null) {
  const head = m[2];
  const minutes = (head.match(/minutes:\s*(\d+)/) || [, "?"])[1];
  const kind = (head.match(/kind:"([^"]*)"/) || [, ""])[1];
  /* L'ordre d'affichage vient du champ num, pas de l'identifiant du fichier : quand un module
     est scindé en cours de semaine, le nouveau prend le prochain nom de fichier libre (m9.js)
     avec le num qui le place au bon endroit (num:2). Trier sur m(\d+) le mettait en dernier. */
  const num = +((head.match(/\bnum:\s*(\d+)/) || [, m[1]])[1]);
  mods.push({ num, file: +m[1], minutes, kind, title: m[3].replace(/\\"/g, '"') });
}
if (!mods.length) { console.error("aucun module trouvé — vérifier le fichier"); process.exit(1); }

mods.sort((a, b) => a.num - b.num);
console.log("    modules: [");
console.log(mods.map(x =>
  '      ["' + x.title.replace(/"/g, '\\"') + '", ' + x.minutes +
  (x.kind === "examen" ? ', "examen"' : "") + "]"
).join(",\n"));
console.log("    ]");

const total = mods.reduce((t, x) => t + (+x.minutes || 0), 0);
console.error("→ " + mods.length + " modules, " + Math.floor(total / 60) + " h " +
  String(total % 60).padStart(2, "0") + " au total");
