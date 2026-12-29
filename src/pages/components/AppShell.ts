import { Page, Locator, expect } from '@playwright/test';
import { getLogger } from '@utils/logger';

const log = getLogger('AppShell');

/** Khung ứng dụng sau đăng nhập: thanh menu bên trái, menu tài khoản, đăng xuất. */
export class AppShell {
  readonly adminMenu: Locator;
  constructor(private readonly page: Page) {
    this.adminMenu = page.getByRole('button', { name: 'Quản trị hệ thống', exact: true });
  }

  /**
   * Mở một mục menu bên trái. `groups` là chuỗi nút nhóm cần mở theo thứ tự (chỉ bấm khi nhóm đang đóng, tránh đóng nhầm).
   * Ví dụ: openNav('Người dùng', 'Quản trị nhà trường'), openNav('Học sinh', 'Cơ cấu trường học').
   */
  async openNav(name: string, ...groups: string[]): Promise<void> {
    const link = this.page.getByRole('link', { name, exact: true });
    await link.waitFor({ state: 'visible', timeout: 2000 }).catch(() => undefined);
    if (!(await link.isVisible())) {
      for (const g of groups) {
        const btn = this.page.getByRole('button', { name: g, exact: true });
        await btn.first().waitFor({ state: 'visible', timeout: 5000 });
        if ((await btn.first().getAttribute('aria-expanded')) !== 'true') await btn.first().click();
      }
    }
    await link.click();
  }

  /** Mở mục con của “Quản trị hệ thống” (Quản trị nền tảng, SUPER_ADMIN). */
  async openAdminLink(name: string): Promise<void> {
    await expect(this.adminMenu).toBeVisible();
    await this.openNav(name, 'Quản trị hệ thống');
  }

  async expectNoAdminMenu(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');
    await expect(this.adminMenu).toBeHidden();
  }

  /** Mở menu tài khoản ở góc trên. DOM chưa được cung cấp: thử lần lượt các cách phổ biến. */
  private async openAccountMenu(): Promise<void> {
    // DOM thật: thẻ tài khoản có role=menu, tên chứa họ tên (vd “Quản trị hệ thống platform”). Thử từng menu cho tới khi thấy mục Đăng xuất.
    const logoutItem = this.page.getByRole('menuitem', { name: /Đăng xuất/i });
    await this.page.getByRole('menu').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
    const menus = await this.page.getByRole('menu').all();
    for (const m of menus) {
      if (!(await m.isVisible().catch(() => false))) continue;
      await m.click().catch(() => undefined);
      if (await logoutItem.first().isVisible().catch(() => false)) return;
      await this.page.keyboard.press('Escape');
    }
    const candidates = [
      this.page.getByTestId('account-menu'),
      this.page.getByRole('button', { name: /tài khoản|account|hồ sơ|profile/i }),
      this.page.locator('header').getByRole('button').last(),
    ];
    for (const c of candidates) {
      if (await c.first().isVisible().catch(() => false)) { await c.first().click(); return; }
    }
    throw new Error('Không tìm thấy menu tài khoản ở góc trên – cần DOM thanh header để chốt locator trong AppShell.openAccountMenu()');
  }

  /** Menu tài khoản: mục “Thông tin cá nhân”, “Đổi mật khẩu”, “Đăng xuất”. */
  async openProfileMenuItem(name: 'Thông tin cá nhân' | 'Đổi mật khẩu'): Promise<void> {
    const item = this.page.getByRole('menuitem', { name });
    if (!(await item.isVisible().catch(() => false))) await this.openAccountMenu();
    await item.click();
  }

  async logout(): Promise<void> {
    const item = this.page.getByRole('menuitem', { name: /Đăng xuất/i })
      .or(this.page.getByRole('button', { name: /Đăng xuất/i }))
      .or(this.page.getByRole('link', { name: /Đăng xuất/i })).first();
    if (!(await item.isVisible().catch(() => false))) await this.openAccountMenu();
    log.info('Bấm Đăng xuất');
    await item.click();
  }
}
