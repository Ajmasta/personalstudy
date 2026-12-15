/* Synchronisation de la progression entre appareils.

   Les plateformes contiennent déjà tout le code de synchronisation : au
   chargement elles appellent `window.claude.use("db")`, fusionnent la
   progression distante module par module (le `updatedAt` le plus récent gagne)
   et republient ensuite chaque module modifié. Ce fichier ne fait que leur
   fournir ce `db`, adossé à Firestore et limité au compte Google connecté.

   Chaque personne ne voit donc que sa propre progression, sur tous ses
   appareils. Voir firestore.rules.

   Chargé par le petit script classique injecté dans chaque page (tools/webify.js),
   qui crée `window.claude` avant que le moteur ne démarre et nous laisse
   résoudre la promesse plus tard. */

import { firebaseConfig } from "./firebase-config.js";

const V = "11.6.0";
const CDN = "https://www.gstatic.com/firebasejs/" + V + "/firebase-";
const resolveDb = (window.__mspSync && window.__mspSync.resolve) || (() => {});

const state = { status: "off", email: null, signIn: null, signOut: null };

/* ── interface : une puce dans l'en-tête (#auth) ou en bas à droite ───────── */
function chip() {
  let el = document.getElementById("auth");
  if (!el) {
    el = document.createElement("div");
    el.id = "auth";
    el.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:50;" +
      "font:12px/1.4 system-ui,sans-serif;display:flex;gap:8px;align-items:center;" +
      "background:rgba(127,127,127,.12);backdrop-filter:blur(6px);padding:6px 10px;" +
      "border-radius:999px;max-width:min(92vw,420px)";
    document.body.appendChild(el);
  }
  return el;
}

function render() {
  const el = chip();
  const label = {
    off:      "Progression : cet appareil (synchro non configurée)",
    loading:  "Connexion…",
    out:      "Progression : cet appareil seulement",
    in:       "Progression synchronisée",
    error:    "Synchronisation indisponible"
  }[state.status];

  el.textContent = "";
  const txt = document.createElement("span");
  txt.textContent = state.status === "in" ? label + " · " + (state.email || "") : label;
  txt.style.opacity = ".75";
  el.appendChild(txt);

  const act = state.status === "in" ? ["Se déconnecter", state.signOut]
            : state.status === "out" ? ["Se connecter", state.signIn]
            : null;
  if (act && act[1]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = act[0];
    b.style.cssText = "font:inherit;cursor:pointer;border:1px solid currentColor;" +
      "background:transparent;color:inherit;border-radius:999px;padding:2px 10px";
    b.addEventListener("click", act[1]);
    el.appendChild(b);
  }
}

/* ── pas de configuration : on s'arrête là, le site reste utilisable ──────── */
if (!firebaseConfig || !firebaseConfig.projectId) {
  resolveDb(null);
  render();
} else {
  start().catch(err => {
    console.warn("[sync] " + err.message);
    state.status = "error";
    resolveDb(null);
    render();
  });
}

async function start() {
  state.status = "loading";
  render();

  const [{ initializeApp }, auth, store] = await Promise.all([
    import(CDN + "app.js"),
    import(CDN + "auth.js"),
    import(CDN + "firestore.js")
  ]);

  const app = initializeApp(firebaseConfig);
  const a = auth.getAuth(app);
  const fs = store.getFirestore(app);
  await auth.setPersistence(a, auth.browserLocalPersistence);

  state.signIn = async () => {
    const provider = new auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(a, provider); }
    catch (e) {
      if (/popup|blocked|cancelled/i.test(e.code || e.message)) {
        await auth.signInWithRedirect(a, provider);
        return;                      // la page revient après le détour
      }
      throw e;
    }
    location.reload();               // laisse le moteur refaire sa fusion
  };
  state.signOut = async () => { await auth.signOut(a); location.reload(); };

  /* Retour d'un détour par Google (téléphones qui bloquent les popups) :
     on laisse le SDK traiter le résultat avant d'interroger l'état. */
  try { await auth.getRedirectResult(a); } catch (e) { /* rien à reprendre */ }

  /* Première réponse de l'auth : c'est elle qui résout `use("db")`. */
  const user = await new Promise(done => {
    const stop = auth.onAuthStateChanged(a, u => { stop(); done(u); });
    setTimeout(() => { stop(); done(null); }, 10000);
  });

  if (!user) { state.status = "out"; resolveDb(null); render(); return; }

  state.status = "in";
  state.email = user.email || user.uid.slice(0, 6);
  render();

  /* Le `db` attendu par le moteur : seulement ce qu'il appelle, et toujours
     sous users/<uid>/ — personne ne lit la progression de quelqu'un d'autre.

     L'état d'un module part sérialisé dans un seul champ `json` : Firestore
     refuse les tableaux de tableaux, et l'état des modules en contient. Seul
     `updatedAt` reste un champ à part, puisque c'est lui que le moteur compare
     pour fusionner. Un document écrit autrement (champs à plat) reste lisible. */
  const base = ["users", user.uid];
  const enc = v => ({ updatedAt: Number(v && v.updatedAt) || 0, json: JSON.stringify(v == null ? null : v) });
  const dec = d => {
    if (!d) return null;
    if (typeof d.json !== "string") return d;
    try { return JSON.parse(d.json); } catch (e) { return null; }
  };

  resolveDb({
    collection(name) {
      return {
        get: async () => {
          const snap = await store.getDocs(store.collection(fs, ...base, name));
          return { docs: snap.docs.map(d => ({ id: d.id, data: () => dec(d.data()) })) };
        }
      };
    },
    doc(path) {
      const [name, id] = String(path).split("/");
      const ref = store.doc(fs, ...base, name, id);
      return {
        get: async () => {
          const snap = await store.getDoc(ref);
          return { exists: snap.exists(), id: snap.id, data: () => dec(snap.data()) };
        },
        set: v => store.setDoc(ref, enc(v)),
        delete: () => store.deleteDoc(ref)
      };
    }
  });
}
