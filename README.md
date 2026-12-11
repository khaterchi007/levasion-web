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

## Pages

| Adresse | Page | Commande possible ? |
|---|---|---|
| `/` | Accueil : logo + présentation + bouton « Voir le menu » | — |
| `/menu` | Menu à jour (prix, disponibilités), sans boutons + ni panier | Non |
| `/t/<n>?k=<clé>` | Menu de la table (QR code) | Oui, si la clé est valide |

Les commandes sont réservées aux personnes sur place (QR code) ; l'API refuse aussi toute commande sans clé valide.
Le logo est `public/logo.svg` (provisoire, à remplacer) ; le contenu de l'ancienne page d'accueil
s'intègre dans le composant `Home` de `src/App.tsx` (bloc `home-content`).

## Développement

```bash
npm install
npm run dev          # http://localhost:5173/t/1  (l'API locale doit tourner sur :3000 avec ALLOW_UNSIGNED_TABLES=1)
npm run build
```

## Adresse de l'API

Par ordre de priorité :

1. **`API_URL` du conteneur** (lue au démarrage, écrite dans `/config.js`) — aucune reconstruction d'image :
   `docker run -e API_URL=https://api.levasion-bar.com ghcr.io/<owner>/levasion-web`
2. **`VITE_API_URL`** au build ou en dev (`VITE_API_URL=http://localhost:3000 npm run dev`)
3. **Vide (défaut)** : même domaine, `/api` est routé par Caddy en production, par le proxy Vite en dev.

L'URL est appelée **par le navigateur du client** : elle doit être joignable depuis internet
(pas un nom interne Docker comme `http://api:3000`). Si elle est sur un autre domaine que le site,
ajoutez l'origine du site dans `CORS_ORIGINS` côté API.

## Image Docker

`ghcr.io/<owner>/levasion-web` (nginx non-root, port 8080), construite et publiée par `.github/workflows/ci.yml`
à chaque push sur `main` (tags `latest`, `sha-xxxxxxx`) et sur les tags `v*`.
