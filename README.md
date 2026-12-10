# secret-santa (frontend)

Interface de `https://santa.limperiam.com` : Vue 3 + Vite, servie par nginx.
Le backend (`backend/secret_santa_rs`) est une autre stack Komodo sur le même
domaine : Traefik envoie `/api` et `/auth/` au backend et tout le reste ici.
Même origine pour le navigateur : le cookie de session suit tout seul, pas de
CORS.

## Connexion

La connexion (OpenID Connect) est tenue par le backend ; le front ne connaît
que deux adresses, sur sa propre origine :

- `GET /auth/login?next=<chemin>` : c'est là que part le navigateur quand
  l'API répond 401 (`src/api/client.ts`), avec le chemin de la page en cours ;
- `POST /auth/logout` : le bouton « Se déconnecter » est un vrai formulaire
  (`SignOutForm.vue`), car la réponse est une redirection vers le fournisseur
  d'identité, que le navigateur doit suivre.

`security-headers.conf` ne pose pas de `Content-Security-Policy`. Si une CSP
est ajoutée un jour, sa directive `form-action` devra autoriser, en plus de
`'self'`, l'origine du fournisseur d'identité : les navigateurs l'appliquent
aussi aux redirections qui suivent l'envoi du formulaire de déconnexion.

## Développement

1. Lancer le backend en mode développement (voir son README), avec
   `APP_URL=http://localhost:5173`.
2. Ici :

```bash
npm install
npm run dev      # http://localhost:5173, /api et /auth/ proxifiés vers localhost:8080
npm test
npm run build    # vérifie aussi les types (vue-tsc)
```

TypeScript est volontairement épinglé à `^5.6.3` : TypeScript 7 casse `vue-tsc`.

## Déploiement

Stack Komodo `secret_santa_frontend` sur ce dépôt (`compose.yaml`), aucune
variable obligatoire (`SANTA_HOST` pour un autre domaine). Déployer après le
backend. Le routeur Traefik du frontend a la priorité 1, celui du backend 100.
Tant que le routeur du backend manque (redéploiement), nginx répond lui-même
503 sur `/api/` et `/auth/` plutôt que de servir l'application à leur place.
