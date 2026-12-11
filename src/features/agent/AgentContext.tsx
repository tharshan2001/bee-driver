import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import api from '../../core/api/client';
import { onLiveChange } from '../../core/live';
import { cacheData, getCachedData } from '../../core/storage/storage';
import { fetchProduct, type Customer, type Product } from './api';
import { priceOf, stockOf } from './format';

type Cart = Record<string, number>;
type Basket = Record<string, { product: Product; qty: number }>;

interface AgentState {
  /** The products in the cart. */
  products: Product[];
  /** Goes up when stock has changed and the shop should load again. */
  version: number;
  reload: () => void;
  cart: Cart;
  count: number;
  total: number;
  setQty: (product: Product, qty: number) => void;
  clearCart: () => void;
  customer: Customer | null;
  setCustomer: (c: Customer | null) => void;
  unread: number;
  refreshUnread: () => void;
}

const AgentContext = createContext<AgentState | undefined>(undefined);

/** The order being put together, shared by the agent's screens. */
export function AgentProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  // Per account, so another agent signing in on this phone starts empty.
  const cartKey = `agent-basket-${userId}`;
  const [basket, setBasket] = useState<Basket>({});
  const [version, setVersion] = useState(0);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [unread, setUnread] = useState(0);

  const save = useCallback((change: (prev: Basket) => Basket) => {
    setBasket((prev) => {
      const next = change(prev);
      cacheData(cartKey, next);
      return next;
    });
  }, [cartKey]);

  /** Brings prices and stock in the cart up to date, and drops what the office has withdrawn. */
  const refreshCart = useCallback(async (ids: string[]) => {
    const found = await Promise.all(ids.map((id) => fetchProduct(id)
      .then((p) => [id, p.isActive === false || p.notForSelling ? null : p] as const)
      .catch((err) => (err?.response?.status === 404 ? [id, null] as const : undefined))));
    save((prev) => {
      const next = { ...prev };
      for (const entry of found) {
        if (!entry || !next[entry[0]]) continue;
        const [id, product] = entry;
        if (product) next[id] = { ...next[id], product };
        else delete next[id];
      }
      return next;
    });
  }, [save]);

  const refreshUnread = useCallback(() => {
    api.get('/alerts/unread-count').then((res) => setUnread(res.data?.data?.count ?? 0)).catch(() => {});
  }, []);

  const ids = useRef<string[]>([]);
  ids.current = Object.keys(basket);

  const reload = useCallback(() => {
    setVersion((v) => v + 1);
    refreshCart(ids.current);
  }, [refreshCart]);

  useEffect(() => {
    refreshUnread();
    getCachedData<Basket>(cartKey).then((saved) => {
      if (!saved) return;
      setBasket(saved);
      refreshCart(Object.keys(saved));
    }).catch(() => {});
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') { refreshCart(ids.current); refreshUnread(); }
    });
    const live = onLiveChange(refreshUnread);
    return () => { app.remove(); live(); };
  }, [refreshCart, refreshUnread, cartKey]);

  const setQty = useCallback((product: Product, qty: number) => {
    save((prev) => {
      const next = { ...prev };
      const most = stockOf(product);
      const wanted = most === undefined ? qty : Math.min(qty, most);
      if (wanted > 0) next[product.id] = { product, qty: wanted };
      else delete next[product.id];
      return next;
    });
  }, [save]);

  const clearCart = useCallback(() => {
    setCustomer(null);
    save(() => ({}));
  }, [save]);

  const { products, cart, count, total } = useMemo(() => {
    const lines = Object.values(basket);
    return {
      products: lines.map((l) => l.product),
      cart: Object.fromEntries(lines.map((l) => [l.product.id, l.qty])),
      count: lines.reduce((n, l) => n + l.qty, 0),
      total: lines.reduce((n, l) => n + l.qty * priceOf(l.product), 0),
    };
  }, [basket]);

  return (
    <AgentContext.Provider value={{
      products, version, reload, cart, count, total, setQty, clearCart,
      customer, setCustomer, unread, refreshUnread,
    }}>
      {children}
    </AgentContext.Provider>
  );
}

export function useAgent() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error('useAgent must be used within AgentProvider');
  return ctx;
}
