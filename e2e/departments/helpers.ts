import { expect, type Locator, type Page } from '@playwright/test';
import { slugifyDepartmentCode } from '../../src/features/departments/utils/slugifyDepartmentCode';

export const uniqueDeptName = (prefix = 'E2E Dept') =>
  `${prefix} ${Date.now().toString(36).slice(-6).toUpperCase()}`;

export const expectedCodeForName = (name: string) => slugifyDepartmentCode(name);

/** Standalone `/settings/departments` is hidden — manage via Catalog. */
export async function openCatalogDepartments(page: Page): Promise<void> {
  await page.goto('/settings/titles');
  await page.getByRole('tab', { name: 'Departments' }).click();
  await expect(page.getByRole('tab', { name: 'Departments' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
}

export async function openCreateDepartmentDialog(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /Add department/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Create department|Add department/i)).toBeVisible();
  return dialog;
}

export async function expectToast(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.locator('.ant-message-notice').filter({ hasText: text }).first()).toBeVisible({
    timeout: 15_000,
  });
}

/** Catalog Departments cell stacks name + code — match text, not exact cell name. */
export async function expectDepartmentListed(
  page: Page,
  name: string,
  code?: string,
): Promise<void> {
  await expect(page.getByText(name, { exact: true })).toBeVisible();
  if (code) {
    await expect(page.getByText(code, { exact: true })).toBeVisible();
  }
}

/** Shared ConfirmModal (`Modal.confirm`) — distinct from an already-open form dialog. */
export async function confirmDeleteDialog(page: Page): Promise<Locator> {
  const dialog = page.locator('.ant-modal-confirm').last();
  await expect(dialog).toBeVisible();
  return dialog;
}
