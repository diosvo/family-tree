import {
  PEOPLE,
  downloadReminders,
  expect,
  googleLink,
  it,
  langButton,
  nav,
  openRowMenu,
  openTab,
  panel,
  rows,
  test,
} from './fixtures';

import type { Locator } from '@playwright/test';

/** Anniversaries this close are highlighted (CalendarTab's SOON). */
const SOON = 30;

/** The days left; the last cell holds the row menu. */
const daysCell = (row: Locator) => row.locator('td:nth-last-child(2)');

const parseDays = (text: string) =>
  text.trim() === 'Today' ? 0 : Number.parseInt(text, 10);

test.beforeEach(async ({ app }) => {
  await openTab(app, 'Calendar');
});

it('shows today in the lunar calendar and the columns', async ({ app }) => {
  await expect(app.locator('.react-flow')).toBeHidden();

  await expect(
    app.getByText(/^Today is \d{1,2} [A-Z][a-z]{2} in the lunar calendar$/),
  ).toBeVisible();

  await expect(app.locator('thead').getByRole('columnheader')).toHaveText(
    [
      'Name',
      'Date of death Lunar',
      'Next anniversary Solar',
      'Days left',
      'Actions',
    ],
    { useInnerText: true },
  );
});

it('lists people with a full date of death, soonest first', async ({ app }) => {
  await expect(rows(app).first()).toBeVisible();

  const texts = await daysCell(rows(app)).allTextContents();

  const days = texts.map(parseDays);

  expect(days.length).toBeGreaterThan(0);
  expect(days.every(Number.isFinite)).toBe(true);
  expect(days).toEqual([...days].sort((a, b) => a - b));
  expect(days.at(-1)).toBeLessThan(366);

  // An died on 10 Nov 1970 (12/10/1970 lunar); his row also shows the next solar date
  const an = rows(app).filter({ hasText: PEOPLE.an.name });
  await expect(an).toHaveCount(1);
  await expect(an.locator('td').nth(1)).toHaveText('12/10/1970');
  await expect(an.locator('td').nth(2)).toHaveText(/^\d{2}\/\d{2}\/\d{4}$/);

  // Only a year of death is known for nobody here; a living person never shows
  await expect(rows(app).filter({ hasText: PEOPLE.bao.name })).toHaveCount(0);
});

it(`anniversaries within ${SOON} days are highlighted, later ones muted`, async ({
  app,
}) => {
  await expect(rows(app).first()).toBeVisible();
  const n = await rows(app).count();

  for (let i = 0; i < n; i++) {
    const cell = daysCell(rows(app).nth(i));
    const days = parseDays(await cell.innerText());

    if (days <= SOON) await expect(cell).toHaveClass(/font-bold/);
    else await expect(cell).toHaveClass(/text-muted-foreground/);
  }
});

it('clicking a row opens the person on the tree', async ({ app }) => {
  const an = rows(app).filter({ hasText: PEOPLE.an.name });
  await an.click();

  await expect(nav(app).getByRole('button', { name: 'Tree' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await expect(panel(app).getByRole('heading', { level: 2 })).toContainText(
    PEOPLE.an.name,
  );

  await expect(panel(app)).toContainText('1900 – 12/10/1970 (lunar)');
});

it('the row menu offers the next memorial and ten years of reminders', async ({
  app,
}) => {
  await openRowMenu(app, PEOPLE.an.name);

  const href = await googleLink(app);

  expect(href.searchParams.get('text')).toBe(
    `Death anniversary of ${PEOPLE.an.name}`,
  );

  // The lunar day moves every year, so Google only gets the next one
  expect(href.searchParams.get('dates')).toMatch(/^\d{8}\/\d{8}$/);
  expect(href.searchParams.has('recur')).toBe(false);

  const { text } = await downloadReminders(app);
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(10);
  expect(text).toContain('BEGIN:VALARM');

  await expect(app.locator('.react-flow')).toBeHidden();
});

it('Vietnamese shows the columns and dates with slashes', async ({ app }) => {
  await langButton(app, 'vi').click();

  await expect(app.locator('thead').getByRole('columnheader')).toHaveText(
    [
      'Họ tên',
      'Ngày mất Âm lịch',
      'Ngày giỗ sắp tới Dương lịch',
      'Còn lại',
      'Thao tác',
    ],
    { useInnerText: true },
  );

  await expect(
    app.getByText(/^Hôm nay là \d{2}\/\d{2} âm lịch$/),
  ).toBeVisible();

  await expect(rows(app).first().locator('td').nth(1)).toHaveText(
    /^\d{2}\/\d{2}\/\d{4}$/,
  );
});

it('the search box filters the list', async ({ app }) => {
  const box = app.getByRole('textbox', { name: /^Search/ });

  await box.fill(PEOPLE.an.name);
  await expect(app.getByTestId('search-results')).toBeHidden();
  await expect(rows(app)).toHaveCount(1);
  await expect(rows(app).first()).toContainText(PEOPLE.an.name);

  // Đức died in 1995.
  await box.fill('1995');
  await expect(rows(app)).toHaveCount(1);
  await expect(rows(app).first()).toContainText(PEOPLE.duc.name);

  await box.fill('zzz-nobody');
  await expect(app.locator('table')).toBeHidden();
  await expect(app.getByRole('status')).toContainText('No match');
});

it('the row menu leaves the page visible to screen readers', async ({
  app,
}) => {
  await openRowMenu(app, PEOPLE.an.name);
  await expect(app.getByRole('menuitem').first()).toBeVisible();

  await expect(app.locator('[aria-hidden="true"]:has(table)')).toHaveCount(0);

  await app.keyboard.press('Escape');
  await expect(app.getByRole('menu')).toBeHidden();
});
