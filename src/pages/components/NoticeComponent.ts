import { Page, Locator, expect } from '@playwright/test';
import { loadJson } from '@utils/data-loader';
import { getLogger } from '@utils/logger';

interface MessageMap { [code: string]: { text: string; note?: string } }
const messages = loadJson<MessageMap>('messages.json');
const log = getLogger('Notice');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Vùng thông báo (toast / alert / thông báo trong form).
 * Nội dung mong đợi lấy từ test-data/messages.json (so khớp một phần, không phân biệt hoa/thường).
 * Mã chưa có nội dung: chỉ kiểm tra có thông báo hiện ra.
 */
export class NoticeComponent {
  readonly area: Locator;
  constructor(private readonly page: Page) {
    this.area = page.getByTestId('notice')
      .or(page.getByRole('alert'))
      .or(page.getByRole('status'))
      .or(page.locator('[data-sonner-toast]'))
      .first();
  }

  async expectMessage(code: string): Promise<void> {
    const text = messages[code]?.text ?? '';
    if (!text) {
      log.warn(`${code}: chưa có nội dung trong test-data/messages.json – chỉ kiểm tra có thông báo hiện ra`);
      await expect(this.area, `Phải có thông báo cho ${code}`).toBeVisible();
      return;
    }
    await expect(this.page.getByText(new RegExp(esc(text), 'i')).first(), `Thông báo ${code} chứa “${text}”`).toBeVisible();
  }

  /** Thông báo tuỳ ý theo nội dung (regex). */
  async expectText(re: RegExp): Promise<void> {
    await expect(this.page.getByText(re).first()).toBeVisible();
  }
}
