import { test as base, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { TenantPage } from '@pages/TenantPage';
import { PlaceCatalogPage } from '@pages/PlaceCatalogPage';
import { LibraryCatalogPage } from '@pages/LibraryCatalogPage';
import { AppShell } from '@pages/components/AppShell';
import { getLogger, Logger } from '@utils/logger';
import { env } from '@config/env';

interface Fixtures {
  log: Logger;
  loginPage: LoginPage;
  shell: AppShell;
  tenantPage: TenantPage;
  placePage: PlaceCatalogPage;
  libPage: LibraryCatalogPage;
  /** Fixture tự chạy: ghi log đầu/cuối test và đính kèm screenshot vào báo cáo khi test fail. */
  _lifecycle: void;
}

export const test = base.extend<Fixtures>({
  log: async ({}, use, testInfo) => { await use(getLogger(testInfo.title.slice(0, 40))); },
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  shell: async ({ page }, use) => { await use(new AppShell(page)); },
  tenantPage: async ({ page }, use) => { await use(new TenantPage(page)); },
  placePage: async ({ page }, use) => { await use(new PlaceCatalogPage(page)); },
  libPage: async ({ page }, use) => { await use(new LibraryCatalogPage(page)); },

  _lifecycle: [async ({ page }, use, testInfo) => {
    const log = getLogger('lifecycle');
    testInfo.skip(!env.baseUrl, 'Chưa cấu hình BASE_URL trong file .env (xem .env.example)');
    log.info(`BẮT ĐẦU: ${testInfo.titlePath.join(' › ')}`);
    await use();
    const failed = testInfo.status !== testInfo.expectedStatus;
    if (failed) {
      const shot = await page.screenshot({ fullPage: true }).catch(() => undefined);
      if (shot) await testInfo.attach('screenshot-khi-fail', { body: shot, contentType: 'image/png' });
      log.error(`KẾT THÚC (${testInfo.status}): ${testInfo.title}`);
    } else {
      log.info(`KẾT THÚC (${testInfo.status}): ${testInfo.title}`);
    }
  }, { auto: true }],
});

export { expect };

/** Gắn mã testcase của workbook TestCase_QLTNDDT để truy vết. */
export function tc(...ids: string[]): void {
  for (const id of ids) base.info().annotations.push({ type: 'TestCase', description: id });
}

/** Ca chưa tự động hóa được: ghi vào báo cáo dưới dạng skipped kèm lý do. */
export function notAutomated(id: string, title: string, reason: string): void {
  test(`[${id}] ${title}`, { tag: '@manual' }, async () => {
    tc(id);
    test.skip(true, `Chưa tự động hóa: ${reason}`);
  });
}
