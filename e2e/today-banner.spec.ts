import { PEOPLE, expect, gotoApp, it, openTab } from './fixtures';

import type { Lang } from './fixtures';
import type { Page } from '@playwright/test';

/*
 * Fixed days in the seed data:
 * - 9 Sep 2026: Mai Văn Lực turns 40.
 * - 20 Nov 2026: Nguyễn Văn An's death anniversary (12/10 lunar).
 * - 10 Sep 2026: no events.
 */

const LUC = { id: 'p44', name: 'Mai Văn Lực' };

const banner = (page: Page) =>
  page.getByRole('region', { name: /^(Today|Hôm nay)$/ });

async function openOn(page: Page, date: Date, lang: Lang = 'en') {
  await page.clock.setFixedTime(date);
  await gotoApp(page, lang);
}

it('wishes a happy birthday and opens the person from their name', async ({
  page,
}) => {
  await openOn(page, new Date(2026, 8, 9, 9));

  await expect(banner(page)).toHaveText(
    `🎂Happy birthday, ${LUC.name} – 40 today!`,
  );

  // A single event needs no arrows
  await expect(banner(page).getByRole('button', { name: 'Next' })).toHaveCount(
    0,
  );

  await banner(page).getByRole('button', { name: LUC.name }).click();
  await expect(page).toHaveURL(new RegExp(`person=${LUC.id}`));
});

it('remembers the dead on their lunar death anniversary, in Vietnamese', async ({
  page,
}) => {
  await openOn(page, new Date(2026, 10, 20, 9), 'vi');

  await expect(banner(page)).toHaveText(
    `🕯️Tưởng nhớ ${PEOPLE.an.name} – hôm nay là ngày giỗ (12/10 ÂL)`,
  );
});

it('stays on every tab until closed, then hides until tomorrow', async ({
  page,
}) => {
  await openOn(page, new Date(2026, 8, 9, 9));

  await openTab(page, 'Library');
  await expect(banner(page)).toBeVisible();

  await banner(page)
    .getByRole('button', { name: 'Hide until tomorrow' })
    .click();

  await expect(banner(page)).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);

  // A new day brings it back
  await page.clock.setFixedTime(new Date(2026, 10, 20, 9));
  await page.reload();
  await expect(banner(page)).toBeVisible();
});

it('is absent on a day without events', async ({ page }) => {
  await openOn(page, new Date(2026, 8, 10, 9));

  await expect(page.locator('.react-flow')).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
});
