import { test, expect, loginAs, logout, expectSidebarHasDepartments } from '../fixtures/auth';

/**
 * DEPT-30 — Standalone Department management sidebar is hidden for all roles.
 * Manage departments via Catalog → Departments.
 */
test.describe('DEPT-30 Sidebar Department management by role', () => {
  test('standalone Department management nav hidden for all roles', async ({ page }) => {
    await loginAs(page, 'admin');
    await expectSidebarHasDepartments(page, false);
    await logout(page);

    await loginAs(page, 'head');
    await expectSidebarHasDepartments(page, false);
    await logout(page);

    await loginAs(page, 'pm');
    await expectSidebarHasDepartments(page, false);
  });
});
