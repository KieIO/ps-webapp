import { test, expect, loginAs } from '../fixtures/auth';

/**
 * TITLE-38 / A1+B1 — Catalog page tabs, Job titles columns, create chrome (Admin)
 */
test.describe('TITLE-38 Catalog page tabs + create chrome', () => {
  test('Admin sees catalog tabs, Job titles columns, and create buttons', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/settings/titles');

    await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Job titles' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Job levels' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Job title groups' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Departments' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Clients' })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Task types & scores' })).toBeVisible();

    await expect(page.getByRole('button', { name: /Add job title/ })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Code' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Job title' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Job level' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Job title group' })).toBeVisible();

    await page.getByRole('tab', { name: 'Job levels' }).click();
    await expect(page.getByRole('button', { name: /Add job level/ })).toBeVisible();

    await page.getByRole('tab', { name: 'Job title groups' }).click();
    await expect(page.getByRole('button', { name: /Add job title group/ })).toBeVisible();
  });
});
