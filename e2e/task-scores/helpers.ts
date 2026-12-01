import { expect, type Locator, type Page } from '@playwright/test';

export const uniqueTaskScoreName = (prefix = 'E2E Score') =>
  `${prefix} ${Date.now().toString(36).slice(-6).toUpperCase()}`;

export const uniqueGroupLabel = (prefix = 'E2E Group') =>
  `${prefix} ${Date.now().toString(36).slice(-6).toUpperCase()}`;

export async function expectToast(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.locator('.ant-message-notice').filter({ hasText: text }).first()).toBeVisible({
    timeout: 15_000,
  });
}

export function visibleSelectDropdown(page: Page): Locator {
  return page
    .locator('.ant-select-dropdown:visible')
    .filter({ hasNot: page.locator('.ant-slide-up-leave') })
    .last();
}

/** Standalone `/settings/task-score` is hidden — manage via Catalog. */
export async function openCatalogTaskScores(page: Page): Promise<void> {
  await page.goto('/settings/titles');
  await page.getByRole('tab', { name: 'Task types & scores' }).click();
  await expect(page.getByRole('tab', { name: 'Task types & scores' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
}

export async function openCreateTaskDialog(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /Add task type/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/Create task|Add task/i)).toBeVisible();
  return dialog;
}

export async function selectFormAntOption(
  scope: Locator,
  page: Page,
  label: string,
  option: string | RegExp,
): Promise<void> {
  await scope.getByRole('combobox', { name: label }).click();
  const dropdown = visibleSelectDropdown(page);
  await expect(dropdown).toBeVisible();
  const optionLocator =
    typeof option === 'string'
      ? dropdown.locator('.ant-select-item-option').filter({ hasText: new RegExp(`^${option}$`) })
      : dropdown.locator('.ant-select-item-option').filter({ hasText: option });
  await optionLocator.first().click();
  await expect(dropdown).toBeHidden({ timeout: 10_000 });
}

export async function fillScore(dialog: Locator, score: number): Promise<void> {
  const input = dialog.getByRole('spinbutton', { name: 'Score' });
  await input.click();
  await input.fill(String(score));
}

/** Task type auto-fills from name, so both cells can match — prefer the row. */
export function taskScoreRow(page: Page, name: string): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('cell', { name, exact: true }) });
}
