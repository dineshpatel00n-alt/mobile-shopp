import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type {
  DailyExpense, InventoryItem, RepairJob, SalesTransaction, StockPurchase, UdhaariEntry,
} from '@/lib/types';

export function useInventory(storeId: string | null) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    const { data, error: e } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: true });
    if (e) setError(e.message);
    else {
      setItems(data ?? []);
      setError(null);
    }
    setLoading(false);
  }, [storeId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, loading, error, refresh };
}

export function useDashboardData(storeId: string | null) {
  const [sales, setSales] = useState<SalesTransaction[]>([]);
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [purchases, setPurchases] = useState<StockPurchase[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    const since = new Date();
    since.setDate(since.getDate() - 13);
    const sinceStr = since.toISOString().slice(0, 10);

    const [s, x, p] = await Promise.all([
      supabase.from('sales_transactions').select('*').eq('store_id', storeId).gte('sale_date', sinceStr),
      supabase.from('daily_expenses').select('*').eq('store_id', storeId).gte('expense_date', sinceStr),
      supabase.from('stock_purchases').select('*').eq('store_id', storeId).gte('purchase_date', sinceStr),
    ]);
    setSales(s.data ?? []);
    setExpenses(x.data ?? []);
    setPurchases(p.data ?? []);
    setLoading(false);
  }, [storeId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { sales, expenses, purchases, loading, refresh };
}

export function useRepairs(storeId: string | null) {
  const [jobs, setJobs] = useState<RepairJob[]>([]);
  const refreshJobs = useCallback(async () => {
    if (!storeId) return;
    const { data } = await supabase
      .from('repair_jobs')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false });
    setJobs(data ?? []);
  }, [storeId]);
  useEffect(() => {
    refreshJobs();
  }, [refreshJobs]);
  return { jobs, refreshJobs };
}

export function useUdhaari(storeId: string | null) {
  const [entries, setEntries] = useState<UdhaariEntry[]>([]);
  const refreshU = useCallback(async () => {
    if (!storeId) return;
    const { data } = await supabase
      .from('udhaari_ledger')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false });
    setEntries(data ?? []);
  }, [storeId]);
  useEffect(() => {
    refreshU();
  }, [refreshU]);
  return { entries, refreshU };
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isDeadStock(lastSoldAt: string | null): boolean {
  if (!lastSoldAt) return true;
  const diff = Date.now() - new Date(lastSoldAt).getTime();
  return diff > 45 * 24 * 60 * 60 * 1000;
}
