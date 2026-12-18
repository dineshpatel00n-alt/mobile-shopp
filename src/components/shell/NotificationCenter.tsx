import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, CheckCheck, Trash2, MessageCircle, X, Package, Wrench, BookOpenText, TrendingUp, Megaphone,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useUI } from '@/context/UIContext';
import { waLink, udhaariReminderMessage } from '@/lib/whatsapp';
import { formatINR } from '@/lib/i18n';
import type { AppNotification } from '@/lib/types';

const TYPE_ICON: Record<string, typeof Bell> = {
  low_stock: Package,
  repair_ready: Wrench,
  udhaari_due: BookOpenText,
  price_fluctuation: TrendingUp,
  broadcast: Megaphone,
};

export function NotificationCenter() {
  const { store } = useAuth();
  const { t, lang } = useUI();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<AppNotification[]>([]);

  const unread = notifs.filter((n) => !n.is_read).length;

  const refresh = async () => {
    if (!store) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('store_id', store.id)
      .order('created_at', { ascending: false })
      .limit(30);
    setNotifs(data ?? []);
  };

  useEffect(() => {
    refresh();
    const iv = window.setInterval(refresh, 30000);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store?.id]);

  useEffect(() => {
    if (!store) return;
    generateAutoNotifications(store.id);
    const iv = window.setInterval(() => generateAutoNotifications(store.id), 60000);
    return () => window.clearInterval(iv);
  }, [store?.id]);

  const markRead = async (n: AppNotification) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', n.id);
    refresh();
  };

  const clearAll = async () => {
    if (!store) return;
    await supabase.from('notifications').delete().eq('store_id', store.id);
    refresh();
  };

  return (
    <>
      <button onClick={() => { setOpen(true); refresh(); }} className="relative p-2 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Notifications">
        <Bell size={17} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center text-white"
            style={{ background: 'var(--danger)' }}>
            {unread}
          </span>
        )}
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className="fixed inset-0 z-[150]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} role="presentation" />
              <motion.div
                className="glass-strong absolute right-0 top-0 bottom-0 w-full sm:max-w-sm shadow-glass-dark flex flex-col"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              >
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <h3 className="font-display font-bold">{t('notifications_title')}</h3>
                <div className="flex gap-1">
                  {unread > 0 && (
                    <button
                      onClick={async () => {
                        await supabase.from('notifications').update({ is_read: true }).eq('store_id', store?.id ?? '');
                        refresh();
                      }}
                      className="p-2"
                      style={{ color: 'var(--primary)' }}
                      aria-label={t('mark_all_read')}
                    >
                      <CheckCheck size={15} />
                    </button>
                  )}
                  <button onClick={clearAll} className="p-2" style={{ color: 'var(--danger)' }} aria-label={t('clear_all')}><Trash2 size={15} /></button>
                  <button onClick={() => setOpen(false)} className="p-2" style={{ color: 'var(--muted)' }} aria-label="Close"><X size={16} /></button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {notifs.length === 0 && <p className="text-sm text-center py-10" style={{ color: 'var(--muted)' }}>{t('notif_empty')}</p>}
                {notifs.map((n) => {
                  const NIcon = TYPE_ICON[n.type] || Bell;
                  return (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => { if (!n.is_read) markRead(n); }}
                    className="rounded-2xl p-3.5 border cursor-pointer"
                    style={{
                      borderColor: n.is_read ? 'var(--border)' : 'color-mix(in srgb, var(--primary) 40%, transparent)',
                      background: n.is_read ? 'transparent' : 'color-mix(in srgb, var(--primary) 6%, transparent)',
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)' }}>
                        <NIcon size={14} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold" style={{ color: n.is_read ? 'var(--muted)' : 'var(--text)' }}>{n.title}</p>
                        {n.message && <p className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>{n.message}</p>}
                        <p className="text-[10px] mt-1" style={{ color: 'var(--muted)' }}>
                          {new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {!n.is_read && (
                        <button
                          onClick={(e) => { e.stopPropagation(); markRead(n); }}
                          style={{ color: 'var(--primary)' }}
                          aria-label={t('mark_read')}
                        >
                          <CheckCheck size={14} />
                        </button>
                      )}
                    </div>
                    {n.type === 'udhaari_due' && n.message && (
                      <a
                        href={waLink(
                          (n.message.match(/\d{10}/) || [''])[0],
                          udhaariReminderMessage({ lang, shopName: store?.shop_name || 'Shop', customerName: n.title.replace(/^Due: /, ''), pending: 0, item: n.message, date: new Date(n.created_at).toLocaleDateString('en-IN') })
                        )}
                        target="_blank" rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2 flex items-center justify-center gap-1.5 w-full py-2 rounded-xl text-[11px] font-bold"
                        style={{ background: 'color-mix(in srgb, #25D366 15%, transparent)', color: '#25D366' }}
                      >
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                    )}
                  </motion.div>
                  );
                })}
              </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

export async function generateAutoNotifications(storeId: string) {
  // Low stock
  const { data: lowItems } = await supabase
    .from('inventory_items')
    .select('item_name, stock_qty, low_stock_threshold')
    .eq('store_id', storeId);
  for (const it of lowItems ?? []) {
    if (it.stock_qty <= it.low_stock_threshold) {
      const { data: exists } = await supabase
        .from('notifications').select('id')
        .eq('store_id', storeId).eq('title', `Low Stock: ${it.item_name}`).maybeSingle();
      if (!exists) {
        await supabase.from('notifications').insert({
          store_id: storeId, type: 'low_stock', title: `Low Stock: ${it.item_name}`,
          message: `${it.stock_qty} left (threshold ${it.low_stock_threshold})`,
        });
      }
    }
  }
  // Ready repair jobs
  const { data: readyJobs } = await supabase
    .from('repair_jobs').select('id, customer_name').eq('store_id', storeId).eq('status', 'ready');
  for (const j of readyJobs ?? []) {
    const { data: exists } = await supabase
      .from('notifications').select('id')
      .eq('store_id', storeId).eq('title', `Phone Ready: ${j.customer_name}`).maybeSingle();
    if (!exists) {
      await supabase.from('notifications').insert({
        store_id: storeId, type: 'repair_ready', title: `Phone Ready: ${j.customer_name}`,
        message: 'Awaiting delivery — customer waiting for pickup call',
      });
    }
  }
  // Udhaari due
  const { data: dueEntries } = await supabase
    .from('udhaari_ledger').select('id, customer_name, customer_phone, total_amount, paid_amount, item_description, due_date')
    .eq('store_id', storeId).neq('status', 'settled');
  for (const u of dueEntries ?? []) {
    if (u.due_date && u.due_date <= new Date().toISOString().slice(0, 10)) {
      const { data: exists } = await supabase
        .from('notifications').select('id')
        .eq('store_id', storeId).eq('title', `Due: ${u.customer_name}`).eq('type', 'udhaari_due').maybeSingle();
      if (!exists) {
        const pending = Number(u.total_amount) - Number(u.paid_amount);
        await supabase.from('notifications').insert({
          store_id: storeId, type: 'udhaari_due', title: `Due: ${u.customer_name}`,
          message: `${u.customer_phone || ''} · ${u.item_description || 'Udhaari'} · ${formatINR(pending)} pending`,
        });
      }
    }
  }
  // Price fluctuation: restock price moved vs previous purchase price
  const { data: fluctItems } = await supabase
    .from('inventory_items')
    .select('item_name, purchase_price, last_purchase_price')
    .eq('store_id', storeId)
    .not('last_purchase_price', 'is', null);
  for (const it of fluctItems ?? []) {
    if (Number(it.last_purchase_price) !== Number(it.purchase_price)) {
      const { data: exists } = await supabase
        .from('notifications').select('id')
        .eq('store_id', storeId).eq('title', `Price Change: ${it.item_name}`).eq('type', 'price_fluctuation').maybeSingle();
      if (!exists) {
        const up = Number(it.purchase_price) > Number(it.last_purchase_price);
        await supabase.from('notifications').insert({
          store_id: storeId, type: 'price_fluctuation', title: `Price Change: ${it.item_name}`,
          message: `Purchase price ${up ? 'up' : 'down'}: ${formatINR(Number(it.last_purchase_price))} → ${formatINR(Number(it.purchase_price))}`,
        });
      }
    }
  }
}
