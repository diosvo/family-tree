import { describe, expect, it } from 'vitest';

import { todayEvents } from './today-events';

import type { Person } from './family-data';

const person = (id: string, o: Partial<Person> = {}): Person => ({
  id,
  name: id,
  gender: 'male',
  spouseIds: [],
  ...o,
});

// 1970-11-10 is 12/10 lunar; 12/10 lunar falls on 2026-11-20.
const an = person('an', { birthDate: '1900', deathDate: '1970-11-10' });
const nam = person('nam', { birthDate: '2005-11-20' });
const lan = person('lan', { birthDate: '1990-11-20', deathDate: '2020' });
const yearOnly = person('bao', { birthDate: '1950', deathDate: '1990' });
const people = [an, nam, lan, yearOnly];

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 9);

describe('todayEvents', () => {
  it('lists memorials and living birthdays that fall today, in data order', () => {
    expect(todayEvents(people, at(2026, 11, 20))).toEqual([
      { kind: 'memorial', person: an, day: 12, month: 10 },
      { kind: 'birthday', person: nam, age: 21 },
    ]);
  });

  it('is empty on a day without events', () => {
    expect(todayEvents(people, at(2026, 11, 21))).toEqual([]);
  });

  it('skips the dead and year-only dates', () => {
    expect(todayEvents([lan, yearOnly], at(2026, 11, 20))).toEqual([]);
  });
});
