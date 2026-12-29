import { Page, Locator, expect, test } from '@playwright/test';
import { getLogger, Logger } from '@utils/logger';

/**
 * Lớp nền của mọi Page Object: giữ Page, logger và các thao tác dùng chung.
 * Chỉ dùng auto-waiting của Playwright – không có sleep/timeout cứng.
 */
export abstract class BasePage {
  protected readonly log: Logger;

  constructor(readonly page: Page) {
    this.log = getLogger(this.constructor.name);
  }

  /** Bọc một thao tác thành step trong báo cáo và ghi log. */
  protected async step<T>(title: string, body: () => Promise<T>): Promise<T> {
    this.log.info(title);
    return test.step(title, body);
  }

  async goto(path = '/'): Promise<void> {
    await this.step(`Mở ${path}`, async () => { await this.page.goto(path); });
  }

  protected async fill(target: Locator, value: string, name: string): Promise<void> {
    await this.step(`Nhập “${name}”`, async () => { await target.fill(value); });
  }

  protected async click(target: Locator, name: string): Promise<void> {
    await this.step(`Bấm “${name}”`, async () => { await target.click(); });
  }

  async expectUrlContains(fragment: string | RegExp): Promise<void> {
    await expect(this.page).toHaveURL(fragment);
  }
}
