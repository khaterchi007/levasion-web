# levasion-web

Site client de **L'Évasion** : menu cliquable + commande depuis la table (React 19 + Vite, servi par nginx).

## Comment ça marche

Chaque QR code posé sur une table ouvre :

```
https://levasion-bar.com/t/<numéro>?k=<clé>
```

- `<numéro>` : la table, affichée en haut de page et envoyée avec la commande ;
- `<clé>` : signature de la table (générée par `levasion-deploy/scripts/generate-qr.mjs`), vérifiée par l'API.

Le client parcourt le menu, ajoute des articles (+/−, précisions par article, mot pour le serveur), envoie,
puis suit l'état de sa commande (*Reçue → En préparation → Servie*). Le panier survit à un rechargement.
Sans QR code (`https://levasion-bar.com/`), le menu reste consultable mais la commande est désactivée.

## Développement

```bash
npm install
npm run dev          # http://localhost:5173/t/1  (l'API locale doit tourner sur :3000 avec ALLOW_UNSIGNED_TABLES=1)
npm run build
```

`/api` est proxifié vers `localhost:3000` en dev ; en production Caddy route `/api` et `/socket.io` vers l'API
sur le même domaine (pas de CORS). Pour une API sur un autre domaine : `VITE_API_URL=https://api.exemple.com npm run build`.

## Image Docker

`ghcr.io/<owner>/levasion-web` (nginx non-root, port 8080), construite et publiée par `.github/workflows/ci.yml`
à chaque push sur `main` (tags `latest`, `sha-xxxxxxx`) et sur les tags `v*`.
