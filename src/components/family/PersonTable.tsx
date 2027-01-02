import { SearchX } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { genderVars } from '@/lib/family-data';
import { useT } from '@/lib/i18n';
import { cn } from '@/lib/utils';

import { CourtesyName } from './PersonParts';

import type { Person } from '@/lib/family-data';
import type { ReactNode } from 'react';

/** Sticky header cell; add `py-2` unless the cell has its own padded content. */
export const th =
  'sticky top-0 bg-background pr-2 text-left align-top sm:pr-3 text-xs font-normal text-muted-foreground shadow-[inset_0_-1px_0_var(--color-border)]';

export const td = 'py-2 pr-2 align-top sm:pr-3';

/** Full-height view: a fixed toolbar above a scrolling table. */
export function TablePage({
  toolbar,
  toolbarClassName,
  children,
}: {
  toolbar: ReactNode;
  toolbarClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b bg-card">
        <div
          className={cn(
            'mx-auto flex w-full max-w-3xl flex-wrap justify-between gap-2 px-3 py-3 sm:px-4',
            toolbarClassName,
          )}
        >
          {toolbar}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto w-full max-w-3xl px-3 pb-4 sm:px-4">
          {children}
        </div>
      </div>
    </div>
  );
}

/** In place of the table when the search or filters leave nobody. */
export function NoMatch() {
  const { t } = useT();

  return (
    <EmptyState
      icon={SearchX}
      title={t('noMatch')}
      description={t('noFilterMatch')}
    />
  );
}

/** Clickable row tinted by gender; the first cell is the person's name. */
export function PersonRow({
  person,
  onSelect,
  actions,
  note,
  children,
}: {
  person: Person;
  onSelect: (id: string) => void;
  /** Last cell, e.g. a menu; using it does not select the row. */
  actions?: ReactNode;
  /** Extra line under the name. */
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <tr
      onClick={() => onSelect(person.id)}
      style={genderVars(person.gender)}
      className="cursor-pointer border-b transition-colors hover:bg-(--c-soft)"
    >
      <td className={td}>
        <span className="flex items-start gap-2">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-(--c)" />
          <span>
            <span className="whitespace-nowrap">{person.name}</span>
            <CourtesyName person={person} className="block text-xs" />
            {note}
          </span>
        </span>
      </td>
      {children}
      {actions && (
        // React events bubble through portals, so this covers menus too.
        <td className={`${td} w-8 pr-0`} onClick={(e) => e.stopPropagation()}>
          {actions}
        </td>
      )}
    </tr>
  );
}
