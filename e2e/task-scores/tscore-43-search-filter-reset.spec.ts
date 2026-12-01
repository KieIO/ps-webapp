import { test, expect, loginAs } from '../fixtures/auth';
import { openCatalogTaskScores, visibleSelectDropdown } from './helpers';

/**
 * TSCORE-43 — Search + group filter on Catalog task scores (no Reset chrome)
 */
test.describe('TSCORE-43 Search filter reset', () => {
  test('Admin can search and filter by group', async ({ page }) => {
    test.setTimeout(60_000);
    await loginAs(page, 'admin');
    await openCatalogTaskScores(page);

    await page.locator('#task-score-search').fill('Slides 1');
    await expect(page.getByText('Slides 1', { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('Convert 1', { exact: true })).toHaveCount(0);

    await page.locator('#task-score-search').clear();
    await expect(page.locator('#task-score-search')).toHaveValue('');

    await page.locator('#task-score-group-filter').click();
    const dropdown = visibleSelectDropdown(page);
    await expect(dropdown).toBeVisible();
    await dropdown
      .locator('.ant-select-item-option')
      .filter({ hasText: /^Quality control$/ })
      .click();
    await expect(page.getByText('QA 1', { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('Slides 1', { exact: true })).toHaveCount(0);
  });
});
