import { test as base, expect, type Page } from '@playwright/test';

/** Seed-dev roles used by UM UI smoke (password shared unless overridden). */
export type SeedRole = 'admin' | 'pm' | 'employee' | 'head' | 'creative_head' | 'creative_manager';

export interface SeedAccount {
  email: string;
  password: string;
  role: SeedRole;
}

const defaultPassword = process.env.E2E_PASSWORD ?? 'ps123';

/** Credentials via env — seed passwords in docs are OK as fixtures. */
export const SEED_ACCOUNTS: Record<SeedRole, SeedAccount> = {
  admin: {
    role: 'admin',
    email: process.env.E2E_ADMIN_EMAIL ?? 'admin@pokeslide.dev',
    password: process.env.E2E_ADMIN_PASSWORD ?? defaultPassword,
  },
  pm: {
    role: 'pm',
    email: process.env.E2E_PM_EMAIL ?? 'pm@pokeslide.dev',
    password: process.env.E2E_PM_PASSWORD ?? defaultPassword,
  },
  employee: {
    role: 'employee',
    email: process.env.E2E_EMPLOYEE_EMAIL ?? 'employee@pokeslide.dev',
    password: process.env.E2E_EMPLOYEE_PASSWORD ?? defaultPassword,
  },
  head: {
    role: 'head',
    email: process.env.E2E_HEAD_EMAIL ?? 'head@pokeslide.dev',
    password: process.env.E2E_HEAD_PASSWORD ?? defaultPassword,
  },
  creative_head: {
    role: 'creative_head',
    email: process.env.E2E_CREATIVE_HEAD_EMAIL ?? 'creative-head@pokeslide.dev',
    password: process.env.E2E_CREATIVE_HEAD_PASSWORD ?? defaultPassword,
  },
  creative_manager: {
    role: 'creative_manager',
    email: process.env.E2E_CREATIVE_MANAGER_EMAIL ?? 'creative-manager@pokeslide.dev',
    password: process.env.E2E_CREATIVE_MANAGER_PASSWORD ?? defaultPassword,
  },
};

export async function loginAs(page: Page, role: SeedRole): Promise<void> {
  const account = SEED_ACCOUNTS[role];
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 30_000 });
}

export async function logout(page: Page): Promise<void> {
  // Avatar dropdown in TopHeader
  await page
    .locator('header')
    .getByRole('button')
    .filter({ has: page.locator('.ant-avatar') })
    .click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login/);
}

/**
 * Sidebar helpers — Ant Design Menu accessible names include icon aria
 * (e.g. "user Users"), so match by substring rather than exact label.
 */
export async function expectSidebarHasUsers(page: Page, visible: boolean): Promise<void> {
  const users = page.locator('aside').getByRole('menuitem', { name: /\bUsers\b/ });
  if (visible) {
    await expect(users).toBeVisible();
  } else {
    await expect(users).toHaveCount(0);
  }
}

export async function expectSidebarHasRoles(page: Page, visible: boolean): Promise<void> {
  const aside = page.locator('aside');
  const settings = aside.getByRole('menuitem', { name: /\bSettings\b/ });
  const rolesItem = aside.getByRole('menuitem', { name: /Roles & Permissions/ });

  if (!visible) {
    // Settings submenu may be absent entirely for PM/employee, or present without Roles.
    if ((await settings.count()) === 0) {
      await expect(rolesItem).toHaveCount(0);
      return;
    }
    // Open submenu if closed
    const expanded = await settings.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await settings.click();
    }
    await expect(rolesItem).toHaveCount(0);
    return;
  }

  await expect(settings).toBeVisible();
  const expanded = await settings.getAttribute('aria-expanded');
  if (expanded !== 'true') {
    await settings.click();
  }
  await expect(rolesItem).toBeVisible();
}

/** Open Settings submenu if present; returns false when Settings nav is absent. */
async function openSettingsSubmenu(page: Page): Promise<boolean> {
  const settings = page.locator('aside').getByRole('menuitem', { name: /\bSettings\b/ });
  if ((await settings.count()) === 0) return false;
  const expanded = await settings.getAttribute('aria-expanded');
  if (expanded !== 'true') {
    await settings.click();
  }
  return true;
}

async function ensureSettingsOpen(page: Page): Promise<boolean> {
  return openSettingsSubmenu(page);
}

/** Open Task management submenu (Project Tasks / Non-project children). */
async function openTaskManagementSubmenu(page: Page): Promise<boolean> {
  const taskMgmt = page.locator('aside').getByRole('menuitem', { name: /Task management/ });
  if ((await taskMgmt.count()) === 0) return false;
  const expanded = await taskMgmt.getAttribute('aria-expanded');
  if (expanded !== 'true') {
    await taskMgmt.click();
  }
  return true;
}

/** Projects nav — default MANAGE_PROJECTS for all seed roles. */
export async function expectSidebarHasProjects(page: Page, visible: boolean): Promise<void> {
  const projects = page.locator('aside').getByRole('menuitem', { name: /\bProjects\b/ });
  if (visible) {
    await expect(projects).toBeVisible();
  } else {
    await expect(projects).toHaveCount(0);
  }
}

/**
 * Settings → Department management sidebar entry.
 * Standalone nav is hidden (Catalog → Departments); keep helper for “not visible” checks.
 */
export async function expectSidebarHasDepartments(page: Page, visible: boolean): Promise<void> {
  const aside = page.locator('aside');
  const settings = aside.getByRole('menuitem', { name: /\bSettings\b/ });
  const deptItem = aside.getByRole('menuitem', { name: /Department management/ });

  // Page is hidden from nav; never expect the standalone item.
  if (visible) {
    throw new Error(
      'Department management sidebar item is hidden — use Catalog → Departments instead',
    );
  }

  if ((await settings.count()) === 0) {
    await expect(deptItem).toHaveCount(0);
    return;
  }
  const expanded = await settings.getAttribute('aria-expanded');
  if (expanded !== 'true') {
    await settings.click();
  }
  await expect(deptItem).toHaveCount(0);
}

export async function expectSidebarHasTitleManagement(page: Page, visible: boolean): Promise<void> {
  const aside = page.locator('aside');
  const item = aside.getByRole('menuitem', { name: /\bCatalog\b/ });

  if (!visible) {
    if (!(await openSettingsSubmenu(page))) {
      await expect(item).toHaveCount(0);
      return;
    }
    await expect(item).toHaveCount(0);
    return;
  }

  await expect(aside.getByRole('menuitem', { name: /\bSettings\b/ })).toBeVisible();
  await openSettingsSubmenu(page);
  await expect(item).toBeVisible();
}

/** Capacity formula — same MANAGE_TITLES gate as Title management. */

export async function expectSidebarHasCapacityFormula(page: Page, visible: boolean): Promise<void> {
  const aside = page.locator('aside');
  const item = aside.getByRole('menuitem', { name: /Capacity formula/ });

  if (!visible) {
    if (!(await openSettingsSubmenu(page))) {
      await expect(item).toHaveCount(0);
      return;
    }
    await expect(item).toHaveCount(0);
    return;
  }

  await expect(aside.getByRole('menuitem', { name: /\bSettings\b/ })).toBeVisible();
  await openSettingsSubmenu(page);
  await expect(item).toBeVisible();
}

export async function expectSidebarHasClientManagement(
  page: Page,
  visible: boolean,
): Promise<void> {
  const aside = page.locator('aside');
  const settings = aside.getByRole('menuitem', { name: /\bSettings\b/ });
  const clientsItem = aside.getByRole('menuitem', { name: /Client management/ });

  if (!visible) {
    if ((await settings.count()) === 0) {
      await expect(clientsItem).toHaveCount(0);
      return;
    }
    const expanded = await settings.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await settings.click();
    }
    await expect(clientsItem).toHaveCount(0);
    return;
  }

  await expect(settings).toBeVisible();
  const expanded = await settings.getAttribute('aria-expanded');
  if (expanded !== 'true') {
    await settings.click();
  }
  await expect(clientsItem).toBeVisible();
}

/**
 * Settings → Task types & scores sidebar entry.
 * Standalone nav is hidden (Catalog → Task types & scores); keep for “not visible” checks.
 */
export async function expectSidebarHasTaskScores(page: Page, visible: boolean): Promise<void> {
  const aside = page.locator('aside');
  const item = aside.getByRole('menuitem', { name: /Task types & scores/ });

  if (visible) {
    throw new Error(
      'Task types & scores sidebar item is hidden — use Catalog → Task types & scores instead',
    );
  }

  const hasSettings = await ensureSettingsOpen(page);
  if (!hasSettings) {
    await expect(item).toHaveCount(0);
    return;
  }
  await expect(item).toHaveCount(0);
}

export async function expectSidebarHasTaskNav(page: Page, visible: boolean): Promise<void> {
  const aside = page.locator('aside');
  const projectTasks = aside.getByRole('menuitem', { name: /Project Tasks/ });
  const nonProject = aside.getByRole('menuitem', { name: /Non-project tasks/ });

  if (!visible) {
    await expect(projectTasks).toHaveCount(0);
    await expect(nonProject).toHaveCount(0);
    return;
  }

  const opened = await openTaskManagementSubmenu(page);
  expect(opened).toBe(true);
  await expect(projectTasks).toBeVisible();
  await expect(nonProject).toBeVisible();
}

type AuthFixtures = {
  loginAsRole: (role: SeedRole) => Promise<void>;
};

export const test = base.extend<AuthFixtures>({
  loginAsRole: async ({ page }, use) => {
    await use(async (role) => {
      await loginAs(page, role);
    });
  },
});

export { expect };
