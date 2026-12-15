import { useEffect, useState } from 'react';
import { IndianRupee, Banknote, CreditCard, BookOpenText } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useUI } from '@/context/UIContext';
import { formatINR } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { can } from '@/lib/permissions';
import type { InventoryItem, PaymentMode } from '@/lib/types';

interface SellModalProps {
  item: InventoryItem | null;
  storeId: string | null;
  userId: string | null;
  onClose: () => void;
  onDone: (msg: string) => void;
}

export function SellModal({ item, storeId, userId, onClose, onDone }: SellModalProps) {
  const { t } = useUI();
  const { user } = useAuth();
  const showCosts = can(user, 'can_view_cost_and_profit');
  const [qty, setQty] = useState(1);
  const [soldPrice, setSoldPrice] = useState(0);
  const [mode, setMode] = useState<PaymentMode>('cash');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (item) {
      setQty(1);
      setSoldPrice(item.default_selling_price);
      setMode('cash');
    }
  }, [item]);

  if (!item || !storeId) return null;
  const maxQty = item.stock_qty;
  const profit = (soldPrice - item.purchase_price) * qty;

  const submit = async () => {
    if (qty < 1 || qty > maxQty) return;
    setBusy(true);
    const { error } = await supabase.from('sales_transactions').insert({
      store_id: storeId,
      sale_type: 'direct_item',
      item_id: item.id,
      item_name: item.item_name,
      qty,
      cost_price: item.purchase_price,
      default_selling_price: item.default_selling_price,
      actual_sold_price: soldPrice,
      profit_amount: profit,
      payment_mode: mode,
      sale_date: new Date().toISOString().slice(0, 10),
      created_by: userId,
    });
    if (!error) {
      await supabase
        .from('inventory_items')
        .update({ stock_qty: item.stock_qty - qty, last_sold_at: new Date().toISOString() })
        .eq('id', item.id);
      // Udhaari sale → auto-create credit ledger entry
      if (mode === 'udhaari') {
        await supabase.from('udhaari_ledger').insert({
          store_id: storeId,
          customer_name: 'Walk-in Customer',
          total_amount: soldPrice * qty,
          paid_amount: 0,
          item_description: `${item.item_name} ×${qty}`,
          reminder_days: 7,
          due_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
          status: 'pending',
        });
      }
    }
    setBusy(false);
    if (!error) {
      onDone(t('sale_done') + ' · ' + formatINR(soldPrice * qty));
      onClose();
    }
  };

  const modes: { id: PaymentMode; icon: typeof Banknote; label: string }[] = [
    { id: 'cash', icon: Banknote, label: t('cash') },
    { id: 'online', icon: CreditCard, label: t('online') },
    { id: 'udhaari', icon: BookOpenText, label: t('udhaari_p') },
  ];

  return (
    <GlassModal open={!!item} onClose={onClose} title={item.item_name}>
      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span style={{ color: 'var(--muted)' }}>{t('in_stock')}</span>
          <span className="font-bold" style={{ color: 'var(--primary)' }}>{maxQty}</span>
        </div>

        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('qty')}</span>
          <div className="flex items-center gap-2 mt-1">
            <button className="w-10 h-10 rounded-xl font-bold text-lg" style={{ background: 'var(--surface-2)' }} onClick={() => setQty((v) => Math.max(1, v - 1))}>−</button>
            <input
              className="input-base text-center"
              type="number"
              min={1}
              max={maxQty}
              value={qty}
              onChange={(e) => setQty(Math.min(maxQty, Math.max(1, Number(e.target.value) || 1)))}
            />
            <button className="w-10 h-10 rounded-xl font-bold text-lg" style={{ background: 'var(--surface-2)' }} onClick={() => setQty((v) => Math.min(maxQty, v + 1))}>+</button>
          </div>
        </label>

        <div className="rounded-2xl p-4 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
          <label className="block">
            <span className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--warn)' }}>
              <IndianRupee size={12} /> {t('actual_sold_price')} (editable — bargain ok)
            </span>
            <input
              className="input-base mt-1 text-lg font-bold"
              type="number"
              value={soldPrice}
              onChange={(e) => setSoldPrice(Number(e.target.value) || 0)}
            />
          </label>
          <div className="flex justify-between text-xs mt-2">
            <span style={{ color: 'var(--muted)' }}>Default: {formatINR(item.default_selling_price)}</span>
            {showCosts && (
              <span className="font-bold" style={{ color: profit >= 0 ? 'var(--primary)' : 'var(--danger)' }}>
                {t('profit')}: {formatINR(profit)}
              </span>
            )}
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Payment</span>
          <div className="grid grid-cols-3 gap-2 mt-1">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs font-semibold transition-all"
                style={{
                  borderColor: mode === m.id ? 'var(--primary)' : 'var(--border)',
                  background: mode === m.id ? 'color-mix(in srgb, var(--primary) 12%, transparent)' : 'transparent',
                  color: mode === m.id ? 'var(--primary)' : 'var(--muted)',
                }}
              >
                <m.icon size={17} />
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <MagneticButton shimmer className="w-full" loading={busy} disabled={qty > maxQty} onClick={submit}>
          {t('sell')} · {formatINR(soldPrice * qty)}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}
