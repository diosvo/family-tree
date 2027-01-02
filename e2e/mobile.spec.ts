import { PEOPLE, expect, it, nav, panel, treeNode } from './fixtures';

import type { Page } from '@playwright/test';

/*
 * Phone layout (run by the "mobile" project on a Pixel 7): the tree starts on
 * the root at a readable zoom, the panel and dialogs sit at the bottom, and
 * tables drop secondary columns.
 */

/** The tree's current zoom, read from the viewport transform. */
const zoom = (app: Page) =>
  app
    .locator('.react-flow__viewport')
    .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);

it('the tree opens on the root at a readable zoom', async ({ app }) => {
  await expect(treeNode(app, PEOPLE.an.id)).toBeInViewport();
  await expect.poll(() => zoom(app)).toBeGreaterThanOrEqual(0.5);
  await expect(app.getByRole('button', { name: 'Main tree' })).toBeVisible();
});

it('a tapped card opens a short panel; "More" shows the relatives', async ({
  app,
}) => {
  await treeNode(app, PEOPLE.an.id).tap();
  const p = panel(app);

  await expect(p.getByRole('heading', { level: 2 })).toContainText(
    PEOPLE.an.name,
  );

  await expect(p.getByText('Children', { exact: true })).toBeHidden();
  await p.getByRole('button', { name: 'More' }).tap();
  await expect(p.getByText('Children', { exact: true })).toBeVisible();
});

it('"Suggest" opens a bottom sheet that the close button dismisses', async ({
  app,
}) => {
  await treeNode(app, PEOPLE.an.id).tap();
  await panel(app).getByRole('button', { name: 'Suggest', exact: true }).tap();

  const sheet = app.getByRole('dialog');
  await expect(sheet).toBeVisible();
  const box = (await sheet.boundingBox())!;
  const height = app.viewportSize()!.height;
  expect(Math.round(box.y + box.height)).toBe(height);

  await sheet.getByRole('button', { name: 'Close' }).tap();
  await expect(sheet).toBeHidden();
});

it('folding and reopening children keeps the tree readable', async ({
  app,
}) => {
  const an = treeNode(app, PEOPLE.an.id);
  // The phone's starting zoom fits two 220px cards across the canvas
  const width = await app.locator('.react-flow').evaluate((e) => e.clientWidth);
  const readable = Math.min(1, Math.max(0.5, width / 440));

  await an.getByRole('button', { name: 'Hide children' }).tap();
  await expect(treeNode(app, PEOPLE.duc.id)).toHaveCount(0);
  await an.getByRole('button', { name: /^Show \d+ more children$/ }).tap();
  await expect(treeNode(app, PEOPLE.duc.id)).toBeVisible();

  // Framing the family never zooms out past the phone's starting zoom
  await expect.poll(() => zoom(app)).toBeGreaterThanOrEqual(readable - 0.01);
});

it('the Library drops the "Died" column on a phone', async ({ app }) => {
  await nav(app).getByRole('button', { name: 'Library' }).tap();

  await expect(
    app.getByRole('columnheader', { name: 'Name', exact: true }),
  ).toBeVisible();

  await expect(
    app.getByRole('columnheader', { name: 'Died', exact: true }),
  ).toBeHidden();
});

it('the Calendar keeps names on one line and shows the days left under them', async ({
  app,
}) => {
  await nav(app).getByRole('button', { name: 'Calendar' }).tap();

  const row = app.locator('tbody tr').filter({ hasText: PEOPLE.an.name });

  await expect(
    app.getByRole('columnheader', { name: 'Days left' }),
  ).toBeHidden();

  await expect(row.locator('td').first()).toContainText(/\d+ days|Today/);

  // The name sits on one line and the table fits the screen
  const name = row.getByText(PEOPLE.an.name, { exact: true });
  expect((await name.boundingBox())!.height).toBeLessThan(24);

  const [table, screen] = await app.evaluate(() => [
    document.querySelector('table')!.scrollWidth,
    document.documentElement.clientWidth,
  ]);

  expect(table).toBeLessThanOrEqual(screen);
});
