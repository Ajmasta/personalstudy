/* Vérifie index.html sans navigateur : le manifeste WEEKS est-il du JavaScript
   valide, et les fichiers liés existent-ils vraiment ?

   Usage :  node tools/check.js        (depuis la racine du dépôt) */
const fs = require("fs"), path = require("path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const code = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1];
if (!code) { console.error("✗ aucun <script> trouvé dans index.html"); process.exit(1); }

const sink = { set textContent(v) {}, set innerHTML(v) {}, insertAdjacentHTML() {} };
let WEEKS, COURSE;
try {
  const run = new Function("document", code + ";return {WEEKS, COURSE};");
  ({ WEEKS, COURSE } = run({ getElementById: () => sink }));
} catch (e) {
  console.error("✗ le manifeste ne s'exécute pas : " + e.message);
  process.exit(1);
}

let bad = 0;
const dur = m => Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");
console.log(COURSE.code + " — " + COURSE.name);

for (const w of WEEKS) {
  const mins = w.modules.reduce((t, m) => t + m[1], 0);
  const exam = w.modules.some(m => m[2] === "examen");
  console.log("\nSemaine " + w.week + " — " + w.title);
  console.log("  " + w.modules.length + " modules, " + dur(mins) +
              (exam ? ", examen de synthèse" : ""));
  for (const [label, rel] of [["plateforme", w.platform], ["synthèse", w.synthese]]) {
    if (!rel) { console.log("  · pas de " + label); continue; }
    const p = path.join(root, rel);
    const ok = fs.existsSync(p);
    if (!ok) bad++;
    console.log("  " + (ok ? "✓" : "✗") + " " + label + " : " + rel +
                (ok ? " (" + Math.round(fs.statSync(p).size / 1024) + " ko)" : " INTROUVABLE"));
  }
  for (const m of w.modules) {
    if (typeof m[0] !== "string" || typeof m[1] !== "number") {
      bad++; console.log("  ✗ module mal formé : " + JSON.stringify(m));
    }
  }
}

const total = WEEKS.reduce((t, w) => t + w.modules.reduce((s, m) => s + m[1], 0), 0);
console.log("\n" + WEEKS.length + " semaines, " +
  WEEKS.reduce((t, w) => t + w.modules.length, 0) + " modules, " + dur(total) + " au total");
console.log(bad ? "\n✗ " + bad + " problème(s)" : "\n✓ tout est en place");
process.exit(bad ? 1 : 0);
