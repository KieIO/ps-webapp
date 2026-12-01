import { test, expect, loginAs } from '../fixtures/auth';
import { openCatalogDepartments } from './helpers';

/**
 * DEPT-31 — Admin opens Catalog → Departments list chrome
 */
test.describe('DEPT-31 Admin opens department management page', () => {
  test('admin sees Catalog departments tab, Add button, and seeded rows', async ({ page }) => {
    await loginAs(page, 'admin');
    await openCatalogDepartments(page);

    await expect(page).toHaveURL(/\/settings\/titles/);
    await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add department/ })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Department/i })).toBeVisible();
    await expect(page.getByText(/of \d+ departments/i)).toBeVisible();

    await expect(page.getByText('project', { exact: true })).toBeVisible();
    await expect(page.getByText('creative', { exact: true })).toBeVisible();
    await expect(page.getByText('admin', { exact: true })).toBeVisible();
  });
});
