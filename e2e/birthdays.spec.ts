import {
  downloadReminders,
  expect,
  googleLink,
  gotoApp,
  it,
  langButton,
  nav,
  openRowMenu,
  openTab,
  panel,
  rows,
  test,
} from './fixtures';

import type { Page } from '@playwright/test';

/*
 * The clock is fixed so the next 30 days hold a known set of seed birthdays:
 * from 1 Sep 2026, Lực (9 Sep), Nam (14 Sep), Thu (17 Sep) and Dũng (25 Sep).
 */

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 8, 1, 9));
  await gotoApp(page);
  await openTab(page, 'Calendar');
  await page.getByRole('button', { name: 'Birthdays' }).click();
});

it('shows the Birthdays view under the Calendar tab', async ({ page }) => {
  await expect(
    nav(page).getByRole('button', { name: 'Calendar' }),
  ).toHaveAttribute('aria-current', 'page');

  await expect(page.getByRole('button', { name: 'Birthdays' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await expect(page.getByText('Birthdays in the next 30 days')).toBeVisible();

  await expect(page.locator('thead').getByRole('columnheader')).toHaveText([
    'Name',
    'Birthday',
    'Turns',
    'Days left',
    'Actions',
  ]);
});

it('lists living people born in the next 30 days, soonest first', async ({
  page,
}) => {
  await expect(rows(page)).toHaveCount(4);

  await expect(rows(page).locator('td:first-child')).toContainText([
    'Mai Văn Lực',
    'Nguyễn Văn Nam',
    'Lý Thị Thu',
    'Nguyễn Văn Dũng',
  ]);

  await expect(rows(page).first().locator('td')).toHaveText([
    /Mai Văn Lực/,
    '9 Sep',
    '40',
    '8 days',
    '',
  ]);

  // Only a birthday today would stand out
  await expect(rows(page).first().locator('td').nth(3)).toHaveClass(
    /text-muted-foreground/,
  );

  // Lan was born on 5 Sep but has died
  await expect(rows(page).filter({ hasText: 'Phạm Thị Lan' })).toHaveCount(0);
});

it('the switch goes back to the memorials and keeps it in the URL', async ({
  page,
}) => {
  await expect(page).toHaveURL(/tab=birthdays/);

  await page.getByRole('button', { name: 'Memorials' }).click();
  await expect(page).toHaveURL(/tab=memorials/);

  await expect(
    page.getByRole('columnheader', { name: 'Next anniversary' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Birthdays' }).click();
  await expect(page).toHaveURL(/tab=birthdays/);
  await expect(rows(page)).toHaveCount(4);
});

it('clicking a row opens the person on the tree', async ({ page }) => {
  await rows(page).filter({ hasText: 'Nguyễn Văn Nam' }).click();

  await expect(nav(page).getByRole('button', { name: 'Tree' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText(
    'Nguyễn Văn Nam',
  );
});

it('Vietnamese shows dates as day-month', async ({ page }) => {
  await langButton(page, 'vi').click();
  await expect(page.getByText('Sinh nhật trong 30 ngày tới')).toBeVisible();
  await expect(rows(page).first().locator('td').nth(1)).toHaveText('09/09');
});

it('the search box filters the list', async ({ page }) => {
  const box = page.getByRole('textbox', { name: /^Search/ });

  await box.fill('Nguyễn Văn');
  await expect(rows(page)).toHaveCount(2);

  // Ngọc's birthday (18 Oct) is more than 30 days away
  await box.fill('Phạm Thị Ngọc');
  await expect(page.locator('table')).toBeHidden();
  await expect(page.getByRole('status')).toContainText('No match');
});

it('the row menu adds the birthday to a calendar without opening the person', async ({
  page,
}) => {
  await openRowMenu(page, 'Nguyễn Văn Nam');

  const href = await googleLink(page);
  expect(href.hostname).toBe('calendar.google.com');
  expect(href.searchParams.get('text')).toBe('Nguyễn Văn Nam’s birthday');
  expect(href.searchParams.get('dates')).toBe('20260914/20260915');
  expect(href.searchParams.get('recur')).toBe('RRULE:FREQ=YEARLY');

  const ics = await downloadReminders(page);
  expect(ics.name).toBe('Nguyễn Văn Nam’s birthday.ics');
  expect(ics.text).toContain('DTSTART;VALUE=DATE:20260914');
  expect(ics.text).toContain('RRULE:FREQ=YEARLY');

  await expect(page.getByRole('menu')).toBeHidden();

  await expect(
    nav(page).getByRole('button', { name: 'Calendar' }),
  ).toHaveAttribute('aria-current', 'page');
});

const NAM_TEXT =
  'Nguyễn Văn Nam’s birthday: 14/09/2026. Born 14/09/2005.\nhttps://calendar.google.com/';

const shareNam = async (page: Page) => {
  await openRowMenu(page, 'Nguyễn Văn Nam');
  await page.getByRole('menuitem', { name: /^Share/ }).click();
};

it('Share opens the phone’s share sheet with the message', async ({ page }) => {
  await page.evaluate(() => {
    const w = window as unknown as { shared: ShareData[] };
    w.shared = [];

    navigator.share = (data?: ShareData) => {
      w.shared.push(data!);

      return Promise.resolve();
    };
  });

  await shareNam(page);

  const shared = await page.evaluate(
    () => (window as unknown as { shared: ShareData[] }).shared,
  );

  expect(shared).toHaveLength(1);
  expect(shared[0].title).toBe('Nguyễn Văn Nam’s birthday');
  expect(shared[0].text?.startsWith(NAM_TEXT)).toBe(true);
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(page.getByRole('alert')).toBeHidden();
});

it('Share copies the message where the browser cannot share', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  await page.evaluate(() =>
    Object.defineProperty(navigator, 'share', { value: undefined }),
  );

  await shareNam(page);

  await expect(
    page.getByRole('menuitem', { name: /Copied — paste it into a message/ }),
  ).toBeVisible();

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.startsWith(NAM_TEXT)).toBe(true);
});

it('a birthday today stands out', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 8, 9, 9));
  await page.reload();

  const days = rows(page).first().locator('td').nth(3);
  await expect(days).toHaveText('Today');
  await expect(days).toHaveClass(/font-bold/);

  await expect(rows(page).nth(1).locator('td').nth(3)).toHaveClass(
    /text-muted-foreground/,
  );
});
