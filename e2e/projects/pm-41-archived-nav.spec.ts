import { test, expect, loginAs } from '../fixtures/auth';
import { openProjectRowMenu } from './helpers';

/**
 * PM-41 — Active ↔ Archived navigation + Archive vs Unarchive chrome
 */
test.describe('PM-41 Active ↔ Archived navigation', () => {
  test('Admin can open archived list and return; actions swap by view', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

    // Active view: Archive available, Unarchive not (exact — Unarchive would match /^Archive /)
    await openProjectRowMenu(page);
    await expect(page.getByRole('button', { name: /^Archive / }).first()).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole('button', { name: /^Unarchive / })).toHaveCount(0);

    await page.getByRole('link', { name: /Archived/ }).click();
    await expect(page).toHaveURL(/\/projects\/archived/);
    await expect(page.getByRole('heading', { name: /Archived projects/ })).toBeVisible();

    // Archived view: no Archive-* buttons (Unarchive uses separate aria-label prefix)
    const archivedActions = page.getByRole('button', { name: /^Actions for / });
    if ((await archivedActions.count()) > 0) {
      await openProjectRowMenu(page);
      await expect(page.getByRole('button', { name: /^Archive / })).toHaveCount(0);
    } else {
      await expect(page.getByRole('button', { name: /^Archive / })).toHaveCount(0);
    }

    await page.getByRole('link', { name: /Back to projects/ }).click();
    await expect(page).toHaveURL(/\/projects\/?$/);
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  });
});
