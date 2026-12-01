import { test, expect, loginAs, expectSidebarHasTaskScores } from '../fixtures/auth';

/**
 * TSCORE-40 — Direct route gate for /settings/task-score
 * Standalone page is hidden (404). Blocked roles still hit 403 before that.
 */
test.describe('TSCORE-40 Route gate for /settings/task-score', () => {
  for (const role of ['pm', 'employee', 'creative_manager'] as const) {
    test(`${role} blocked from /settings/task-score → 403`, async ({ page }) => {
      await loginAs(page, role);
      await expectSidebarHasTaskScores(page, false);
      await page.goto('/settings/task-score');
      await expect(page).toHaveURL(/\/403/);
      await expect(page.getByText('Access denied')).toBeVisible();
    });
  }

  test('Admin direct /settings/task-score redirects to 404 (page hidden)', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/settings/task-score');
    await expect(page).toHaveURL(/\/404/);
  });
});
