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
 * (accepte aussi ?table=12&k=XXXX). Uniquement depuis l'URL : /menu et / restent toujours
 * en consultation, même dans un onglet qui a scanné un QR code auparavant.
 */
export function readTable(): { table: number; key: string } | null {
  const url = new URL(window.location.href);
  const raw = url.pathname.match(/^\/t\/(\d+)\/?$/)?.[1] ?? url.searchParams.get('table');
  return raw ? { table: Number(raw), key: url.searchParams.get('k') ?? '' } : null;
}
