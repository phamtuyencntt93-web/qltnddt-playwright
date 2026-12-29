import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { NoticeComponent } from './components/NoticeComponent';
import { env } from '@config/env';

/** S-SYS-07 – Đăng nhập. Locator theo DOM thật của hệ thống test (không có ô “Mã Trường chính”). */
export class LoginPage extends BasePage {
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly showPassword: Locator;
  readonly hidePassword: Locator;
  readonly notice: NoticeComponent;

  constructor(page: Page) {
    super(page);
    this.username = page.getByRole('textbox', { name: 'Tên đăng nhập' });
    this.password = page.getByLabel('Mật khẩu', { exact: true }).or(page.getByRole('textbox', { name: 'Mật khẩu' })).first();
    this.submit = page.getByRole('button', { name: 'Đăng nhập', exact: true });
    this.showPassword = page.getByRole('button', { name: 'Hiện mật khẩu' });
    this.hidePassword = page.getByRole('button', { name: 'Ẩn mật khẩu' });
    this.notice = new NoticeComponent(page);
  }

  async open(): Promise<void> {
    await this.goto(env.loginPath);
    await expect(this.submit).toBeVisible();
  }

  async fillForm(user: string, pass: string): Promise<void> {
    await this.step('Điền form đăng nhập', async () => {
      await this.fill(this.username, user, 'Tên đăng nhập');
      await this.fill(this.password, pass, 'Mật khẩu');
    });
  }

  async login(user: string, pass: string): Promise<void> {
    await this.fillForm(user, pass);
    await this.click(this.submit, 'Đăng nhập');
  }

  async loginWithEnter(user: string, pass: string): Promise<void> {
    await this.fillForm(user, pass);
    await this.step('Nhấn Enter ở ô mật khẩu', async () => { await this.password.press('Enter'); });
  }

  async expectLoggedIn(): Promise<void> {
    await expect(this.page).not.toHaveURL(/dang-nhap/);
  }

  async expectStillOnLogin(): Promise<void> {
    await expect(this.page).toHaveURL(/dang-nhap/);
    await expect(this.submit).toBeVisible();
  }

  /** Mật khẩu được che: type=password, hoặc kiểu text nhưng bị che bằng CSS. */
  async isPasswordMasked(): Promise<boolean> {
    return this.password.evaluate((el) => {
      const i = el as HTMLInputElement;
      const sec = (getComputedStyle(i) as unknown as Record<string, string>)['webkitTextSecurity'];
      return i.type === 'password' || (!!sec && sec !== 'none');
    });
  }
}
