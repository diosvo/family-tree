import { useState } from 'react';

import {
  BellRing,
  CalendarPlus,
  Check,
  EllipsisVertical,
  Share2,
} from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { googleCalendarUrl, icsFile, shareText } from '@/lib/calendar-event';
import { useFamily } from '@/lib/family-store';
import { useT } from '@/lib/i18n';
import { downloadFile } from '@/lib/utils';

import type { CalendarEvent } from '@/lib/calendar-event';

type Props = {
  /** Called when the menu opens, as building the event can take some work. */
  event: () => CalendarEvent;
};

/** Menu to share a date or put it in one's own calendar. */
export function EventMenu({ event }: Props) {
  const { t } = useT();

  // Non-modal: leaves the page free of aria-hidden while the trigger keeps focus.
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={t('actions')}
        className="-my-1 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <EllipsisVertical className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <EventMenuItems build={event} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Mounted while the menu is open, so the event is built then. */
function EventMenuItems({ build }: { build: () => CalendarEvent }) {
  const { t } = useT();
  const { reportError } = useFamily();
  const [event] = useState(build);
  const [copied, setCopied] = useState(false);

  /** Save the event as a file that calendar apps open. */
  const download = () =>
    downloadFile(
      `${event.title.replace(/[\\/:*?"<>|]/g, '')}.ics`,
      icsFile(event, new Date()),
      'text/calendar',
    );

  /**
   * The phone's share sheet sends the message from the person's own phone;
   * elsewhere the text is copied, and the menu stays open to say so.
   */
  const share = (e: Event) => {
    const text = shareText(event);

    if (typeof navigator.share === 'function') {
      navigator.share({ title: event.title, text }).catch((error: unknown) => {
        // Closing the share sheet is not an error.
        if (!(error instanceof DOMException && error.name === 'AbortError'))
          reportError(error);
      });

      return;
    }

    e.preventDefault();

    navigator.clipboard
      .writeText(text)
      .then(() => setCopied(true), reportError);
  };

  return (
    <>
      <DropdownMenuItem onSelect={share} className="items-start">
        {copied ? <Check className="mt-0.5" /> : <Share2 className="mt-0.5" />}
        <span>
          {t('share')}
          <span className="block text-xs text-muted-foreground">
            {copied ? t('copied') : t('shareHint')}
          </span>
        </span>
      </DropdownMenuItem>
      <DropdownMenuItem asChild>
        <a href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
          <CalendarPlus /> {t('addToGoogle')}
        </a>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={download} className="items-start">
        <BellRing className="mt-0.5" />
        <span>
          {t('getReminders')}
          <span className="block text-xs text-muted-foreground">
            {t('getRemindersHint')}
          </span>
        </span>
      </DropdownMenuItem>
    </>
  );
}
