import { CalendarOff } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Segmented } from '@/components/ui/segmented';
import { CALENDAR_VIEWS, memorialDates } from '@/lib/calendar-event';
import { isDeceased } from '@/lib/family-data';
import { useT } from '@/lib/i18n';
import {
  lunarDateLabel,
  lunarLabel,
  nextBirthday,
  nextMemorial,
  parseDate,
  solarDateLabel,
  solarLabel,
  solarToLunar,
} from '@/lib/lunar';
import { cn } from '@/lib/utils';

import { EventMenu } from './EventMenu';
import { NoMatch, PersonRow, TablePage, td, th } from './PersonTable';

import type { CalendarEvent, CalendarView } from '@/lib/calendar-event';
import type { Person } from '@/lib/family-data';
import type { Key, Lang } from '@/lib/i18n';
import type { ReactNode } from 'react';

/** Memorials this close are highlighted; birthdays further off are not listed. */
const SOON = 30;

type T = ReturnType<typeof useT>['t'];

type Row = {
  p: Person;
  days: number;
  /** The view's own cells, between the name and the days left. */
  cells: ReactNode;
  /** Built when the row menu opens: a memorial works out ten years of dates. */
  event: () => CalendarEvent;
};

type View = {
  /** Line above the table; none when the columns say it all. */
  heading?: Key;
  empty: Key;
  emptyHint: Key;
  /** Rows this many days away or closer are highlighted. */
  highlight: number;
  /** Header cells; `note` is a smaller line under the title. */
  columns: Array<{ label: Key; note?: Key; className?: string }>;
  rows: (people: Person[], now: Date, t: T, lang: Lang) => Row[];
};

const nowrap = `${td} whitespace-nowrap`;

const VIEWS: Record<CalendarView, View> = {
  memorials: {
    empty: 'noMemorials',
    emptyHint: 'noMemorialsHint',
    highlight: SOON,
    columns: [
      { label: 'diedOn', note: 'lunar' },
      { label: 'nextMemorial', note: 'solar' },
    ],
    rows: (people, now, t, lang) =>
      people.flatMap((p) => {
        const died = p.deathDate ? parseDate(p.deathDate) : undefined;
        if (!died) return [];

        const m = solarToLunar(died);
        const { days, date } = nextMemorial(m.day, m.month, now);
        const lunar = lunarLabel(m.day, m.month, lang);

        const cells = (
          <>
            <td className={nowrap}>{lunarDateLabel(m, lang)}</td>
            <td className={nowrap}>{solarDateLabel(date)}</td>
          </>
        );

        const event = () => ({
          uid: `memorial-${p.id}`,
          title: t('memorialEvent', { name: p.name }),
          details: t('memorialEventDetails', { d: lunar }),
          dates: memorialDates(m.day, m.month, now),
          yearly: false,
        });

        return [{ p, days, cells, event }];
      }),
  },
  birthdays: {
    heading: 'upcomingBirthdays',
    empty: 'noBirthdays',
    emptyHint: 'noBirthdaysHint',
    // Every birthday listed is soon; only today's stands out.
    highlight: 0,
    columns: [{ label: 'birthday' }, { label: 'turns' }],
    rows: (people, now, t, lang) =>
      people.flatMap((p) => {
        const born =
          !isDeceased(p) && p.birthDate ? parseDate(p.birthDate) : undefined;

        if (!born) return [];

        const { days, date, age } = nextBirthday(born, now);
        if (days > SOON) return [];

        const cells = (
          <>
            <td className={nowrap}>{solarLabel(date, lang)}</td>
            <td className={nowrap}>{age}</td>
          </>
        );

        const event = () => ({
          uid: `birthday-${p.id}`,
          title: t('birthdayEvent', { name: p.name }),
          details: t('birthdayEventDetails', { d: solarDateLabel(born) }),
          dates: [date],
          yearly: true,
        });

        return [{ p, days, cells, event }];
      }),
  },
};

type Props = {
  view: CalendarView;
  onView: (v: CalendarView) => void;
  people: Person[];
  /** `people` is narrowed by the search box. */
  searching: boolean;
  now: Date | null;
  onSelect: (id: string) => void;
};

/** Upcoming memorials or birthdays, soonest first, each with a row menu. */
export function CalendarTab({
  view,
  onView,
  people,
  searching,
  now,
  onSelect,
}: Props) {
  const { t, lang } = useT();
  const { heading, empty, emptyHint, highlight, columns, rows } = VIEWS[view];

  const upcoming = now
    ? rows(people, now, t, lang).sort((a, b) => a.days - b.days)
    : [];

  const todayLunar = now && solarToLunar(now);

  return (
    <TablePage
      toolbar={
        <>
          <div className="flex basis-full flex-wrap items-center justify-between gap-2">
            <Segmented
              value={view}
              onChange={onView}
              options={CALENDAR_VIEWS.map((v) => ({ value: v, label: t(v) }))}
            />
            {todayLunar && (
              <p className="text-xs text-muted-foreground">
                {t('todayLunar', {
                  d: lunarLabel(todayLunar.day, todayLunar.month, lang),
                })}
              </p>
            )}
          </div>
          {heading && <p className="text-sm">{t(heading, { n: SOON })}</p>}
        </>
      }
    >
      {now &&
        !upcoming.length &&
        (searching ? (
          <NoMatch />
        ) : (
          <EmptyState
            icon={CalendarOff}
            title={t(empty, { n: SOON })}
            description={t(emptyHint)}
          />
        ))}
      {upcoming.length > 0 && (
        <table className="w-full border-collapse text-[13px] sm:text-sm">
          <thead>
            <tr>
              <th className={`${th} py-2`}>{t('name')}</th>
              {columns.map((c) => (
                <th
                  key={c.label}
                  className={cn(th, 'py-2 sm:whitespace-nowrap', c.className)}
                >
                  {t(c.label)}
                  {c.note && (
                    <span className="block text-[11px] opacity-80">
                      {t(c.note)}
                    </span>
                  )}
                </th>
              ))}
              <th className={`${th} hidden py-2 text-right sm:table-cell`}>
                {t('daysLeft')}
              </th>
              <th className={`${th} py-2`}>
                <span className="sr-only">{t('actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {upcoming.map(({ p, days, cells, event }) => {
              const left = days === 0 ? t('today') : `${days} ${t('days')}`;

              const tone =
                days <= highlight
                  ? 'font-bold text-(--c)'
                  : 'text-muted-foreground';

              return (
                <PersonRow
                  key={p.id}
                  person={p}
                  onSelect={onSelect}
                  note={
                    <span className={cn('block text-xs sm:hidden', tone)}>
                      {left}
                    </span>
                  }
                  actions={<EventMenu event={event} />}
                >
                  {cells}
                  <td
                    className={cn(
                      nowrap,
                      'hidden text-right sm:table-cell',
                      tone,
                    )}
                  >
                    {left}
                  </td>
                </PersonRow>
              );
            })}
          </tbody>
        </table>
      )}
    </TablePage>
  );
}
