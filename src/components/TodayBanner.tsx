import { useEffect, useMemo, useRef, useState } from 'react';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';

import { useT } from '@/lib/i18n';
import { lunarLabel, toISODate } from '@/lib/lunar';
import { todayEvents } from '@/lib/today-events';
import { useStoredState } from '@/lib/use-stored-state';
import { cn } from '@/lib/utils';

import type { Person } from '@/lib/family-data';
import type { TodayEvent } from '@/lib/today-events';
import type { Codec } from '@/lib/use-stored-state';

/** Time each slide stays up, in ms. */
const SLIDE_MS = 5000;
/** Horizontal finger travel that counts as a swipe, in px. */
const SWIPE_PX = 40;
/** Stands in for the name while the sentence is translated. */
const NAME = '\u0000';

/** The day the banner was hidden, as "YYYY-MM-DD". */
const dayCodec: Codec<string> = { parse: (s) => s, serialize: (s) => s };

const iconBtn =
  'rounded p-1 text-muted-foreground hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10';

type Props = {
  people: Person[];
  /** Today on the client; null while hydrating. */
  now: Date | null;
  onSelect: (id: string) => void;
};

/**
 * Today's birthdays and death anniversaries as a slim carousel under the header.
 * - Slides every 5 s; hover or focus pauses it; arrows and swipes move by hand.
 * - Hidden until tomorrow once closed (per device).
 * - Renders nothing on a day without events.
 */
export function TodayBanner({ people, now, onSelect }: Props) {
  const { t } = useT();

  const events = useMemo(
    () => (now ? todayEvents(people, now) : []),
    [people, now],
  );

  const [hiddenOn, setHiddenOn] = useStoredState(
    'ft-banner-hidden',
    '',
    dayCodec,
  );

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = events.length;
  const current = count ? index % count : 0;

  useEffect(() => {
    if (paused || count < 2) return;

    const id = setTimeout(() => setIndex(current + 1), SLIDE_MS);

    return () => clearTimeout(id);
  }, [paused, count, current]);

  const today = now ? toISODate(now) : '';
  if (!count || hiddenOn === today) return null;

  const step = (by: number) => setIndex((current + by + count) % count);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('todayEvents')}
      className="relative overflow-hidden border-b"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX.current ?? 0);
        if (Math.abs(dx) > SWIPE_PX) step(dx < 0 ? 1 : -1);
      }}
    >
      <div
        className="flex transition-transform duration-500 motion-reduce:transition-none"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {events.map((e, i) => (
          <Slide
            key={`${e.kind}-${e.person.id}`}
            event={e}
            active={i === current}
            label={t('slideOf', { i: i + 1, n: count })}
            multi={count > 1}
            onSelect={onSelect}
          />
        ))}
      </div>

      <div className="absolute inset-y-0 right-2 flex items-center gap-0.5">
        {count > 1 && (
          <>
            <button
              onClick={() => step(-1)}
              aria-label={t('previous')}
              className={iconBtn}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-muted-foreground tabular-nums">
              {current + 1}/{count}
            </span>
            <button
              onClick={() => step(1)}
              aria-label={t('next')}
              className={iconBtn}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
        <button
          onClick={() => setHiddenOn(today)}
          aria-label={t('hideToday')}
          title={t('hideToday')}
          className={iconBtn}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

type SlideProps = {
  event: TodayEvent;
  active: boolean;
  label: string;
  /** Leaves room for the arrows and counter. */
  multi: boolean;
  onSelect: (id: string) => void;
};

/** One event: an icon, a sentence and the person's name as a link to the tree. */
function Slide({ event, active, label, multi, onSelect }: SlideProps) {
  const { t, lang } = useT();
  const birthday = event.kind === 'birthday';

  const sentence = birthday
    ? t('bannerBirthday', { name: NAME, age: event.age })
    : t('bannerMemorial', {
        name: NAME,
        d: lunarLabel(event.day, event.month, lang),
      });

  const [before, after] = sentence.split(NAME);

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={label}
      aria-hidden={!active}
      inert={!active}
      className={cn(
        'flex w-full shrink-0 items-center gap-2 py-2 pl-4 text-sm',
        multi ? 'pr-32' : 'pr-10',
        birthday
          ? 'bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
          : 'bg-muted text-foreground',
      )}
    >
      <span aria-hidden>{birthday ? '🎂' : '🕯️'}</span>
      <p className="line-clamp-2 min-w-0">
        {before}
        <button
          onClick={() => onSelect(event.person.id)}
          className="font-semibold underline-offset-2 hover:underline"
        >
          {event.person.name}
        </button>
        {after}
      </p>
    </div>
  );
}
