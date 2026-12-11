import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { api, ApiError, euros, type Category, type MenuItem, type Order, type OrderStatus } from './api';
import { load, readTable, save } from './storage';

type Cart = Record<string, { qty: number; note: string }>;
type PlacedOrder = { id: string; token: string; createdAt: string };
type View = 'menu' | 'cart' | 'orders';

// « paid » n'est jamais affiché : une commande payée disparaît de la liste du client
const STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'Envoyée — en attente du serveur',
  accepted: 'Acceptée — en préparation',
  served: 'Servie',
  paid: 'Payée',
  cancelled: 'Annulée',
};

type TableInfo = { table: number; key: string };

/**
 * Trois entrées :
 *  - /t/<n>?k=<clé>  (QR code de la table) → menu + commande ;
 *  - /menu           → menu consultable sans commande (depuis chez soi) ;
 *  - /                → page d'accueil (logo, présentation, lien vers le menu).
 * Les commandes sont réservées au QR code : l'API refuse toute commande sans clé de table valide.
 */
export default function App() {
  const tableInfo = useMemo(readTable, []);
  if (tableInfo) return <OrderApp tableInfo={tableInfo} />;
  return /^\/menu\/?$/.test(window.location.pathname) ? <BrowseMenu /> : <Home />;
}

const LOGO = '/logo.svg'; // à remplacer par le logo du bar (public/)

function Brand() {
  return (
    <a className="brand" href="/">
      <span className="brand-name">L'Évasion</span>
      <span className="brand-sub">bar à chicha</span>
    </a>
  );
}

function Home() {
  useEffect(() => {
    document.title = "L'Évasion — Bar à chicha";
  }, []);
  return (
    <div className="home">
      <img className="home-logo" src={LOGO} alt="" />
      <h1 className="brand-name home-name">L'Évasion</h1>
      <p className="brand-sub">bar à chicha</p>

      {/* Contenu de l'ancienne page d'accueil à intégrer ici (présentation, horaires, adresse, réseaux…) */}
      <section className="home-content" />

      <a className="primary home-cta" href="/menu">
        Voir le menu
      </a>
    </div>
  );
}

/** Menu à jour (même API que la commande), sans boutons + ni panier. */
function BrowseMenu() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<string | null>(null);

  useEffect(() => {
    api.menu().then(setCategories, (e: Error) => setError(e.message));
  }, []);

  return (
    <div className="app">
      <header className="top">
        <Brand />
      </header>
      <p className="banner">Pour commander, scannez le QR code posé sur votre table.</p>
      <MenuView
        categories={categories}
        error={error}
        cart={{}}
        canOrder={false}
        activeCat={activeCat}
        setActiveCat={setActiveCat}
        setQty={() => {}}
      />
      <p className="foot">
        <a className="back" href="/">
          ← Accueil
        </a>
      </p>
    </div>
  );
}

function OrderApp({ tableInfo }: { tableInfo: TableInfo }) {
  const table = tableInfo.table;
  const cartKey = `cart:${table}`;
  const ordersKey = `orders:${table}`;

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [tableValid, setTableValid] = useState<boolean | null>(null);
  const [cart, setCart] = useState<Cart>(() => load(cartKey, {}));
  const [placed, setPlaced] = useState<PlacedOrder[]>(() => load(ordersKey, []));
  const [view, setView] = useState<View>('menu');
  const [activeCat, setActiveCat] = useState<string | null>(null);

  useEffect(() => {
    api.menu().then(setCategories, (e: Error) => setMenuError(e.message));
    api.checkTable(tableInfo.table, tableInfo.key).then(setTableValid, () => setTableValid(false));
  }, [tableInfo]);

  useEffect(() => save(cartKey, cart), [cart, cartKey]);
  useEffect(() => save(ordersKey, placed), [placed, ordersKey]);
  const orders = useTrackedOrders(placed, setPlaced, view === 'orders');

  const items = useMemo(() => new Map(categories?.flatMap((c) => c.items.map((i) => [i.id, i] as const))), [categories]);

  // Retire du panier les articles qui ne sont plus au menu
  useEffect(() => {
    if (!categories) return;
    setCart((c) => Object.fromEntries(Object.entries(c).filter(([id]) => items.has(id))));
  }, [categories, items]);

  const canOrder = tableValid === true;
  const count = Object.values(cart).reduce((s, l) => s + l.qty, 0);
  const total = Object.entries(cart).reduce((s, [id, l]) => s + (items.get(id)?.priceCents ?? 0) * l.qty, 0);

  const setQty = (id: string, qty: number) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[id];
      else next[id] = { qty: Math.min(qty, 20), note: c[id]?.note ?? '' };
      return next;
    });

  return (
    <div className="app">
      <header className="top">
        <Brand />
        <span className={`table-chip ${tableValid === false ? 'bad' : ''}`}>Table {table}</span>
      </header>

      {tableValid === false && (
        <p className="banner warn">Ce QR code n'est pas valide. Rescannez celui posé sur votre table ou appelez un serveur.</p>
      )}
      {placed.length > 0 && view === 'menu' && (
        <button className="banner link" onClick={() => setView('orders')}>
          Suivre mes commandes ({placed.length}) →
        </button>
      )}

      {view === 'menu' && (
        <MenuView
          categories={categories}
          error={menuError}
          cart={cart}
          canOrder={canOrder}
          activeCat={activeCat}
          setActiveCat={setActiveCat}
          setQty={setQty}
        />
      )}

      {view === 'cart' && (
        <CartView
          cart={cart}
          items={items}
          total={total}
          setQty={setQty}
          setNote={(id, note) => setCart((c) => ({ ...c, [id]: { ...c[id], note } }))}
          onBack={() => setView('menu')}
          onPlaced={(o) => {
            setPlaced((p) => [o, ...p].slice(0, 10));
            setCart({});
            setView('orders');
          }}
          table={tableInfo.table}
          tableKey={tableInfo.key}
        />
      )}

      {view === 'orders' && <OrdersView placed={placed} orders={orders} onBack={() => setView('menu')} />}

      {view === 'menu' && canOrder && count > 0 && (
        <button className="cart-bar" onClick={() => setView('cart')}>
          <span className="cart-count">{count}</span>
          <span>Voir ma commande</span>
          <span className="cart-total">{euros(total)}</span>
        </button>
      )}
    </div>
  );
}

function MenuView(props: {
  categories: Category[] | null;
  error: string | null;
  cart: Cart;
  canOrder: boolean;
  activeCat: string | null;
  setActiveCat: (id: string) => void;
  setQty: (id: string, qty: number) => void;
}) {
  const { categories, error, cart, canOrder, setQty } = props;
  const sections = useRef<Record<string, HTMLElement | null>>({});

  if (error) return <p className="empty">Impossible de charger le menu : {error}</p>;
  if (!categories) return <p className="empty">Chargement du menu…</p>;

  const goTo = (id: string) => {
    props.setActiveCat(id);
    sections.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <nav className="cats">
        {categories.map((c) => (
          <button key={c.id} className={props.activeCat === c.id ? 'on' : ''} onClick={() => goTo(c.id)}>
            {c.name}
          </button>
        ))}
      </nav>
      <main className="menu">
        {categories.map((c) => (
          <section key={c.id} ref={(el) => void (sections.current[c.id] = el)} className="cat">
            <h2>{c.name}</h2>
            {c.items.length === 0 && <p className="muted">Rien de disponible pour le moment.</p>}
            {c.items.map((item) => (
              <ItemRow key={item.id} item={item} qty={cart[item.id]?.qty ?? 0} canOrder={canOrder} setQty={setQty} />
            ))}
          </section>
        ))}
        <p className="muted foot">Prix TTC. Le règlement se fait auprès de votre serveur.</p>
      </main>
    </>
  );
}

function ItemRow({
  item,
  qty,
  canOrder,
  setQty,
}: {
  item: MenuItem;
  qty: number;
  canOrder: boolean;
  setQty: (id: string, qty: number) => void;
}) {
  return (
    <article className={`item ${qty ? 'in-cart' : ''}`}>
      <div className="item-main">
        <h3>{item.name}</h3>
        {item.description && <p>{item.description}</p>}
        <span className="price">{euros(item.priceCents)}</span>
      </div>
      {canOrder &&
        (qty === 0 ? (
          <button className="add" aria-label={`Ajouter ${item.name}`} onClick={() => setQty(item.id, 1)}>
            +
          </button>
        ) : (
          <Stepper qty={qty} onChange={(q) => setQty(item.id, q)} label={item.name} />
        ))}
    </article>
  );
}

function Stepper({ qty, onChange, label }: { qty: number; onChange: (q: number) => void; label: string }) {
  return (
    <div className="stepper">
      <button aria-label={`Retirer un ${label}`} onClick={() => onChange(qty - 1)}>
        −
      </button>
      <span>{qty}</span>
      <button aria-label={`Ajouter un ${label}`} onClick={() => onChange(qty + 1)}>
        +
      </button>
    </div>
  );
}

function CartView(props: {
  cart: Cart;
  items: Map<string, MenuItem>;
  total: number;
  table: number;
  tableKey: string;
  setQty: (id: string, qty: number) => void;
  setNote: (id: string, note: string) => void;
  onBack: () => void;
  onPlaced: (o: PlacedOrder) => void;
}) {
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entries = Object.entries(props.cart).filter(([id]) => props.items.has(id));

  const submit = async () => {
    setSending(true);
    setError(null);
    try {
      const r = await api.placeOrder({
        table: props.table,
        key: props.tableKey,
        note: note.trim() || undefined,
        lines: entries.map(([itemId, l]) => ({ itemId, qty: l.qty, note: l.note.trim() || undefined })),
      });
      props.onPlaced({ id: r.id, token: r.token, createdAt: new Date().toISOString() });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="panel">
      <button className="back" onClick={props.onBack}>
        ← Retour au menu
      </button>
      <h2>Ma commande — Table {props.table}</h2>
      {entries.length === 0 && <p className="muted">Votre commande est vide.</p>}
      {entries.map(([id, l]) => {
        const item = props.items.get(id)!;
        return (
          <div key={id} className="line">
            <div className="line-head">
              <strong>{item.name}</strong>
              <span>{euros(item.priceCents * l.qty)}</span>
            </div>
            <div className="line-tools">
              <Stepper qty={l.qty} onChange={(q) => props.setQty(id, q)} label={item.name} />
              <input
                placeholder="Précision (parfum, glaçons…)"
                maxLength={200}
                value={l.note}
                onChange={(e) => props.setNote(id, e.target.value)}
              />
            </div>
          </div>
        );
      })}
      {entries.length > 0 && (
        <>
          <textarea placeholder="Un mot pour le serveur ?" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="total">
            <span>Total</span>
            <strong>{euros(props.total)}</strong>
          </div>
          {error && <p className="banner warn">{error}</p>}
          <button className="primary" disabled={sending} onClick={submit}>
            {sending ? 'Envoi…' : 'Envoyer la commande'}
          </button>
          <p className="muted center">Un serveur vous l'apportera. Paiement auprès du serveur.</p>
        </>
      )}
    </main>
  );
}

/**
 * Suit l'état des commandes passées depuis ce téléphone (toutes les 5 s sur l'écran de suivi, 20 s sinon).
 * Une commande payée (ou inconnue) renvoie 404 : elle est retirée de la liste — fin de la visite,
 * la table peut accueillir un autre client.
 */
function useTrackedOrders(
  placed: PlacedOrder[],
  setPlaced: Dispatch<SetStateAction<PlacedOrder[]>>,
  fast: boolean,
) {
  const [orders, setOrders] = useState<Record<string, Order>>({});

  useEffect(() => {
    if (placed.length === 0) return;
    let alive = true;
    const refresh = () =>
      placed.forEach((p) =>
        api.order(p.id, p.token).then(
          (o) => {
            if (!alive) return;
            if (o.status === 'paid') setPlaced((list) => list.filter((x) => x.id !== p.id));
            else setOrders((s) => ({ ...s, [p.id]: o }));
          },
          (e) => {
            if (alive && e instanceof ApiError && e.status === 404)
              setPlaced((list) => list.filter((x) => x.id !== p.id));
          },
        ),
      );
    refresh();
    const t = setInterval(refresh, fast ? 5000 : 20000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [placed, setPlaced, fast]);

  return orders;
}

function OrdersView({
  placed,
  orders,
  onBack,
}: {
  placed: PlacedOrder[];
  orders: Record<string, Order>;
  onBack: () => void;
}) {
  return (
    <main className="panel">
      <button className="back" onClick={onBack}>
        ← Retour au menu
      </button>
      <h2>Mes commandes</h2>
      {placed.length === 0 && <p className="empty">Aucune commande en cours. Merci de votre visite !</p>}
      {placed.map((p) => {
        const o = orders[p.id];
        return (
          <div key={p.id} className={`order ${o?.status ?? ''}`}>
            <div className="line-head">
              <span>{new Date(p.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="status">{o ? STATUS_LABEL[o.status] : '…'}</span>
            </div>
            {o && (
              <ul>
                {o.lines.map((l, i) => (
                  <li key={i}>
                    {l.qty} × {l.name}
                    {l.note && <em> — {l.note}</em>}
                  </li>
                ))}
              </ul>
            )}
            {o && <div className="muted">Total {euros(o.totalCents)}</div>}
          </div>
        );
      })}
    </main>
  );
}
