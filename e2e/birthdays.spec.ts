import {
  expect,
  gotoApp,
  it,
  langButton,
  nav,
  openTab,
  panel,
  test,
} from './fixtures';

import type { Page } from '@playwright/test';

/*
 * The clock is fixed so the next 30 days hold a known set of seed birthdays:
 * from 1 Sep 2026, Lực (9 Sep), Nam (14 Sep), Thu (17 Sep) and Dũng (25 Sep).
 */

const rows = (app: Page) => app.locator('tbody tr');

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
    // en-GB writes September as "Sept"
    /^9 Sept?$/,
    '40',
    '8 days',
  ]);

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
    page.getByText('Upcoming death anniversaries (ngày giỗ)'),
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
  await expect(rows(page).first().locator('td').nth(1)).toHaveText('09-09');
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
