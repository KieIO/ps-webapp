import { test, expect, loginAs, logout } from '../fixtures/auth';

/**
 * TASK-44 / 27 / 28 — Create button visible only for PM on /tasks/project
 * UI: "Create task" gated by CREATE_TASK; temporarily hidden for Admin on project list.
 */
test.describe('TASK-44 Create button by role', () => {
  test('Create task visible for PM; hidden for Admin/Head/Employee/CH/CM (TASK-27/28)', async ({
    page,
  }) => {
    await loginAs(page, 'admin');
    await page.goto('/tasks/project');
    await expect(page.getByRole('heading', { name: 'Project Tasks' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Create task/ })).toHaveCount(0);
    await logout(page);

    await loginAs(page, 'pm');
    await page.goto('/tasks/project');
    await expect(page.getByRole('button', { name: /Create task/ })).toBeVisible();
    await logout(page);

    await loginAs(page, 'head');
    await page.goto('/tasks/project');
    await expect(page.getByRole('heading', { name: 'Project Tasks' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Create task/ })).toHaveCount(0);
    await logout(page);

    await loginAs(page, 'employee');
    await page.goto('/tasks/project');
    await expect(page.getByRole('button', { name: /Create task/ })).toHaveCount(0);
    await logout(page);

    await loginAs(page, 'creative_head');
    await page.goto('/tasks/project');
    await expect(page.getByRole('button', { name: /Create task/ })).toHaveCount(0);
    await logout(page);

    await loginAs(page, 'creative_manager');
    await page.goto('/tasks/project');
    await expect(page.getByRole('button', { name: /Create task/ })).toHaveCount(0);
  });
});
