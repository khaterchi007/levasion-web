#!/bin/sh
# Exécuté par l'image nginx au démarrage : écrit config.js à partir des variables d'environnement.
#   API_URL=https://api.levasion-bar.com  → le site appelle l'API directement à cette adresse
#   API_URL vide ou absent               → même domaine (/api routé par le reverse proxy)
set -eu
api_url=$(printf '%s' "${API_URL:-}" | sed 's#/*$##; s#[\\"]##g')
printf 'window.__LEVASION_CONFIG__ = { apiUrl: "%s" };\n' "$api_url" > /usr/share/nginx/html/config.js
echo "levasion-web: API_URL=${api_url:-<même domaine>}"
