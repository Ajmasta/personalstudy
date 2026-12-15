/* Copie une plateforme dans le site en activant la synchronisation.

   Usage :  node tools/webify.js <source.html> <destination relative au dépôt>
   Ex.   :  node tools/webify.js ../MSP216/Plateforme/MSP216_S3_x.html msp216/s3-x.html

   Deux retouches, et rien d'autre :
     1. MSP.STANDALONE=true  ->  false   (sinon le moteur saute la synchro)
     2. injection, juste après <body>, d'un petit script classique qui crée
        window.claude avant le démarrage du moteur, puis du module de synchro.

   Le moteur, lui, n'est pas touché : il appelle déjà window.claude.use("db"),
   fusionne par module et republie. Voir sync/firebase-sync.js.

   La commande est idempotente : relancée sur une source déjà transformée, ou
   réappliquée à une destination existante, elle produit le même résultat. */
const fs = require("fs"), path = require("path");

const [src, dest] = process.argv.slice(2);
if (!src || !dest) {
  console.error("usage: node tools/webify.js <source.html> <destination.html>");
  process.exit(2);
}

const root = path.resolve(__dirname, "..");
const out = path.resolve(root, dest);
if (!out.startsWith(root + path.sep)) { console.error("✗ destination hors du dépôt"); process.exit(2); }

let html = fs.readFileSync(path.resolve(src), "utf8");
const before = html.length;

/* Enlever une éventuelle injection précédente, pour rester idempotent. */
html = html.replace(/\n?<!-- msp-sync -->[\s\S]*?<!-- \/msp-sync -->/g, "");

/* 1. le drapeau */
const flags = (html.match(/STANDALONE\s*=\s*true/g) || []).length;
if (flags === 0 && !/STANDALONE\s*=\s*false/.test(html)) {
  console.error("✗ MSP.STANDALONE introuvable — le moteur a changé, revoir tools/webify.js");
  process.exit(1);
}
html = html.replace(/STANDALONE(\s*=\s*)true/g, "STANDALONE$1false");

/* 2. l'injection, au tout début du body */
const depth = dest.split(/[\\/]/).length - 1;
const prefix = "../".repeat(depth);
const block = `
<!-- msp-sync -->
<script>
/* Crée window.claude avant que le moteur ne démarre : il attendra cette promesse.
   Le module ci-dessous la résout — avec un db Firestore si quelqu'un est connecté,
   avec null sinon, et la plateforme garde alors sa progression en local. */
window.__mspSync = (function () {
  var done; var p = new Promise(function (r) { done = r; });
  window.claude = { use: function (n) { return n === "db" ? p : Promise.resolve(null); } };
  return { resolve: done };
})();
</script>
<script type="module" src="${prefix}sync/firebase-sync.js"></script>
<!-- /msp-sync -->`;

const m = html.match(/<body[^>]*>/i);
if (!m) { console.error("✗ pas de <body> dans " + src); process.exit(1); }
html = html.replace(m[0], m[0] + block);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);

console.log("✓ " + dest + "  (" + Math.round(before / 1024) + " ko → " +
  Math.round(html.length / 1024) + " ko, STANDALONE désactivé, synchro injectée)");
