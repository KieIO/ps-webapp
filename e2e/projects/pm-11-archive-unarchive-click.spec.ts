import { test, expect, loginAs, logout } from '../fixtures/auth';
import { projectRowAction } from './helpers';

/**
 * PM-11 / PM-13 — Archive + Unarchive click flow (UI)
 * API CRUD/authz already covered in ps-be ProjectMgmt tests.
 * UI: Modal.confirm "Lưu trữ" / "Khôi phục" gated by ARCHIVE_PROJECT.
 *
 * Note: use exact aria-label match — "Unarchive X" would substring-match "Archive X".
 */
test.describe('PM-11/13 Archive + Unarchive click', () => {
  test('Admin archives from active list then unarchives from archived list', async ({ page }) => {
    await loginAs(page, 'admin');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

    const archiveBtn = await projectRowAction(page, /^Archive /, { exact: false });
    await expect(archiveBtn).toBeVisible({ timeout: 30_000 });
    const aria = await archiveBtn.getAttribute('aria-label');
    expect(aria).toBeTruthy();
    const projectName = aria!.replace(/^Archive /, '');

    await archiveBtn.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).click();
    await expect(page.getByText('Project archived')).toBeVisible();

    await page.locator('#project-search').fill(projectName);
    // Row (and its ⋯ menu) leave the active list after archive.
    await expect(
      page.getByRole('button', { name: `Actions for ${projectName}`, exact: true }),
    ).toHaveCount(0, { timeout: 15_000 });

    await page.goto('/projects/archived');
    await expect(page.getByRole('heading', { name: /Archived projects/ })).toBeVisible();
    await page.locator('#project-search').fill(projectName);

    const unarchiveBtn = await projectRowAction(page, `Unarchive ${projectName}`, {
      projectName,
    });
    await expect(unarchiveBtn).toBeVisible({ timeout: 15_000 });
    await expect(
      page.getByRole('button', { name: `Archive ${projectName}`, exact: true }),
    ).toHaveCount(0);

    await unarchiveBtn.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Restore' }).click();
    await expect(page.getByText('Project restored')).toBeVisible();

    await page.goto('/projects');
    await page.locator('#project-search').fill(projectName);
    const restoredArchive = await projectRowAction(page, `Archive ${projectName}`, {
      projectName,
    });
    await expect(restoredArchive).toBeVisible({ timeout: 15_000 });
  });

  test('Head can open Archive confirm on active list', async ({ page }) => {
    await loginAs(page, 'head');
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

    const archiveBtn = await projectRowAction(page, /^Archive /, { exact: false });
    await expect(archiveBtn).toBeVisible({ timeout: 30_000 });
    await archiveBtn.click();
    const confirm = page.getByRole('dialog').getByRole('button', { name: 'Archive' });
    await expect(confirm).toBeVisible({ timeout: 10_000 });
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toHaveCount(0);
    await logout(page);
  });
});
