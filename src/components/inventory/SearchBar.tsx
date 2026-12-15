import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, X, Package, Smartphone, Wrench, Mic } from 'lucide-react';
import type { InventoryItem } from '@/lib/types';
import { searchItems, sortSearchResults } from '@/lib/fuzzySearch';
import { useUI } from '@/context/UIContext';
import { useVoiceInput } from '@/lib/voiceSearch';
import { formatINR } from '@/lib/i18n';

export function SearchBar({
  items,
  onSelect,
  placeholder,
  autoFocus,
}: {
  items: InventoryItem[];
  onSelect: (item: InventoryItem) => void;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const { t } = useUI();
  const { lang } = useUI();
  const [q, setQ] = useState('');
  const [focused, setFocused] = useState(false);
  const voice = useVoiceInput(lang);

  // Pipe live transcript into the query while listening
  const spoken = voice.listening ? voice.transcript : '';
  const effectiveQ = spoken || q;

  const results = useMemo(() => {
    const matched = searchItems(items, effectiveQ);
    return sortSearchResults(matched, effectiveQ);
  }, [items, effectiveQ]);

  const stopVoice = () => {
    voice.stop();
    if (voice.transcript.trim()) setQ(voice.transcript.trim());
    voice.reset();
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
        <input
          className="input-base pl-10 pr-9 rounded-2xl"
          placeholder={placeholder || t('search_placeholder')}
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 200)}
        />
        {q && !voice.listening && (
          <button className="absolute right-3 top-1/2 -translate-y-1/2" onClick={() => setQ('')} style={{ color: 'var(--muted)' }}>
            <X size={15} />
          </button>
        )}
        {voice.supported && (
          <button
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full transition-all"
            onClick={() => (voice.listening ? stopVoice() : voice.start())}
            style={voice.listening
              ? { background: 'var(--danger)', color: '#fff' }
              : { color: 'var(--primary)' }}
            aria-label={t('voice_search')}
          >
            <Mic size={voice.listening ? 16 : 17} className={voice.listening ? 'animate-pulse' : ''} />
          </button>
        )}
        {voice.listening && (
          <p className="absolute left-1/2 -translate-x-1/2 -bottom-6 text-[11px] font-bold whitespace-nowrap" style={{ color: 'var(--danger)' }}>
            {t('listening_dots')}
          </p>
        )}
        {voice.error && (
          <p className="absolute left-1/2 -translate-x-1/2 -bottom-6 text-[11px] font-bold whitespace-nowrap" style={{ color: 'var(--danger)' }}>
            {t(voice.error === 'mic_blocked' ? 'mic_blocked' : 'mic_error')}
          </p>
        )}
      </div>

      {(focused || voice.listening) && (voice.listening ? voice.transcript.trim() !== '' : q.trim() !== '') && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong absolute z-40 mt-2 w-full rounded-2xl shadow-glass-dark overflow-hidden max-h-80 overflow-y-auto"
        >
          {results.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: 'var(--muted)' }}>{t('no_results')}</p>
          ) : (
            results.slice(0, 30).map((item) => <SearchResultRow key={item.id} item={item} onSelect={onSelect} />)
          )}
        </motion.div>
      )}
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

function SearchResultRow({ item, onSelect }: { item: InventoryItem; onSelect: (i: InventoryItem) => void }) {
  const isPart = item.inventory_type === 'spare_part';
  const Icon = isPart ? Wrench : item.category?.toLowerCase().includes('cover') ? Package : Smartphone;
  const gradeColor =
    item.quality_grade === 'OG' || item.quality_source === 'service_center'
      ? 'var(--primary)'
      : item.quality_grade === 'Copy' || item.quality_grade === 'Standard'
        ? 'var(--muted)'
        : 'var(--warn)';

  return (
    <button
      className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[var(--surface-2)]"
      onClick={() => onSelect(item)}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: 'color-mix(in srgb, var(--primary) 14%, transparent)', color: 'var(--primary)' }}
      >
        <Icon size={15} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>{item.item_name}</p>
        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
          {(item.phone_brand || item.phone_model) && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              {item.phone_brand} {item.phone_model}
            </span>
          )}
          {isPart && item.quality_grade && (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
              style={{ color: gradeColor, background: `color-mix(in srgb, ${gradeColor} 12%, transparent)` }}
            >
              {item.quality_source === 'service_center' ? 'Service Center' : 'Market'} · {GRADE_LABEL[item.quality_grade]}
            </span>
          )}
          {!isPart && item.category && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              {item.category}
            </span>
          )}
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
            style={{
              color: item.stock_qty <= item.low_stock_threshold ? 'var(--danger)' : 'var(--primary)',
              background: item.stock_qty <= item.low_stock_threshold
                ? 'color-mix(in srgb, var(--danger) 12%, transparent)'
                : 'color-mix(in srgb, var(--primary) 12%, transparent)',
            }}
          >
            {item.stock_qty} {isPart ? 'pcs' : 'pcs'}
          </span>
        </div>
      </div>
      <span className="text-sm font-bold shrink-0" style={{ color: 'var(--primary)' }}>
        {formatINR(item.default_selling_price)}
      </span>
    </button>
  );
}
