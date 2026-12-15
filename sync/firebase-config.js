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

   Tant que la valeur est `null`, le site fonctionne normalement mais sans
   synchronisation : chaque appareil garde sa progression en local. */

export const firebaseConfig = null;
