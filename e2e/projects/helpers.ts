import { expect, type Page } from '@playwright/test';

/** Hover (or click) the row ⋯ trigger so action buttons mount in the menu. */
export async function openProjectRowMenu(page: Page, projectName?: string) {
  const trigger = projectName
    ? page.getByRole('button', { name: `Actions for ${projectName}`, exact: true })
    : page.getByRole('button', { name: /^Actions for / }).first();

  await expect(trigger).toBeVisible({ timeout: 30_000 });
  await trigger.hover();
  await expect(page.getByRole('menu').first()).toBeVisible({ timeout: 5_000 });
  return trigger;
}

/** Open the ⋯ menu then return a row-action button by aria-label. */
export async function projectRowAction(
  page: Page,
  name: string | RegExp,
  options?: { projectName?: string; exact?: boolean },
) {
  await openProjectRowMenu(page, options?.projectName);
  if (typeof name === 'string') {
    return page.getByRole('button', { name, exact: options?.exact ?? true });
  }
  return page.getByRole('button', { name }).first();
}
