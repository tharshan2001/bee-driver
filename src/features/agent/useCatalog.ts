import { useCallback, useEffect, useRef, useState } from 'react';
import { cacheData, getCachedData } from '../../core/storage/storage';
import { fetchCategories, fetchProductPage, type Product } from './api';

type Filter = Parameters<typeof fetchProductPage>[1];

/** The catalogue for one chip and search, loaded a page at a time as it is scrolled. */
export function useProducts({ category, offers, search }: Filter, version: number) {
  const [products, setProducts] = useState<Product[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  // Which list is being filled; an answer for an earlier one is thrown away.
  const list = useRef(0);
  const next = useRef(0);
  const busy = useRef(false);
  const plain = !category && !offers && !search;

  const load = useCallback(async (from: number, mine: number) => {
    busy.current = true;
    setError(null);
    try {
      let page = from;
      let result = await fetchProductPage(page, { category, offers, search });
      // A page of nothing but unsellable products would leave the list stuck.
      while (result.products.length === 0 && result.hasMore) {
        result = await fetchProductPage(++page, { category, offers, search });
      }
      if (mine !== list.current) return;
      next.current = page + 1;
      setHasMore(result.hasMore);
      setStale(false);
      setProducts((prev) => {
        if (from === 0) return result.products;
        // A product added meanwhile pushes one onto the next page again.
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...result.products.filter((p) => !seen.has(p.id))];
      });
      if (from === 0 && plain) cacheData('agent-products', result.products);
    } catch (err: any) {
      const cached = from === 0 && plain ? await getCachedData<Product[]>('agent-products') : null;
      if (mine !== list.current) return;
      if (cached) { setProducts(cached); setHasMore(false); setStale(true); }
      else setError(err?.response?.data?.message || 'Could not load the products');
    } finally {
      if (mine === list.current) { busy.current = false; setLoading(false); setMore(false); }
    }
  }, [category, offers, search, plain]);

  const refresh = useCallback(() => load(0, ++list.current), [load]);

  useEffect(() => {
    const mine = ++list.current;
    busy.current = true;
    setProducts([]);
    setHasMore(false);
    setStale(false);
    setError(null);
    setLoading(true);
    setMore(false);
    // Waits for a pause in typing before asking.
    const timer = setTimeout(() => load(0, mine), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search, version]);

  const loadMore = useCallback(() => {
    if (busy.current || !hasMore) return;
    setMore(true);
    load(next.current, list.current);
  }, [hasMore, load]);

  return { products, loading, error, stale, more, loadMore, refresh };
}

/** The names for the chips: categories with something to sell, and whether anything is on offer. */
export function useCategories(version: number) {
  const [categories, setCategories] = useState<string[]>([]);
  const [hasOffers, setHasOffers] = useState(false);

  useEffect(() => {
    fetchCategories().then((all) => {
      const names = all.filter((c) => c.productCount !== 0).map((c) => c.name);
      setCategories(names);
      cacheData('agent-categories', names);
    }).catch(() => getCachedData<string[]>('agent-categories').then((saved) => { if (saved) setCategories(saved); }));
    fetchProductPage(0, { offers: true }).then((r) => setHasOffers(r.products.length > 0)).catch(() => {});
  }, [version]);

  return { categories, hasOffers };
}

const LONGEST = 12;
/** "Spices & Seasonings" is Spices; if that is still too long, its first word. */
function cut(name: string) {
  const part = name.split(/\s*(?:&|,|\/|\(|\band\b)\s*/i)[0].trim() || name;
  return part.length <= LONGEST ? part : part.split(/\s+/)[0];
}

/** A chip-sized name for a category. */
export function shortName(name: string, all: string[]) {
  if (name.length <= LONGEST) return name;
  let short = cut(name);
  // Two categories must not end up under one word.
  if (all.some((other) => other !== name && cut(other) === short)) short = name;
  return short.length <= LONGEST ? short : `${short.slice(0, LONGEST - 1).trim()}…`;
}
