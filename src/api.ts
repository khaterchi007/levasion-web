export type MenuItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  available: boolean;
};
export type Category = { id: string; name: string; items: MenuItem[] };
export type OrderStatus = 'new' | 'preparing' | 'served' | 'cancelled';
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

// Même domaine par défaut (Caddy route /api vers l'API). Surchargable au build : VITE_API_URL.
const BASE = import.meta.env.VITE_API_URL ?? '';

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Erreur ${res.status}`);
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
