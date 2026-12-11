// Configuration d'exécution du site client.
// En production, ce fichier est RÉÉCRIT au démarrage du conteneur à partir de la variable API_URL
// (voir docker-entrypoint.d/40-runtime-config.sh). Vide = même domaine (/api via le reverse proxy).
window.__LEVASION_CONFIG__ = { apiUrl: '' };
