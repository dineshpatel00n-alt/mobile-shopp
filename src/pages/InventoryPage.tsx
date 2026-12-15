import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Package, Wrench, Pencil, PackagePlus, IndianRupee, Clock3 } from 'lucide-react';
import { useUI } from '@/context/UIContext';
import { SearchBar } from '@/components/inventory/SearchBar';
import { AddItemModal } from '@/components/inventory/AddItemModal';
import { SellModal } from '@/components/inventory/SellModal';
import { RestockModal } from '@/components/inventory/RestockModal';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useInventory, isDeadStock } from '@/lib/dataHooks';
import { useAuth } from '@/context/AuthContext';
import { can } from '@/lib/permissions';
import { formatINR } from '@/lib/i18n';
import type { InventoryItem } from '@/lib/types';
import { cn } from '@/lib/cn';

type Tab = 'accessory' | 'spare_part';

export function InventoryPage({
  storeId, userId, onToast,
}: {
  storeId: string | null;
  userId: string | null;
  onToast: (msg: string) => void;
}) {
  const { t } = useUI();
  const { items, loading, refresh } = useInventory(storeId);
  const [tab, setTab] = useState<Tab>('accessory');
  const [filter, setFilter] = useState<'all' | 'low' | 'dead'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [sellItem, setSellItem] = useState<InventoryItem | null>(null);
  const [restockItem, setRestockItem] = useState<InventoryItem | null>(null);

  const tabItems = useMemo(() => items.filter((i) => i.inventory_type === tab), [items, tab]);
  const searched = useMemo(() => {
    let list = tabItems;
    if (filter === 'low') list = list.filter((i) => i.stock_qty <= i.low_stock_threshold);
    if (filter === 'dead') list = list.filter((i) => isDeadStock(i.last_sold_at));
    return list;
  }, [tabItems, filter]);

  const done = (msg: string) => {
    onToast(msg);
    refresh();
  };

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between px-4 pt-4">
        <h1 className="font-display font-extrabold text-xl">{t('inventory')}</h1>
        <MagneticButton
          onClick={() => { setEditing(null); setAddOpen(true); }}
          className="!px-4 !py-2"
        >
          <Plus size={16} /> {tab === 'accessory' ? t('add_item') : t('add_part')}
        </MagneticButton>
      </div>

      {/* Universal fuzzy search across BOTH types */}
      <div className="px-4 mt-3 relative z-30">
        <SearchBar
          items={items}
          onSelect={(item) => setSellItem(item)}
          autoFocus={false}
        />
      </div>

      {/* Dual tabs */}
      <div className="px-4 mt-4 flex gap-2">
        {([
          { id: 'accessory', icon: Package, label: t('accessories') },
          { id: 'spare_part', icon: Wrench, label: t('spare_parts') },
        ] as const).map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-2xl text-sm font-bold border transition-all relative overflow-hidden'
            )}
            style={{
              borderColor: tab === tb.id ? 'var(--primary)' : 'var(--border)',
              background: tab === tb.id ? 'color-mix(in srgb, var(--primary) 12%, transparent)' : 'var(--surface)',
              color: tab === tb.id ? 'var(--primary)' : 'var(--muted)',
            }}
          >
            <tb.icon size={16} />
            {tb.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="px-4 mt-3 flex gap-1.5">
        {([
          { id: 'all', label: t('all') },
          { id: 'low', label: t('low_stock') },
          { id: 'dead', label: t('dead_stock') },
        ] as const).map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className="px-3 py-1 rounded-full text-xs font-semibold border transition-all"
            style={{
              borderColor: filter === f.id ? 'var(--primary)' : 'var(--border)',
              color: filter === f.id ? 'var(--primary)' : 'var(--muted)',
              background: filter === f.id ? 'color-mix(in srgb, var(--primary) 10%, transparent)' : 'transparent',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Items */}
      <div className="px-4 mt-4 space-y-2.5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 rounded-2xl" />)
        ) : (
          <AnimatePresence mode="popLayout">
            {searched.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ delay: Math.min(idx * 0.03, 0.25) }}
              >
                <ItemCard
                  item={item}
                  onSell={() => setSellItem(item)}
                  onRestock={() => setRestockItem(item)}
                  onEdit={() => { setEditing(item); setAddOpen(true); }}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        {!loading && searched.length === 0 && (
          <div className="text-center py-14">
            <Package size={36} className="mx-auto opacity-30" style={{ color: 'var(--muted)' }} />
            <p className="text-sm mt-3" style={{ color: 'var(--muted)' }}>{t('no_results')}</p>
          </div>
        )}
      </div>

      <AddItemModal
        open={addOpen}
        mode={tab}
        editing={editing}
        storeId={storeId}
        userId={userId}
        onClose={() => { setAddOpen(false); setEditing(null); }}
        onDone={done}
      />
      <SellModal item={sellItem} storeId={storeId} userId={userId} onClose={() => setSellItem(null)} onDone={done} />
      <RestockModal item={restockItem} storeId={storeId} userId={userId} onClose={() => setRestockItem(null)} onDone={done} />
    </div>
  );
}

const GRADE_LABEL: Record<string, string> = {
  OG: 'OG',
  OLED_Diamond: 'OLED/Diamond',
  Crown_Incell: 'Crown/Incell',
  Copy: 'Copy',
  Standard: 'Standard',
};

function ItemCard({ item, onSell, onRestock, onEdit }: {
  item: InventoryItem;
  onSell: () => void;
  onRestock: () => void;
  onEdit: () => void;
}) {
  const { t } = useUI();
  const { user } = useAuth();
  const showCosts = can(user, 'can_view_cost_and_profit');
  const isPart = item.inventory_type === 'spare_part';
  const low = item.stock_qty <= item.low_stock_threshold;
  const dead = isDeadStock(item.last_sold_at);
  const gradeColor =
    item.quality_source === 'service_center' ? 'var(--primary)' : item.quality_grade === 'Copy' || item.quality_grade === 'Standard' ? 'var(--muted)' : 'var(--warn)';

  return (
    <SpotlightCard className="card p-4">
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)' }}
        >
          {isPart ? <Wrench size={17} /> : <Package size={17} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold leading-tight" style={{ color: 'var(--text)' }}>{item.item_name}</p>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={onEdit} className="p-1.5 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Edit">
                <Pencil size={14} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {isPart && item.quality_grade && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                style={{ color: gradeColor, background: `color-mix(in srgb, ${gradeColor} 13%, transparent)` }}>
                {item.quality_source === 'service_center' ? 'SC' : 'MKT'} · {GRADE_LABEL[item.quality_grade]}
              </span>
            )}
            {(item.phone_brand || item.phone_model) && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                {item.phone_brand} {item.phone_model}
              </span>
            )}
            {item.rack_code && (
              <span className="text-[10px] px-2 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                Rack {item.rack_code}
              </span>
            )}
            {low && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                style={{ color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 12%, transparent)' }}>
                {t('low_stock')}: {item.stock_qty}/{item.low_stock_threshold}
              </span>
            )}
            {dead && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1"
                style={{ color: 'var(--warn)', background: 'color-mix(in srgb, var(--warn) 12%, transparent)' }}>
                <Clock3 size={9} /> {t('dead_stock')}
              </span>
            )}
          </div>

          <div className="flex items-end justify-between mt-2.5">
            <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--muted)' }}>
              {showCosts && (
                <span className="flex items-center gap-0.5">
                  <IndianRupee size={11} /> {t('purchase_price')}: {formatINR(item.purchase_price)}
                </span>
              )}
              {item.supplier_name && <span>· {item.supplier_name}</span>}
            </div>
            <span className="font-display font-extrabold text-lg" style={{ color: 'var(--primary)' }}>
              {formatINR(item.default_selling_price)}
            </span>
          </div>

          <div className="flex gap-2 mt-3">
            <MagneticButton className="flex-1 !py-2 !text-xs" onClick={onSell} disabled={item.stock_qty < 1}>
              {t('sell')}
            </MagneticButton>
            <MagneticButton variant="ghost" className="flex-1 !py-2 !text-xs" onClick={onRestock}>
              <PackagePlus size={14} /> {t('restock')}
            </MagneticButton>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
}
