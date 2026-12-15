/* Configuration Firebase du site.

   Remplacer `null` par l'objet de configuration donné par la console Firebase
   (Paramètres du projet → Vos applications → Application Web → SDK setup) :

     export const firebaseConfig = {
       apiKey: "…",
       authDomain: "<projet>.firebaseapp.com",
       projectId: "<projet>",
       appId: "…"
     };

   Ces clés sont publiques par conception : elles identifient le projet, elles
   n'autorisent rien. C'est la connexion Google et les règles Firestore
   (voir firestore.rules) qui protègent les données.

   Avec la valeur `null`, le site fonctionne normalement mais sans
   synchronisation : chaque appareil garde sa progression en local.

   `measurementId` est volontairement absent : le site ne charge pas
   Firebase Analytics. */

export const firebaseConfig = {
  apiKey: "AIzaSyCqTM849-cLwal7-NZXV5zx81zgQ5DqJA0",
  authDomain: "personalstudy-c63bc.firebaseapp.com",
  projectId: "personalstudy-c63bc",
  storageBucket: "personalstudy-c63bc.firebasestorage.app",
  messagingSenderId: "138659181038",
  appId: "1:138659181038:web:a941b3937499088ffbdeff"
};
