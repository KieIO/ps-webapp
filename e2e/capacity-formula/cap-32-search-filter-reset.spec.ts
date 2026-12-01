import { test, expect, loginAs } from '../fixtures/auth';
import { selectFilterById } from './helpers';

/**
 * CAP-32 / B3 — Search + group filter on formula page (catalog chrome)
 */
test.describe('CAP-32 Formula search filter reset', () => {
  test('Admin can search and filter by group', async ({ page }) => {
    test.setTimeout(60_000);
    await loginAs(page, 'admin');
    await page.goto('/settings/employee-capacity-formula');
    await expect(page.getByRole('heading', { name: /Employee capacity formula/i })).toBeVisible();

    await page.locator('#title-search').fill('JPE-1');
    await expect(page.getByText('JPE-1', { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('PM-1', { exact: true })).toHaveCount(0);

    await page.locator('#title-search').clear();
    await expect(page.locator('#title-search')).toHaveValue('');

    await selectFilterById(page, 'title-group-filter', /Manager/i);
    await expect(page.getByText('PM-1', { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('JPE-1', { exact: true })).toHaveCount(0);
  });
});
