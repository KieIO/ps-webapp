import { test, expect, loginAs, logout } from '../fixtures/auth';
import { openProjectRowMenu } from './helpers';

/**
 * PM-52 — Evaluate control hidden for roles without EDIT_PROJECT (Employee)
 * UI-only: Employee must not see star Evaluate actions on `/projects`.
 * Note: EDIT_PROJECT is Head/Admin only. PM difficulty allowlist is API PM-54 / UI PM-54.
 */
test.describe('PM-52 Evaluate button by role', () => {
  test('Evaluate visible for Admin/Head; hidden for Employee', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await openProjectRowMenu(page);
    await expect(page.getByRole('button', { name: /^Evaluate / }).first()).toBeVisible({
      timeout: 30_000,
    });
    await logout(page);

    await loginAs(page, 'head');
    await page.goto('/projects');
    await openProjectRowMenu(page);
    await expect(page.getByRole('button', { name: /^Evaluate / }).first()).toBeVisible({
      timeout: 30_000,
    });
    await logout(page);

    await loginAs(page, 'employee');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    const employeeActions = page.getByRole('button', { name: /^Actions for / });
    if ((await employeeActions.count()) > 0) {
      await openProjectRowMenu(page);
    }
    await expect(page.getByRole('button', { name: /^Evaluate / })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(0);
  });
});
