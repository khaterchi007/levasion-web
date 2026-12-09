// Accès localStorage tolérant (navigation privée, stockage bloqué…)
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/**
 * Lit la table depuis l'URL du QR code : https://levasion-bar.com/t/12?k=XXXX
 * (accepte aussi ?table=12&k=XXXX). Mémorisée pour survivre à un rechargement.
 */
export function readTable(): { table: number; key: string } | null {
  const url = new URL(window.location.href);
  const fromPath = url.pathname.match(/^\/t\/(\d+)\/?$/)?.[1];
  const raw = fromPath ?? url.searchParams.get('table');
  const key = url.searchParams.get('k') ?? '';
  if (raw) {
    const t = { table: Number(raw), key };
    try {
      sessionStorage.setItem('table', JSON.stringify(t));
    } catch {
      /* ignore */
    }
    return t;
  }
  try {
    const saved = sessionStorage.getItem('table');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}
