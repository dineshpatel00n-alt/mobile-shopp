import { useEffect, useState } from 'react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useUI } from '@/context/UIContext';
import { supabase } from '@/lib/supabase';
import type { InventoryItem } from '@/lib/types';

const ACCESSORY_CATEGORIES = [
  'Earphones', 'Headphones', 'Earbuds', 'USB Cables/Pins', 'Adapters', 'Memory Cards',
  'SIM Cards', 'Phone Covers', 'Tempered Glass', 'Neckbands', 'Power Banks', 'Other',
];

const PART_TYPES = [
  'Folder/Combo', 'Display/Screen', 'Touch Glass', 'Speaker', 'Ringer', 'Mic',
  'Charging Board/CC', 'Battery', 'Fingerprint Flex', 'Motherboard', 'Camera', 'Back Panel', 'IC/Other',
];

const GRADES = [
  { id: 'OG', labelKey: 'og' },
  { id: 'OLED_Diamond', labelKey: 'oled_diamond' },
  { id: 'Crown_Incell', labelKey: 'crown_incell' },
  { id: 'Copy', labelKey: 'copy' },
  { id: 'Standard', labelKey: 'standard' },
] as const;

interface AddItemModalProps {
  open: boolean;
  mode: 'accessory' | 'spare_part';
  editing: InventoryItem | null;
  storeId: string | null;
  userId: string | null;
  onClose: () => void;
  onDone: (msg: string) => void;
}

export function AddItemModal({ open, mode, editing, storeId, userId, onClose, onDone }: AddItemModalProps) {
  const { t } = useUI();
  const isPart = mode === 'spare_part';
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [partType, setPartType] = useState('');
  const [phoneBrand, setPhoneBrand] = useState('');
  const [phoneModel, setPhoneModel] = useState('');
  const [compat, setCompat] = useState('');
  const [qualitySource, setQualitySource] = useState<'service_center' | 'market'>('market');
  const [qualityGrade, setQualityGrade] = useState<string>('Standard');
  const [brand, setBrand] = useState('');
  const [supplier, setSupplier] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [lowThreshold, setLowThreshold] = useState('5');
  const [rackCode, setRackCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      if (editing) {
        setItemName(editing.item_name);
        setCategory(editing.category || '');
        setPartType(editing.part_type || '');
        setPhoneBrand(editing.phone_brand || '');
        setPhoneModel(editing.phone_model || '');
        setCompat(editing.compatible_models.join(', '));
        setQualitySource(editing.quality_source || 'market');
        setQualityGrade(editing.quality_grade || 'Standard');
        setBrand(editing.brand || '');
        setSupplier(editing.supplier_name || '');
        setPurchasePrice(String(editing.purchase_price));
        setSellPrice(String(editing.default_selling_price));
        setStockQty(String(editing.stock_qty));
        setLowThreshold(String(editing.low_stock_threshold));
        setRackCode(editing.rack_code || '');
      } else {
        setItemName(''); setCategory(''); setPartType(''); setPhoneBrand(''); setPhoneModel('');
        setCompat(''); setBrand(''); setSupplier(''); setPurchasePrice(''); setSellPrice('');
        setStockQty(''); setLowThreshold('5'); setRackCode('');
        setQualitySource('market'); setQualityGrade('Standard');
      }
    }
  }, [open, editing]);

  if (!storeId) return null;

  const submit = async () => {
    setBusy(true);
    const payload: Record<string, unknown> = {
      store_id: storeId,
      inventory_type: mode,
      item_name: itemName.trim(),
      category: isPart ? 'Spare Parts' : category,
      part_type: isPart ? partType : null,
      phone_brand: phoneBrand.trim() || null,
      phone_model: phoneModel.trim() || null,
      compatible_models: compat.split(',').map((s) => s.trim()).filter(Boolean),
      quality_source: isPart ? qualitySource : null,
      quality_grade: isPart ? qualityGrade : null,
      brand: brand.trim() || null,
      supplier_name: supplier.trim() || null,
      purchase_price: Number(purchasePrice) || 0,
      default_selling_price: Number(sellPrice) || 0,
      stock_qty: Number(stockQty) || 0,
      low_stock_threshold: Number(lowThreshold) || 5,
      rack_code: rackCode.trim() || null,
    };

    let error;
    if (editing) {
      const { error: e } = await supabase.from('inventory_items').update(payload).eq('id', editing.id);
      error = e;
    } else {
      const { error: e } = await supabase.from('inventory_items').insert(payload);
      error = e;
      if (!error && (Number(stockQty) || 0) > 0) {
        const { data: item } = await supabase
          .from('inventory_items').select('id').eq('store_id', storeId).eq('item_name', itemName.trim()).limit(1).maybeSingle();
        if (item) {
          await supabase.from('stock_purchases').insert({
            store_id: storeId, item_id: item.id, qty_added: Number(stockQty),
            unit_cost: Number(purchasePrice) || 0, total_cost: (Number(stockQty) || 0) * (Number(purchasePrice) || 0),
            payment_mode: 'credit', supplier_name: supplier.trim() || null,
            purchase_date: new Date().toISOString().slice(0, 10), created_by: userId,
          });
        }
      }
    }
    setBusy(false);
    if (!error) {
      onDone(editing ? t('save') : t('item_added') + ' · ' + itemName);
      onClose();
    }
  };

  return (
    <GlassModal open={open} onClose={onClose} title={editing ? t('edit') : isPart ? t('add_part') : t('add_item')} wide>
      <div className="space-y-4">
        {/* Step 1: Part type (spare parts) or category (accessories) */}
        {isPart ? (
          <div>
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>1. {t('part_type')}</span>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {PART_TYPES.map((pt) => (
                <button key={pt} onClick={() => setPartType(pt)}
                  className="px-2.5 py-1.5 rounded-full text-xs font-semibold border transition-all"
                  style={{
                    borderColor: partType === pt ? 'var(--primary)' : 'var(--border)',
                    background: partType === pt ? 'var(--primary)' : 'transparent',
                    color: partType === pt ? '#fff' : 'var(--muted)',
                  }}>
                  {pt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>1. {t('category')}</span>
            <select className="input-base mt-1" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">—</option>
              {ACCESSORY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        )}

        {/* Step 2: Brand + Model */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>2. {t('phone_brand')}</span>
            <input className="input-base mt-1" placeholder="Oppo, Vivo…" value={phoneBrand} onChange={(e) => setPhoneBrand(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_model')}</span>
            <input className="input-base mt-1" placeholder="A3 Pro" value={phoneModel} onChange={(e) => setPhoneModel(e.target.value)} />
          </label>
        </div>
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('compatible_models')} ({t('optional')})</span>
          <input className="input-base mt-1" placeholder="Oppo A3s, Oppo A57 (comma separated)" value={compat} onChange={(e) => setCompat(e.target.value)} />
        </label>

        {/* Item name */}
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Item Name</span>
          <input className="input-base mt-1" placeholder={isPart ? 'Oppo A3 Pro Folder OG Service Center' : 'Oppo A3 Pro Back Cover'} value={itemName} onChange={(e) => setItemName(e.target.value)} />
        </label>

        {/* Step 3: Quality tier */}
        {isPart && (
          <div>
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>3. {t('source_quality')}</span>
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              <button onClick={() => { setQualitySource('service_center'); setQualityGrade('OG'); }}
                className="py-2 rounded-xl border text-xs font-semibold transition-all"
                style={{
                  borderColor: qualitySource === 'service_center' ? 'var(--primary)' : 'var(--border)',
                  background: qualitySource === 'service_center' ? 'color-mix(in srgb, var(--primary) 12%, transparent)' : 'transparent',
                  color: qualitySource === 'service_center' ? 'var(--primary)' : 'var(--muted)',
                }}>
                {t('service_center_og')}
              </button>
              <button onClick={() => { setQualitySource('market'); if (qualityGrade === 'OG') setQualityGrade('Copy'); }}
                className="py-2 rounded-xl border text-xs font-semibold transition-all"
                style={{
                  borderColor: qualitySource === 'market' ? 'var(--warn)' : 'var(--border)',
                  background: qualitySource === 'market' ? 'color-mix(in srgb, var(--warn) 12%, transparent)' : 'transparent',
                  color: qualitySource === 'market' ? 'var(--warn)' : 'var(--muted)',
                }}>
                {t('market')}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {GRADES.map((g) => (
                <button key={g.id} onClick={() => { setQualityGrade(g.id); setQualitySource(g.id === 'OG' ? 'service_center' : 'market'); }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all"
                  style={{
                    borderColor: qualityGrade === g.id ? 'var(--primary)' : 'var(--border)',
                    color: qualityGrade === g.id ? 'var(--primary)' : 'var(--muted)',
                  }}>
                  {t(g.labelKey)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Pricing & stock */}
        <div>
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{isPart ? '4.' : '3.'} {t('price')} & {t('stock')}</span>
          <div className="grid grid-cols-2 gap-3 mt-1.5">
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('purchase_price')}</span>
              <input className="input-base mt-0.5" type="number" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('selling_price')}</span>
              <input className="input-base mt-0.5" type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('stock_in_qty')}</span>
              <input className="input-base mt-0.5" type="number" value={stockQty} onChange={(e) => setStockQty(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('low_stock_alert_at')}</span>
              <input className="input-base mt-0.5" type="number" value={lowThreshold} onChange={(e) => setLowThreshold(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('supplier')}</span>
              <input className="input-base mt-0.5" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
            </label>
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('rack_code')} ({t('optional')})</span>
              <input className="input-base mt-0.5" placeholder="B2-S1" value={rackCode} onChange={(e) => setRackCode(e.target.value)} />
            </label>
          </div>
        </div>

        <MagneticButton shimmer className="w-full" loading={busy} disabled={!itemName.trim() || !sellPrice} onClick={submit}>
          {editing ? t('save') : t('add_item')}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}
