import { Plus } from 'lucide-react';

import { AdminButton } from '@/components/AdminButton';
import { SearchBox } from '@/components/SearchBox';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Segmented } from '@/components/ui/segmented';
import { LANGS, useT } from '@/lib/i18n';
import { btnPrimary, cn } from '@/lib/utils';

import type { Person } from '@/lib/family-data';

type Props<T extends string> = {
  title: string;
  isAdmin: boolean;
  onAdd: () => void;
  onLogout: () => void;
  q: string;
  onSearch: (q: string) => void;
  results: Person[];
  /** The search box lists matches as a dropdown (tree tab). */
  dropdown: boolean;
  onPick: (id: string) => void;
  tabs: Array<{ value: T; label: string }>;
  /** The tab shown as current. */
  current: T;
  onTab: (tab: T) => void;
};

/** Title, language, theme and admin controls, search box and tab bar. */
export function AppHeader<T extends string>({
  title,
  isAdmin,
  onAdd,
  onLogout,
  q,
  onSearch,
  results,
  dropdown,
  onPick,
  tabs,
  current,
  onTab,
}: Props<T>) {
  const { t, lang, setLang } = useT();

  return (
    <header className="border-b bg-card px-4 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="truncate text-lg font-bold">{title}</h1>
        <div className="flex items-center gap-2">
          <Segmented
            value={lang}
            onChange={setLang}
            options={LANGS.map((l) => ({ value: l, label: l.toUpperCase() }))}
          />
          <ThemeToggle />
          {isAdmin && (
            <button
              onClick={onAdd}
              className={`${btnPrimary} flex items-center gap-1`}
            >
              <Plus className="h-3.5 w-3.5" /> {t('add')}
            </button>
          )}
          <AdminButton onLogout={onLogout} />
        </div>
      </div>

      <SearchBox
        value={q}
        onChange={onSearch}
        results={results}
        dropdown={dropdown}
        onPick={onPick}
      />

      <nav className="mt-2 -mb-px flex gap-4 overflow-x-auto text-sm">
        {tabs.map((x) => (
          <button
            key={x.value}
            onClick={() => onTab(x.value)}
            aria-current={current === x.value ? 'page' : undefined}
            className={cn(
              'border-b-2 py-2 whitespace-nowrap',
              current === x.value
                ? 'border-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {x.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
