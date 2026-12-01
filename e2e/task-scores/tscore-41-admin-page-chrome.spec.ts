import { test, expect, loginAs } from '../fixtures/auth';
import { openCatalogTaskScores } from './helpers';

/**
 * TSCORE-41 — Admin Catalog → Task types & scores chrome
 */
test.describe('TSCORE-41 Admin Task score page chrome', () => {
  test('Admin sees Catalog tab, columns, filters, and action buttons', async ({ page }) => {
    await loginAs(page, 'admin');
    await openCatalogTaskScores(page);

    await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add task type/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Manage groups/i })).toBeVisible();

    await expect(page.getByRole('columnheader', { name: 'Task type' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Group' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Department' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Score' })).toBeVisible();

    await expect(page.locator('#task-score-search')).toBeVisible();
    await expect(page.locator('#task-score-group-filter')).toBeVisible();
    await expect(page.locator('#task-score-department-filter')).toBeVisible();
    await expect(page.getByText(/of \d+ task types/i)).toBeVisible();
    await expect(page.getByText('Slides 1', { exact: true })).toBeVisible();
  });
});
