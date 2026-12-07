import { CalendarOff, SearchX } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { isDeceased } from '@/lib/family-data';
import { useT } from '@/lib/i18n';
import { nextBirthday, parseDate, solarLabel } from '@/lib/lunar';

import { PersonRow, TablePage, td, th } from './PersonTable';

import type { Person } from '@/lib/family-data';
import type { ReactNode } from 'react';

/** Birthdays this close are listed. */
const WITHIN = 30;

type Props = {
  people: Person[];
  /** `people` is narrowed by the search box. */
  searching: boolean;
  now: Date | null;
  /** Switch between the calendar views, shown above the heading. */
  views: ReactNode;
  onSelect: (id: string) => void;
};

export function BirthdayList({
  people,
  searching,
  now,
  views,
  onSelect,
}: Props) {
  const { t, lang } = useT();

  const upcoming = now
    ? people
        .flatMap((p) => {
          const born =
            !isDeceased(p) && p.birthDate ? parseDate(p.birthDate) : undefined;

          return born ? [{ p, ...nextBirthday(born, now) }] : [];
        })
        .filter((b) => b.days <= WITHIN)
        .sort((a, b) => a.days - b.days)
    : [];

  return (
    <TablePage
      toolbar={
        <>
          {views}
          <p className="text-sm">{t('upcomingBirthdays', { n: WITHIN })}</p>
        </>
      }
    >
      {now &&
        !upcoming.length &&
        (searching ? (
          <EmptyState
            icon={SearchX}
            title={t('noMatch')}
            description={t('noFilterMatch')}
          />
        ) : (
          <EmptyState
            icon={CalendarOff}
            title={t('noBirthdays', { n: WITHIN })}
            description={t('noBirthdaysHint')}
          />
        ))}
      {upcoming.length > 0 && (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${th} py-2`}>{t('name')}</th>
              <th className={`${th} py-2 whitespace-nowrap`}>
                {t('birthday')}
              </th>
              <th className={`${th} py-2 whitespace-nowrap`}>{t('turns')}</th>
              <th className={`${th} py-2 text-right`}>{t('daysLeft')}</th>
            </tr>
          </thead>
          <tbody>
            {upcoming.map(({ p, days, date, age }) => (
              <PersonRow key={p.id} person={p} onSelect={onSelect}>
                <td className={`${td} whitespace-nowrap`}>
                  {solarLabel(date, lang)}
                </td>
                <td className={`${td} whitespace-nowrap`}>{age}</td>
                <td
                  className={`${td} text-right whitespace-nowrap ${days === 0 ? 'font-bold text-(--c)' : 'text-muted-foreground'}`}
                >
                  {days === 0 ? t('today') : `${days} ${t('days')}`}
                </td>
              </PersonRow>
            ))}
          </tbody>
        </table>
      )}
    </TablePage>
  );
}
