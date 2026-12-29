import { isDeceased } from './family-data';
import { memorialOf, nextBirthday, nextMemorial, parseDate } from './lunar';

import type { Person } from './family-data';

export type TodayEvent =
  | { kind: 'birthday'; person: Person; age: number }
  | { kind: 'memorial'; person: Person; day: number; month: number };

function birthdayToday(p: Person, now: Date): TodayEvent | undefined {
  const born = !isDeceased(p) && p.birthDate ? parseDate(p.birthDate) : null;
  if (!born) return undefined;

  const { days, age } = nextBirthday(born, now);

  return days === 0 ? { kind: 'birthday', person: p, age } : undefined;
}

function memorialToday(p: Person, now: Date): TodayEvent | undefined {
  const m = memorialOf(p.deathDate);
  if (!m || nextMemorial(m.day, m.month, now).days !== 0) return undefined;

  return { kind: 'memorial', person: p, ...m };
}

/**
 * Events that fall on `now`, in data order:
 * - Birthdays of living people with a full date of birth.
 * - Death anniversaries (lunar) of people with a full date of death.
 */
export const todayEvents = (people: Person[], now: Date): TodayEvent[] =>
  people.flatMap((p) =>
    [birthdayToday(p, now), memorialToday(p, now)].filter((e) => !!e),
  );
