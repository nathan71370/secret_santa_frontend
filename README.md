# secret-santa (frontend)

Interface de `https://santa.limperiam.com` : Vue 3 + Vite, servie par nginx.
Le backend (`backend/secret_santa_rs`) est une autre stack Komodo sur le même
domaine : Traefik envoie `/api` au backend et tout le reste ici. Même origine
pour le navigateur : le cookie SSO suit tout seul, pas de CORS.

## Développement

1. Lancer le backend en mode développement (voir son README), avec
   `PUBLIC_ORIGIN=http://localhost:5173`.
2. Ici :

```bash
npm install
npm run dev      # http://localhost:5173, /api proxifié vers localhost:8080
npm test
npm run build    # vérifie aussi les types (vue-tsc)
```

TypeScript est volontairement épinglé à `^5.6.3` : TypeScript 7 casse `vue-tsc`.

## Déploiement

Stack Komodo `secret_santa_frontend` sur ce dépôt (`compose.yaml`), aucune
variable obligatoire (`SANTA_HOST` pour un autre domaine). Déployer après le
backend. Le routeur Traefik du frontend a la priorité 1, celui du backend 100.
