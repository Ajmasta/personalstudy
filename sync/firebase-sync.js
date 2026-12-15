/* Synchronisation de la progression entre appareils.

   Les plateformes contiennent déjà tout le code de synchronisation : au
   chargement elles appellent `window.claude.use("db")`, fusionnent la
   progression distante module par module (le `updatedAt` le plus récent gagne)
   et republient ensuite chaque module modifié. Ce fichier ne fait que leur
   fournir ce `db`, adossé à Firestore et limité au compte Google connecté.

   Chaque personne ne voit donc que sa propre progression, sur tous ses
   appareils. Voir firestore.rules.

   Il dessine aussi le bouton de compte, en haut à droite de chaque page.

   Chargé par le petit script classique injecté dans chaque page (tools/webify.js),
   qui crée `window.claude` avant que le moteur ne démarre et nous laisse
   résoudre la promesse plus tard. */

import { firebaseConfig } from "./firebase-config.js";

const V = "11.6.0";
const CDN = "https://www.gstatic.com/firebasejs/" + V + "/firebase-";
const resolveDb = (window.__mspSync && window.__mspSync.resolve) || (() => {});

const state = { status: "off", email: null, photo: null, signIn: null, signOut: null };

/* ── le bouton de compte ──────────────────────────────────────────────────
   Dans #auth si la page en a un (la page d'accueil), sinon épinglé en haut à
   droite (les plateformes, dont le contenu est redessiné à chaque module). */

const STYLE = `
.msp-auth{display:flex;align-items:center;gap:8px;font:500 13px/1.3 var(--body,system-ui,sans-serif);position:relative}
.msp-auth__btn{display:inline-flex;align-items:center;gap:8px;font:inherit;cursor:pointer;
  border:1px solid var(--line,rgba(127,127,127,.35));background:var(--surface,#fff);color:var(--ink,#16212b);
  border-radius:999px;padding:6px 14px;min-height:38px}
.msp-auth__btn:hover{border-color:var(--ink,#16212b)}
.msp-auth__btn:focus-visible{outline:2px solid var(--accent,#9b2c3f);outline-offset:2px}
.msp-auth__btn--in{background:var(--ink,#16212b);color:var(--bg,#fff);border-color:var(--ink,#16212b);font-weight:700}
.msp-auth__av{width:24px;height:24px;border-radius:50%;flex:0 0 auto;display:grid;place-items:center;
  background:var(--accent,#9b2c3f);color:#fff;font-weight:700;font-size:12px;overflow:hidden}
.msp-auth__av img{width:100%;height:100%;object-fit:cover;display:block}
.msp-auth__who{max-width:22ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msp-auth__menu{position:absolute;top:calc(100% + 8px);right:0;z-index:1;min-width:230px;display:grid;gap:10px;
  background:var(--surface,#fff);color:var(--ink,#16212b);border:1px solid var(--line,rgba(127,127,127,.35));
  border-radius:12px;padding:14px;box-shadow:0 8px 28px rgba(0,0,0,.18)}
.msp-auth__menu p{margin:0;font-size:12.5px;opacity:.75;word-break:break-all}
.msp-auth[hidden]{display:none}
.msp-auth--pinned{position:fixed;top:max(10px,env(safe-area-inset-top,0px));right:12px;z-index:20}
.msp-auth--pinned .msp-auth__btn{backdrop-filter:blur(8px)}
@media (max-width:520px){ .msp-auth--pinned .msp-auth__who{display:none}
  .msp-auth--pinned .msp-auth__btn{padding:5px 8px} }
`;

let box = null;

function mount() {
  if (box) return box;
  const css = document.createElement("style");
  css.textContent = STYLE;
  document.head.appendChild(css);

  box = document.getElementById("auth");
  if (box) box.className = "msp-auth";
  else {
    box = document.createElement("div");
    box.className = "msp-auth msp-auth--pinned";
    document.body.appendChild(box);
  }
  return box;
}

function avatar() {
  const av = document.createElement("span");
  av.className = "msp-auth__av";
  const url = state.photo;
  if (url && /^https:\/\//.test(url)) {               // jamais une url non https
    const img = document.createElement("img");
    img.referrerPolicy = "no-referrer";
    img.alt = "";
    img.src = url;
    img.addEventListener("error", () => { img.remove(); av.textContent = initial(); });
    av.appendChild(img);
  } else av.textContent = initial();
  return av;
}
const initial = () => (state.email || "?").trim().charAt(0).toUpperCase();

function button(label, cls) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "msp-auth__btn" + (cls ? " " + cls : "");
  b.textContent = label;
  return b;
}

function render() {
  const el = mount();
  el.textContent = "";
  el.hidden = false;

  if (state.status === "loading") { el.hidden = true; return; }

  if (state.status === "off" || state.status === "error") {
    const note = document.createElement("span");
    note.style.opacity = ".7";
    note.textContent = state.status === "off"
      ? "Progression : cet appareil (synchro non configurée)"
      : "Synchronisation indisponible";
    el.appendChild(note);
    return;
  }

  if (state.status === "out") {
    const b = button("Se connecter avec Google");
    b.addEventListener("click", () => state.signIn && state.signIn());
    el.appendChild(b);
    return;
  }

  /* connecté : avatar + adresse, et un petit menu */
  const b = button("", "msp-auth__btn--in");
  b.appendChild(avatar());
  const who = document.createElement("span");
  who.className = "msp-auth__who";
  who.textContent = state.email || "Mon compte";
  b.appendChild(who);
  b.setAttribute("aria-expanded", "false");
  el.appendChild(b);

  let menu = null;
  const close = () => { if (menu) { menu.remove(); menu = null; b.setAttribute("aria-expanded", "false"); } };
  b.addEventListener("click", e => {
    e.stopPropagation();
    if (menu) return close();
    menu = document.createElement("div");
    menu.className = "msp-auth__menu";
    const p = document.createElement("p");
    p.textContent = "Connecté comme " + (state.email || "") +
      " · la progression suit ce compte sur tous vos appareils.";
    menu.appendChild(p);
    const out = button("Se déconnecter");
    out.addEventListener("click", () => state.signOut && state.signOut());
    menu.appendChild(out);
    menu.addEventListener("click", ev => ev.stopPropagation());
    el.appendChild(menu);
    b.setAttribute("aria-expanded", "true");
  });
  document.addEventListener("click", close);
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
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
  state.photo = user.photoURL || null;
  render();

  /* Où va la progression.

     Le moteur écrit `progress/<module>`, sans préfixe de semaine, parce qu'il a
     été pensé pour une page = une semaine. Ici trois semaines partagent une même
     base et numérotent toutes leurs modules m1…m10 : rangées à plat, elles
     s'écraseraient l'une l'autre. On les sépare donc par leur `storageKey`, qui
     les distingue déjà en local :

         users/<uid>/weeks/<semaine>/progress/<module>

     L'état d'un module part sérialisé dans un seul champ `json` : Firestore
     refuse les tableaux de tableaux, et l'état des modules en contient. Seul
     `updatedAt` reste un champ à part, puisque c'est lui que le moteur compare
     pour fusionner. Un document écrit autrement (champs à plat) reste lisible. */
  const weekId =
    (window.MSP && window.MSP.COURSE && window.MSP.COURSE.storageKey) ||
    location.pathname.replace(/\.html?$/i, "").replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") ||
    "default";
  const base = ["users", user.uid, "weeks", weekId];

  const enc = v => ({ updatedAt: Number(v && v.updatedAt) || 0, json: JSON.stringify(v == null ? null : v) });
  const dec = d => {
    if (!d) return null;
    if (typeof d.json !== "string") return d;
    try { return JSON.parse(d.json); } catch (e) { return null; }
  };

  /* Écritures en attente : une coupure réseau ne doit pas perdre un module en
     silence. On garde les ratées sur l'appareil et on les rejoue au retour. */
  const PKEY = "msp_sync_pending_v1";
  const pending = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch (e) { return {}; } };
  const setPending = o => { try { localStorage.setItem(PKEY, JSON.stringify(o)); } catch (e) {} };

  async function put(name, id, value) {
    const ref = store.doc(fs, ...base, name, id);
    const body = enc(value);
    try {
      await store.setDoc(ref, body);
      const q = pending(); if (q[weekId + "|" + name + "/" + id]) { delete q[weekId + "|" + name + "/" + id]; setPending(q); }
    } catch (e) {
      const q = pending();
      q[weekId + "|" + name + "/" + id] = { week: weekId, name, id, body, at: Date.now() };
      setPending(q);
      throw e;                                   // le moteur affiche « sur cet appareil »
    }
  }

  async function retry() {
    const q = pending();
    const mine = Object.entries(q).filter(([, v]) => v && v.week === weekId);
    if (!mine.length) return;
    for (const [k, v] of mine) {
      try { await store.setDoc(store.doc(fs, "users", user.uid, "weeks", v.week, v.name, v.id), v.body); delete q[k]; }
      catch (e) { /* on retentera */ }
    }
    setPending(q);
  }
  retry();
  window.addEventListener("online", retry);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) retry(); });

  /* Lecture seule, pour sync/diagnostic.html. */
  window.__mspDb = {
    uid: user.uid, email: state.email, week: weekId,
    readWeek: async id => {
      const snap = await store.getDocs(store.collection(fs, "users", user.uid, "weeks", id, "progress"));
      return snap.docs.map(d => ({ id: d.id, raw: d.data(), state: dec(d.data()) }));
    },
    readLegacy: async () => {                    // l'ancien espace à plat, avant séparation
      const snap = await store.getDocs(store.collection(fs, "users", user.uid, "progress"));
      return snap.docs.map(d => ({ id: d.id, raw: d.data(), state: dec(d.data()) }));
    },
    /* Efface l'ancien espace à plat, et lui seul : le chemin est écrit en dur,
       il ne peut pas désigner users/<uid>/weeks/... Relit avant d'effacer, et
       rend la liste de ce qui est parti. */
    deleteLegacy: async () => {
      const snap = await store.getDocs(store.collection(fs, "users", user.uid, "progress"));
      const gone = [];
      for (const d of snap.docs) {
        await store.deleteDoc(store.doc(fs, "users", user.uid, "progress", d.id));
        gone.push(d.id);
      }
      return gone;
    },
    pending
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
      return {
        get: async () => {
          const snap = await store.getDoc(store.doc(fs, ...base, name, id));
          return { exists: snap.exists(), id: snap.id, data: () => dec(snap.data()) };
        },
        set: v => put(name, id, v),
        delete: () => store.deleteDoc(store.doc(fs, ...base, name, id))
      };
    }
  });
}
