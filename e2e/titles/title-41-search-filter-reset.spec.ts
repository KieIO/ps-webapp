import { test, expect, loginAs } from '../fixtures/auth';
import { selectFilterById } from './helpers';

/**
 * TITLE-41 — Job titles search + level/group filters (catalog chrome)
 */
test.describe('TITLE-41 Search and filter', () => {
  test('Admin can search and filter by level/group', async ({ page }) => {
    test.setTimeout(60_000);
    await loginAs(page, 'admin');
    await page.goto('/settings/titles');
    await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Job titles' })).toBeVisible();

    await page.locator('#title-search').fill('JPE-1');
    await expect(page.getByRole('cell', { name: 'JPE-1', exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('cell', { name: 'PM-1', exact: true })).toHaveCount(0);

    await page.locator('#title-search').clear();
    await expect(page.locator('#title-search')).toHaveValue('');

    await selectFilterById(page, 'title-level-filter', /^Junior$/);
    await expect(page.getByRole('cell', { name: 'JPE-1', exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.getByRole('cell', { name: 'Junior Project Executive Level 1', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('cell', { name: 'PM-1', exact: true })).toHaveCount(0);

    await page.locator('#title-level-filter').locator('.ant-select-clear').click();
    await selectFilterById(page, 'title-group-filter', /^Manager$/);
    await expect(page.getByRole('cell', { name: 'PM-1', exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('cell', { name: 'JPE-1', exact: true })).toHaveCount(0);

    await page.locator('#title-group-filter').locator('.ant-select-clear').click();
    await expect(page.getByRole('cell', { name: 'JPE-1', exact: true })).toBeVisible({
      timeout: 15_000,
    });
  });
});
