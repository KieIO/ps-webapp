import { test, expect, loginAs, logout } from '../fixtures/auth';
import { openProjectRowMenu } from './helpers';

/**
 * PM-24 (+ PM-29 UI slice) — Archive / Delete hidden for Project Manager
 * API 403 already covered in ps-be; this asserts role-gated UI chrome.
 */
test.describe('PM-24 PM Archive action hidden', () => {
  test('Archive and Delete actions absent for PM', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    // Sanity: Admin sees Archive (and typically Delete) once ⋯ menu is open
    await openProjectRowMenu(page);
    await expect(page.getByRole('button', { name: /^Archive / }).first()).toBeVisible({
      timeout: 30_000,
    });
    await logout(page);

    await loginAs(page, 'pm');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Create project/ })).toHaveCount(0);

    const pmActions = page.getByRole('button', { name: /^Actions for / });
    if ((await pmActions.count()) > 0) {
      await openProjectRowMenu(page);
      await expect(page.getByRole('button', { name: /^Archive / })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Unarchive / })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(0);
    } else {
      await expect(page.getByRole('button', { name: /^Archive / })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Unarchive / })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(0);
    }

    await page.goto('/projects/archived');
    await expect(page.getByRole('heading', { name: /Archived projects/ })).toBeVisible();
    const archivedActions = page.getByRole('button', { name: /^Actions for / });
    if ((await archivedActions.count()) > 0) {
      await openProjectRowMenu(page);
    }
    await expect(page.getByRole('button', { name: /^Archive / })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Unarchive / })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Delete / })).toHaveCount(0);
  });
});
