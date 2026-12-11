export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  available: boolean;
};
export type Category = { id: string; name: string; items: MenuItem[] };
export type OrderStatus = 'new' | 'accepted' | 'served' | 'paid' | 'cancelled';
export type OrderLine = { itemId: string; name: string; unitPriceCents: number; qty: number; note: string };
export type Order = {
  id: string;
  table: number;
  status: OrderStatus;
  note: string;
  totalCents: number;
  createdAt: string;
  lines: OrderLine[];
};

declare global {
  interface Window {
    __LEVASION_CONFIG__?: { apiUrl?: string };
  }
}

/**
 * Adresse de l'API, par ordre de priorité :
 *  1. config.js (API_URL du conteneur, lu au démarrage — aucune reconstruction d'image) ;
 *  2. VITE_API_URL (au build ou en dev) ;
 *  3. vide = même domaine : /api routé par le reverse proxy (Caddy) ou par le proxy Vite en dev.
 */
const BASE = (window.__LEVASION_CONFIG__?.apiUrl || import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Erreur ${res.status}`, res.status);
  return body as T;
}

export const api = {
  menu: () => call<{ categories: Category[] }>('/api/menu').then((r) => r.categories),
  checkTable: (table: number, key: string) =>
    call<{ valid: boolean }>(`/api/tables/${table}/check?k=${encodeURIComponent(key)}`).then((r) => r.valid),
  placeOrder: (payload: {
    table: number;
    key: string;
    note?: string;
    lines: { itemId: string; qty: number; note?: string }[];
  }) =>
    call<{ id: string; token: string; status: OrderStatus; totalCents: number }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  order: (id: string, token: string) => call<Order>(`/api/orders/${id}?t=${encodeURIComponent(token)}`),
};

export const euros = (cents: number) =>
  (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
