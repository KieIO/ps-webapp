import { expect, type Locator, type Page } from '@playwright/test';

export function visibleSelectDropdown(page: Page): Locator {
  return page
    .locator('.ant-select-dropdown:visible')
    .filter({ hasNot: page.locator('.ant-slide-up-leave') })
    .last();
}

export async function selectFilterById(
  page: Page,
  selectId: string,
  option: string | RegExp,
): Promise<void> {
  await page.locator(`#${selectId}`).click();
  const dropdown = visibleSelectDropdown(page);
  await expect(dropdown).toBeVisible();
  await dropdown.getByText(option).first().click();
}

export function titleRow(page: Page, code: string): Locator {
  return page.getByRole('row').filter({ has: page.getByText(code, { exact: true }) });
}

/** Capacity/day then CM/QL ratio spinbuttons in an editable formula row. */
export function capacityInputs(row: Locator): { capacity: Locator; ratio: Locator } {
  const inputs = row.locator('.ant-input-number-input');
  return { capacity: inputs.nth(0), ratio: inputs.nth(1) };
}

/** CM task points column (Level, Group, Capacity, Ratio, Points). */
export function specialistPointsCell(row: Locator): Locator {
  return row.locator('td').nth(4);
}

export async function setCapacityField(page: Page, input: Locator, value: number): Promise<void> {
  const current = await input.inputValue();
  if (current === String(value)) return;

  // Ant InputNumber often ignores locator.fill() for React onChange — type instead.
  await input.click();
  await input.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a');
  await input.pressSequentially(String(value), { delay: 20 });
  await input.press('Enter');
  await expect(input).toHaveValue(String(value));

  const save = page.getByRole('button', { name: /Save changes/i });
  await expect(save).toBeEnabled();
  await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes('/job-titles/') &&
        res.url().includes('/capacity') &&
        res.request().method() === 'PATCH' &&
        res.status() < 400,
      { timeout: 15_000 },
    ),
    save.click(),
  ]);
  await expect(save).toBeDisabled({ timeout: 15_000 });
}

export const formatPointsVi = (value: number) => value.toLocaleString('vi-VN');
