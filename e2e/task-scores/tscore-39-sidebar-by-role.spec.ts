import { test, expect, loginAs, logout, expectSidebarHasTaskScores } from '../fixtures/auth';

/**
 * TSCORE-39 — Standalone Task types & scores sidebar is hidden for all roles.
 * Manage via Catalog → Task types & scores.
 */
test.describe('TSCORE-39 Sidebar Task types & scores by role', () => {
  test('standalone Task types & scores nav hidden for all roles', async ({ page }) => {
    test.setTimeout(90_000);
    await loginAs(page, 'admin');
    await expect(page.locator('aside').getByRole('menuitem', { name: /\bSettings\b/ })).toBeVisible(
      {
        timeout: 15_000,
      },
    );
    await expectSidebarHasTaskScores(page, false);
    await logout(page);

    await loginAs(page, 'pm');
    await expectSidebarHasTaskScores(page, false);
  });
});
