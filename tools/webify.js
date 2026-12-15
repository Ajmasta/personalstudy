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

/* 1 bis. La fusion du moteur ne republie que les modules absents à distance :
   un appareil dont la copie est plus récente la garde pour lui et l'espace
   distant ne la voit jamais. On élargit la règle aux modules plus récents ici. */
const PUSH_OLD = "Object.keys(P).forEach(k=>{ if(!snap.docs.find(d=>d.id===k)) flush(k); });";
const PUSH_NEW = "Object.keys(P).forEach(k=>{ const rd=snap.docs.find(d=>d.id===k); " +
  "const lt=Number((P[k]||{}).updatedAt)||0, rt=rd?(Number((rd.data()||{}).updatedAt)||0):-1; " +
  "if(lt>rt) flush(k); });";
if (html.includes(PUSH_OLD)) html = html.replace(PUSH_OLD, PUSH_NEW);
else if (!html.includes("if(lt>rt) flush(k);")) {
  console.error("✗ la règle de republication a changé — revoir tools/webify.js");
  process.exit(1);
}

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

/* 3. la carte des modules : le diagnostic en a besoin pour traduire un
   identifiant (m9) en numéro affiché (module 2) et en titre. */
const key = (html.match(/storageKey:"([^"]+)"/) || [])[1];
if (key) {
  const course = html.match(/COURSE\s*=\s*\{([\s\S]{0,1500}?)\n/);
  const field = re => ((course && course[1].match(re)) || [, ""])[1];
  const modules = {};
  const re = /MSP\.mods\.(m\d+)\s*=\s*\{([\s\S]{0,700}?)title:"((?:[^"\\]|\\.)*)"/g;
  let mm;
  while ((mm = re.exec(html)) !== null) {
    const head = mm[2];
    modules[mm[1]] = {
      num: Number((head.match(/num:\s*(\d+)/) || [, 0])[1]) || 0,
      title: mm[3].replace(/\\"/g, '"')
    };
  }
  const mapPath = path.join(root, "sync", "modules-map.json");
  let map = {};
  try { map = JSON.parse(fs.readFileSync(mapPath, "utf8")); } catch (e) { map = {}; }
  map[key] = {
    label: "Semaine " + (field(/week:\s*(\d+)/) || "?") + " — " + (field(/title:"([^"]*)"/) || dest),
    page: dest.replace(/\\/g, "/"),
    modules
  };
  const sorted = {};
  for (const k of Object.keys(map).sort()) sorted[k] = map[k];
  fs.mkdirSync(path.dirname(mapPath), { recursive: true });
  fs.writeFileSync(mapPath, JSON.stringify(sorted, null, 2) + "\n");
  console.log("  carte des modules : " + Object.keys(modules).length + " entrées pour " + key);
}

console.log("✓ " + dest + "  (" + Math.round(before / 1024) + " ko → " +
  Math.round(html.length / 1024) + " ko, STANDALONE désactivé, synchro injectée)");
