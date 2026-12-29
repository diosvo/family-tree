import { useCallback, useMemo, useState } from 'react';

import {
  ClientOnly,
  createFileRoute,
  useHydrated,
} from '@tanstack/react-router';
import { ArrowLeftRight, Plus, Sprout } from 'lucide-react';

import { AppHeader } from '@/components/AppHeader';
import { EmptyState } from '@/components/EmptyState';
import { ErrorNotice } from '@/components/ErrorNotice';
import { CalendarTab } from '@/components/family/CalendarTab';
import { CompareBar } from '@/components/family/CompareBar';
import { KinshipView } from '@/components/family/KinshipView';
import { Library } from '@/components/family/Library';
import { PersonForm } from '@/components/family/PersonForm';
import { PersonPanel } from '@/components/family/PersonPanel';
import { SuggestionList } from '@/components/family/SuggestionList';
import TreeView from '@/components/family/TreeView';
import { useTreeState } from '@/components/family/use-tree-state';
import { Footer } from '@/components/Footer';
import { TodayBanner } from '@/components/TodayBanner';
import { Dialog } from '@/components/ui/dialog';
import { Segmented } from '@/components/ui/segmented';
import { CALENDAR_VIEWS } from '@/lib/calendar-event';
import { generationLevels, matches, surname } from '@/lib/family-data';
import { FamilyProvider, useFamily } from '@/lib/family-store';
import { LangProvider, useT } from '@/lib/i18n';
import { btn, btnPrimary, cn } from '@/lib/utils';
import { loadFamily } from '@/server/family';

import type { Person } from '@/lib/family-data';
import type { Dispatch, ReactNode, SetStateAction } from 'react';

const TABS = [
  'tree',
  'library',
  ...CALENDAR_VIEWS,
  'kinship',
  'suggestions',
] as const;

type Tab = (typeof TABS)[number];

/**
 * What the URL keeps, so a link opens the same view: the tab (absent = tree),
 * the selected person and the search text.
 */
type Search = { tab?: Tab; person?: string; q?: string };

const text = (v: unknown) =>
  // `?q=1970` is parsed as a number.
  typeof v === 'string' || typeof v === 'number' ? String(v) : undefined;

export const Route = createFileRoute('/')({
  validateSearch: (s: Record<string, unknown>): Search => ({
    tab:
      TABS.includes(s.tab as Tab) && s.tab !== 'tree'
        ? (s.tab as Tab)
        : undefined,
    person: text(s.person) || undefined,
    q: text(s.q) || undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Gia Phả — Family Tree' },
      {
        name: 'description',
        content:
          'Explore the family tree, relatives, memorial days, birthdays, and corrections.',
      },
      { property: 'og:title', content: 'Gia Phả — Family Tree' },
      {
        property: 'og:description',
        content:
          'Explore the family tree, relatives, memorial days, and birthdays.',
      },
    ],
  }),
  // The data only changes through writes, which call `router.invalidate()`;
  // changing the URL search (e.g. typing in the search box) must not refetch.
  shouldReload: false,
  loader: {
    handler: () => loadFamily(),
    // A write resolves once the fresh data is in: a background reload could
    // be dropped by the navigation that follows (e.g. closing the panel).
    staleReloadMode: 'blocking',
  },
  component: RouteComponent,
});

function RouteComponent() {
  const data = Route.useLoaderData();

  return (
    <LangProvider>
      <FamilyProvider data={data}>
        <App />
      </FamilyProvider>
    </LangProvider>
  );
}

type Pair = [string, string];

/** Tree, its controls and the selected person's panel. */
function TreeTab({
  tree,
  compare,
  setCompare,
  selected,
  select,
  onClose,
  pair,
  setPair,
  onKinship,
}: {
  /** Kept by the page, so it survives switching tabs. */
  tree: ReturnType<typeof useTreeState>;
  /** When on, tapping cards fills the pair instead of selecting. */
  compare: boolean;
  setCompare: Dispatch<SetStateAction<boolean>>;
  selected?: Person;
  select: (id: string) => void;
  onClose: () => void;
  pair: Pair;
  setPair: Dispatch<SetStateAction<Pair>>;
  onKinship: () => void;
}) {
  const { people } = useFamily();
  const { t } = useT();

  /** First tap fills slot 1, second fills slot 2, then restart. */
  const pick = (id: string) =>
    setPair(([a, b]) => (!a ? [id, b] : !b && a !== id ? [a, id] : [id, '']));

  return (
    <>
      <div className="relative min-h-48 flex-1">
        <ClientOnly
          fallback={
            <div className="p-6 text-sm text-muted-foreground">
              {t('loadingTree')}
            </div>
          }
        >
          <TreeView
            people={tree.people}
            selectedId={selected?.id}
            focus={tree.focus}
            marks={compare ? pair : undefined}
            hiddenKids={tree.hiddenKids}
            collapsible={tree.collapsible}
            onSelect={compare ? pick : select}
            onExpand={tree.expand}
            onCollapse={tree.collapse}
          />
        </ClientOnly>
        <div className="absolute right-3 bottom-3 z-10 flex items-center gap-2 md:top-3 md:bottom-auto">
          <button
            onClick={() => setCompare((v) => !v)}
            aria-pressed={compare}
            className={cn(
              btn,
              'flex items-center gap-1 shadow-sm',
              compare && 'bg-accent',
            )}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> {t('kinship')}
          </button>
          <Segmented
            className="shadow-sm"
            value={tree.scope}
            onChange={tree.setScope}
            options={[
              { value: 'main', label: t('mainTree') },
              { value: 'all', label: t('everyone') },
            ]}
          />
        </div>
        {compare && (
          <CompareBar
            people={people}
            pair={pair}
            onClear={() => setPair(['', ''])}
            onClose={() => setCompare(false)}
            onDetails={onKinship}
          />
        )}
      </div>
      {selected && (
        <aside className="max-h-[55dvh] min-h-0 overflow-auto border-t bg-card md:max-h-none md:w-96 md:shrink-0 md:border-t-0 md:border-l">
          <PersonPanel
            person={selected}
            onClose={onClose}
            onSelect={select}
            onHouse={(id) => {
              tree.showHouse(id);
              select(id);
            }}
            onCompare={(id) => {
              setPair(([, b]) => [id, b === id ? '' : b]);
              onKinship();
            }}
          />
        </aside>
      )}
    </>
  );
}

/** Placeholder while nobody is saved; admins get an Add button. */
function NoPeople({ onAdd }: { onAdd: () => void }) {
  const { isAdmin } = useFamily();
  const { t } = useT();

  return (
    <EmptyState
      icon={Sprout}
      title={t('noPeople')}
      description={t(isAdmin ? 'noPeopleHintAdmin' : 'noPeopleHintGuest')}
    >
      {isAdmin && (
        <button
          onClick={onAdd}
          className={`${btnPrimary} flex items-center gap-1`}
        >
          <Plus className="h-3.5 w-3.5" /> {t('addPerson')}
        </button>
      )}
    </EmptyState>
  );
}

function App() {
  const { people, byId, suggestions, isAdmin } = useFamily();
  const { t } = useT();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const tab: Tab =
    search.tab === 'suggestions' && !isAdmin ? 'tree' : (search.tab ?? 'tree');

  const q = search.q ?? '';
  const selected = search.person ? byId.get(search.person) : undefined;

  /** Change some of the URL state; typing replaces history instead of adding. */
  const go = useCallback(
    (patch: Search, replace = false) =>
      void navigate({
        search: (prev) => {
          const next = { ...prev, ...patch };

          return {
            tab: next.tab === 'tree' ? undefined : next.tab,
            person: next.person || undefined,
            q: next.q || undefined,
          };
        },
        replace,
        resetScroll: false,
      }),
    [navigate],
  );

  const setTab = (x: Tab) => go({ tab: x });

  /** Select a person and show them on the tree. */
  const select = (id: string) => go({ person: id, tab: 'tree' });
  const tree = useTreeState(people, search.person);
  const [compare, setCompare] = useState(false);

  /** The two people compared in the kinship view. */
  const [pair, setPair] = useState<Pair>(['', '']);
  const [adding, setAdding] = useState(false);
  const hydrated = useHydrated();
  /** Today, on the client only: the server's clock and time zone may differ. */
  const now = useMemo(() => (hydrated ? new Date() : null), [hydrated]);
  const levels = useMemo(() => generationLevels(people), [people]);

  /** Nobody saved yet: every people view shows one placeholder. */
  const empty = people.length === 0;
  const results = q ? people.filter((p) => matches(p, q)) : people;
  const calendarView = CALENDAR_VIEWS.find((v) => v === tab);
  const count = suggestions.length ? ` (${suggestions.length})` : '';

  const tabs: Array<{ value: Tab; label: string }> = [
    { value: 'tree', label: t('tree') },
    { value: 'library', label: t('library') },
    { value: CALENDAR_VIEWS[0], label: t('calendar') },
    { value: 'kinship', label: t('kinship') },
    ...(isAdmin
      ? [
          {
            value: 'suggestions' as const,
            label: `${t('suggestions')}${count}`,
          },
        ]
      : []),
  ];

  const views: Partial<Record<Tab, ReactNode>> = {
    tree: (
      <TreeTab
        tree={tree}
        compare={compare}
        setCompare={setCompare}
        selected={selected}
        select={select}
        onClose={() => go({ person: undefined })}
        pair={pair}
        setPair={setPair}
        onKinship={() => setTab('kinship')}
      />
    ),
    library: (
      <Library people={results} levels={levels} now={now} onSelect={select} />
    ),
    kinship: (
      <KinshipView
        people={people}
        pair={pair}
        onChange={setPair}
        onSelect={select}
      />
    ),
  };

  const view = calendarView ? (
    <CalendarTab
      view={calendarView}
      onView={setTab}
      people={results}
      searching={!!q}
      now={now}
      onSelect={select}
    />
  ) : (
    views[tab]
  );

  return (
    <div className="flex h-dvh flex-col bg-background">
      <AppHeader
        title={
          tab === 'tree' && selected
            ? t('titleFor', { s: surname(selected) })
            : t('title')
        }
        isAdmin={isAdmin}
        onAdd={() => setAdding(true)}
        onLogout={() => tab === 'suggestions' && setTab('tree')}
        q={q}
        onSearch={(x) => go({ q: x }, true)}
        results={results}
        dropdown={tab === 'tree'}
        onPick={(id) => go({ person: id, tab: 'tree', q: '' })}
        tabs={tabs}
        // The calendar views share one tab.
        current={calendarView ? CALENDAR_VIEWS[0] : tab}
        onTab={setTab}
      />

      {!empty && tab !== 'suggestions' && (
        <TodayBanner people={people} now={now} onSelect={select} />
      )}

      <main className="relative flex min-h-0 flex-1 flex-col md:flex-row">
        {tab === 'suggestions' ? (
          <SuggestionList onSelect={select} />
        ) : empty ? (
          <NoPeople onAdd={() => setAdding(true)} />
        ) : (
          view
        )}
      </main>
      <Footer />
      <ErrorNotice />

      <Dialog open={adding} onOpenChange={setAdding} title={t('addPerson')}>
        <PersonForm onDone={() => setAdding(false)} />
      </Dialog>
    </div>
  );
}
