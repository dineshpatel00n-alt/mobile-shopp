import { LANGS, type Lang } from '@/lib/i18n';
import { useUI } from '@/context/UIContext';

export function LangSwitcher() {
  const { lang, setLang, clickSound } = useUI();
  return (
    <div
      className="flex items-center rounded-full p-0.5 border"
      style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}
    >
      {LANGS.map((l) => (
        <button
          key={l.id}
          onClick={() => {
            clickSound();
            setLang(l.id as Lang);
          }}
          className="px-2.5 py-1 rounded-full text-xs font-semibold transition-all"
          style={{
            background: lang === l.id ? 'var(--primary)' : 'transparent',
            color: lang === l.id ? '#fff' : 'var(--muted)',
          }}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
