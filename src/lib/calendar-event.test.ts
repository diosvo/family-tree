import { describe, expect, it } from 'vitest';

import {
  googleCalendarUrl,
  icsFile,
  memorialDates,
  shareText,
} from './calendar-event';
import { parseDate, toISODate } from './lunar';

import type { CalendarEvent } from './calendar-event';

const d = (iso: string) => parseDate(iso)!;

const birthday: CalendarEvent = {
  uid: 'birthday-p46',
  title: 'Sinh nhật Nguyễn Văn Nam',
  details: 'Sinh ngày 14/09/2005.',
  dates: [d('2027-09-14')],
  yearly: true,
};

const memorial: CalendarEvent = {
  uid: 'memorial-p1',
  title: 'Giỗ Nguyễn Văn An',
  details: 'Ngày 15-08 âm lịch, mỗi năm một khác; nhớ nhé',
  dates: memorialDates(15, 8, d('2024-09-10')).slice(0, 3),
  yearly: false,
};

const now = new Date(Date.UTC(2026, 9, 24, 1, 2, 3));

/** The file's lines, with folded lines joined back. */
const lines = (ics: string) => ics.replace(/\r\n /g, '').split('\r\n');

describe('memorialDates', () => {
  it('lists the next solar dates of a lunar day, one a year', () => {
    expect(
      memorialDates(15, 8, d('2024-09-10')).slice(0, 3).map(toISODate),
    ).toEqual(['2024-09-17', '2025-10-06', '2026-09-25']);
  });

  it('covers ten years by default, starting today if it falls today', () => {
    const dates = memorialDates(15, 8, d('2024-09-17'));
    expect(dates).toHaveLength(10);
    expect(toISODate(dates[0])).toBe('2024-09-17');
  });
});

describe('googleCalendarUrl', () => {
  it('opens an all-day event repeating every year for a birthday', () => {
    const url = new URL(googleCalendarUrl(birthday));

    expect(url.origin + url.pathname).toBe(
      'https://calendar.google.com/calendar/render',
    );

    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('text')).toBe(birthday.title);
    expect(url.searchParams.get('details')).toBe(birthday.details);
    expect(url.searchParams.get('dates')).toBe('20270914/20270915');
    expect(url.searchParams.get('recur')).toBe('RRULE:FREQ=YEARLY');
  });

  it('only adds the next date of a memorial, which moves every year', () => {
    const url = new URL(googleCalendarUrl(memorial));
    expect(url.searchParams.get('dates')).toBe('20240917/20240918');
    expect(url.searchParams.has('recur')).toBe(false);
  });
});

describe('shareText', () => {
  it('says what and when, then links to Google Calendar', () => {
    const [line, link] = shareText(birthday).split('\n');

    expect(line).toBe(
      'Sinh nhật Nguyễn Văn Nam: 14/09/2027. Sinh ngày 14/09/2005.',
    );

    expect(link).toBe(googleCalendarUrl(birthday));
  });
});

describe('icsFile', () => {
  it('is one repeating event with two reminders for a birthday', () => {
    const ics = icsFile(birthday, now);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);

    const l = lines(ics);
    expect(l.filter((x) => x === 'BEGIN:VEVENT')).toHaveLength(1);
    expect(l).toContain('UID:birthday-p46-0@gia-pha');
    expect(l).toContain('DTSTAMP:20261024T010203Z');
    expect(l).toContain('DTSTART;VALUE=DATE:20270914');
    expect(l).toContain('DTEND;VALUE=DATE:20270915');
    expect(l).toContain('RRULE:FREQ=YEARLY');
    expect(l).toContain('SUMMARY:Sinh nhật Nguyễn Văn Nam');

    expect(l.filter((x) => x.startsWith('TRIGGER:'))).toEqual([
      'TRIGGER:-PT15H',
      'TRIGGER:PT8H',
    ]);
  });

  it('is one event a year for a memorial, with text escaped', () => {
    const l = lines(icsFile(memorial, now));
    expect(l.filter((x) => x === 'BEGIN:VEVENT')).toHaveLength(3);
    expect(l).not.toContain('RRULE:FREQ=YEARLY');
    expect(l).toContain('UID:memorial-p1-2@gia-pha');
    expect(l).toContain('DTSTART;VALUE=DATE:20260925');

    expect(l).toContain(
      'DESCRIPTION:Ngày 15-08 âm lịch\\, mỗi năm một khác\\; nhớ nhé',
    );

    const escaped = lines(
      icsFile(
        { ...memorial, details: 'a\\b\nc', dates: memorial.dates.slice(0, 1) },
        now,
      ),
    );

    expect(escaped).toContain('DESCRIPTION:a\\\\b\\nc');
  });

  it('folds lines longer than 75 bytes, counting accented letters in bytes', () => {
    const long = { ...birthday, title: 'Đ'.repeat(60) };
    const raw = icsFile(long, now).split('\r\n');
    const bytes = (s: string) => new TextEncoder().encode(s).length;

    expect(raw.every((x) => bytes(x) <= 75)).toBe(true);
    expect(raw.some((x) => x.startsWith(' '))).toBe(true);
    expect(lines(icsFile(long, now))).toContain(`SUMMARY:${long.title}`);
  });
});
