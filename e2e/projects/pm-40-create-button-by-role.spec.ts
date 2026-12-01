import { test, expect, loginAs, logout } from '../fixtures/auth';

/**
 * PM-40 — Create button visible only for Head
 * UI: "Create project" gated by CREATE_PROJECT, temporarily hidden for Admin.
 */
test.describe('PM-40 Create button by role', () => {
  test('Create project visible for Head; hidden for Admin/PM/Employee', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Create project/ })).toHaveCount(0);
    await logout(page);

    await loginAs(page, 'head');
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: /Create project/ })).toBeVisible();
    await logout(page);

    await loginAs(page, 'pm');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Create project/ })).toHaveCount(0);
    await logout(page);

    await loginAs(page, 'employee');
    await page.goto('/projects');
    await expect(page.getByRole('button', { name: /Create project/ })).toHaveCount(0);
  });
});
