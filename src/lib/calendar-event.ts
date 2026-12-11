import { nextMemorial, solarDateLabel, toISODate } from './lunar';

/** Views of the Calendar tab, each its own `?tab=`; the tab opens the first. */
export const CALENDAR_VIEWS = ['memorials', 'birthdays'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** An all-day event to put in someone's own calendar. */
export type CalendarEvent = {
  /** Same for every download, so importing again updates instead of duplicating. */
  uid: string;
  title: string;
  details: string;
  /** Days it falls on, soonest first. */
  dates: Date[];
  /** Repeats on the same solar day every year (birthdays). */
  yearly: boolean;
};

/** Years of a lunar anniversary in one calendar file. */
const MEMORIAL_YEARS = 10;

const dayAfter = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);

/** A date as calendars write it: "20261024". */
const compact = (d: Date) => toISODate(d).replaceAll('-', '');

/**
 * Solar dates of a lunar anniversary for the coming years: it moves every
 * year, so no repeat rule can describe it.
 */
export function memorialDates(day: number, month: number, now: Date) {
  const dates: Date[] = [];

  for (let from = now; dates.length < MEMORIAL_YEARS;) {
    const { date } = nextMemorial(day, month, from);
    dates.push(date);
    from = dayAfter(date);
  }

  return dates;
}

/** Link that opens Google Calendar's new-event form for the next date. */
export function googleCalendarUrl({
  title,
  details,
  dates,
  yearly,
}: CalendarEvent) {
  const [first] = dates as [Date];

  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details,
    dates: `${compact(first)}/${compact(dayAfter(first))}`,
  });

  if (yearly) q.set('recur', 'RRULE:FREQ=YEARLY');

  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Message to send someone: what, when, and a link to add it to Google Calendar. */
export function shareText(e: CalendarEvent) {
  return `${e.title}: ${solarDateLabel(e.dates[0])}. ${e.details}\n${googleCalendarUrl(e)}`;
}

/** Text values escape backslashes, commas, semicolons and newlines. */
const escape = (s: string) =>
  s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

const encoder = new TextEncoder();

/** Lines over 75 bytes go on as lines starting with a space. */
function fold(line: string) {
  const parts = [''];
  let size = 0;

  for (const ch of line) {
    const n = encoder.encode(ch).length;
    // The space starting each later line counts too.
    const limit = parts.length === 1 ? 75 : 74;

    if (size + n > limit) {
      parts.push('');
      size = 0;
    }

    parts[parts.length - 1] += ch;
    size += n;
  }

  return parts.join('\r\n ');
}

const alarm = (trigger: string, title: string) => [
  'BEGIN:VALARM',
  'ACTION:DISPLAY',
  `DESCRIPTION:${escape(title)}`,
  `TRIGGER:${trigger}`,
  'END:VALARM',
];

/**
 * iCalendar file (RFC 5545) for Apple Calendar, Outlook and the like, which
 * remind at 9:00 the day before and 8:00 on the day.
 */
export function icsFile(e: CalendarEvent, now: Date) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const dates = e.yearly ? e.dates.slice(0, 1) : e.dates;

  const events = dates.flatMap((d, i) => [
    'BEGIN:VEVENT',
    `UID:${e.uid}-${i}@gia-pha`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(d)}`,
    `DTEND;VALUE=DATE:${compact(dayAfter(d))}`,
    ...(e.yearly ? ['RRULE:FREQ=YEARLY'] : []),
    `SUMMARY:${escape(e.title)}`,
    `DESCRIPTION:${escape(e.details)}`,
    ...alarm('-PT15H', e.title),
    ...alarm('PT8H', e.title),
    'END:VEVENT',
  ]);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gia Pha//Family Tree//EN',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
