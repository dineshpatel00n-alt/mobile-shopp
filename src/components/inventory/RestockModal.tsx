import { useEffect, useState } from 'react';
import { PackagePlus, AlertTriangle } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useUI } from '@/context/UIContext';
import { formatINR } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { InventoryItem } from '@/lib/types';

interface RestockModalProps {
  item: InventoryItem | null;
  storeId: string | null;
  userId: string | null;
  onClose: () => void;
  onDone: (msg: string) => void;
}

export function RestockModal({ item, storeId, userId, onClose, onDone }: RestockModalProps) {
  const { t } = useUI();
  const [qty, setQty] = useState(10);
  const [unitCost, setUnitCost] = useState(0);
  const [mode, setMode] = useState<'cash' | 'online' | 'credit'>('cash');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (item) {
      setQty(10);
      setUnitCost(item.purchase_price);
      setMode('cash');
    }
  }, [item]);

  if (!item || !storeId) return null;
  const total = qty * unitCost;
  const priceChanged = unitCost !== item.purchase_price;

  const submit = async () => {
    setBusy(true);
    const today = new Date().toISOString().slice(0, 10);
    const updates: Record<string, unknown> = { stock_qty: item.stock_qty + qty, purchase_price: unitCost };
    if (priceChanged) updates.last_purchase_price = item.purchase_price;

    const [invRes, purRes] = await Promise.all([
      supabase.from('inventory_items').update(updates).eq('id', item.id),
      supabase.from('stock_purchases').insert({
        store_id: storeId,
        item_id: item.id,
        qty_added: qty,
        unit_cost: unitCost,
        total_cost: total,
        payment_mode: mode,
        supplier_name: item.supplier_name,
        purchase_date: today,
        created_by: userId,
      }),
    ]);
    setBusy(false);
    const err = invRes.error || purRes.error;
    if (!err) {
      onDone(t('stock_added_ok') + ' · ' + formatINR(total));
      onClose();
    }
  };

  return (
    <GlassModal open={!!item} onClose={onClose} title={`${t('restock')} — ${item.item_name}`}>
      <div className="space-y-4">
        {priceChanged && (
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium"
            style={{ color: 'var(--warn)', background: 'color-mix(in srgb, var(--warn) 12%, transparent)' }}>
            <AlertTriangle size={14} />
            {t('price_alert')} {t('last_purchase')}: {formatINR(item.purchase_price)}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('qty')}</span>
            <input className="input-base mt-1" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('purchase_price')}</span>
            <input className="input-base mt-1" type="number" value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value) || 0)} />
          </label>
        </div>
        <div>
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Payment</span>
          <div className="grid grid-cols-3 gap-2 mt-1">
            {(['cash', 'online', 'credit'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="py-2 rounded-xl border text-xs font-semibold capitalize transition-all"
                style={{
                  borderColor: mode === m ? 'var(--primary)' : 'var(--border)',
                  background: mode === m ? 'color-mix(in srgb, var(--primary) 12%, transparent)' : 'transparent',
                  color: mode === m ? 'var(--primary)' : 'var(--muted)',
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-between text-sm font-bold px-1">
          <span style={{ color: 'var(--muted)' }}>{t('total')}</span>
          <span style={{ color: 'var(--primary)' }}>{formatINR(total)}</span>
        </div>
        <MagneticButton shimmer className="w-full" loading={busy} onClick={submit}>
          <PackagePlus size={16} /> {t('add_stock')} · {t('total')} {formatINR(total)}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}
