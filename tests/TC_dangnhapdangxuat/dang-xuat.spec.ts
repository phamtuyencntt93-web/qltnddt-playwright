import { test, expect, tc } from '@fixtures/test';
import { account, env, hasAccount } from '@config/env';

/**
 * Sheet TK-01_CN02_Dang_nhap_dang_xuat – phần Đăng xuất (TC_CN02_33…48).
 * Mỗi test tự đăng nhập phiên RIÊNG (không dùng phiên đã lưu) để việc đăng xuất không làm hỏng phiên của các test khác.
 * Dùng tài khoản TENANT_ADMIN; các phiên mở ra đều được đóng bằng chính thao tác đăng xuất.
 */
test.describe('TK-01 / SYS-CN-02 Đăng xuất', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.describe.configure({ mode: 'serial' }); // cùng một tài khoản đăng nhập/đăng xuất, không chạy chồng nhau
  test.beforeEach(() => { test.skip(!hasAccount('TENANT_ADMIN'), 'Thiếu tài khoản TENANT_ADMIN'); });

  async function signIn(loginPage: import('@pages/LoginPage').LoginPage) {
    const cred = account('TENANT_ADMIN');
    // Các test đăng nhập sai chạy ngay trước đó có thể khiến hệ thống từ chối tạm thời cả đăng nhập đúng (nghi chặn theo địa chỉ IP):
    // thử lại cách nhau 10 giây, tối đa 90 giây.
    let attempts = 0;
    await expect.poll(async () => {
      attempts += 1;
      await loginPage.open();
      await loginPage.login(cred.user, cred.pass);
      return loginPage.page.waitForURL((u) => !/dang-nhap/.test(u.toString()), { timeout: 6000 }).then(() => 'ok', () => 'retry');
    }, { timeout: 90000, intervals: [1000, 10000] }).toBe('ok');
    if (attempts > 1) test.info().annotations.push({ type: 'flaky-đăng-nhập', description: `Đăng nhập đúng bị từ chối ${attempts - 1} lần trước khi vào được` });
    await loginPage.expectLoggedIn();
  }

  test('[TC_CN02_33] đăng xuất thành công theo luồng chính và quay về trang đăng nhập', { tag: ['@smoke', '@positive'] }, async ({ loginPage, shell }) => {
    tc('TC_CN02_33', 'TC_CN02_34', 'TC_CN02_16', 'TC_CN02_39');
    await signIn(loginPage);
    await shell.logout();
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_35] sau đăng xuất bấm Back không xem được trang trong', async ({ loginPage, shell, page }) => {
    tc('TC_CN02_35');
    await signIn(loginPage);
    await shell.logout();
    await page.goBack();
    await expect(page).toHaveURL(/dang-nhap/);
  });

  test('[TC_CN02_36] sau đăng xuất làm mới trang → về trang đăng nhập', async ({ loginPage, shell, page }) => {
    tc('TC_CN02_36');
    await signIn(loginPage);
    await shell.logout();
    await page.reload();
    await expect(page).toHaveURL(/dang-nhap/);
  });

  test('[TC_CN02_37] sau đăng xuất mở trực tiếp URL Trang chủ/chức năng → về trang đăng nhập', async ({ loginPage, shell, page }) => {
    tc('TC_CN02_37', 'TC_CN02_38');
    await signIn(loginPage);
    await shell.logout();
    await page.goto(env.baseUrl + '/').catch(() => undefined); // trang chủ chuyển hướng ngay sang đăng nhập nên lệnh tải có thể bị hủy (ERR_ABORTED)
    await expect(page).toHaveURL(/dang-nhap/);
  });

  test('[TC_CN02_42] đăng xuất ở tab 1 thì tab 2 mất hiệu lực phiên', async ({ loginPage, shell, page, context }) => {
    tc('TC_CN02_42');
    await signIn(loginPage);
    const tab2 = await context.newPage();
    await tab2.goto(env.baseUrl + '/');
    await expect(tab2).not.toHaveURL(/dang-nhap/);
    await shell.logout();
    await tab2.reload();
    await expect(tab2).toHaveURL(/dang-nhap/);
    await tab2.close();
    await expect(page).toHaveURL(/dang-nhap/);
  });

  test('[TC_CN02_48] đăng nhập lại thành công sau khi đăng xuất', async ({ loginPage, shell }) => {
    tc('TC_CN02_48');
    await signIn(loginPage);
    await shell.logout();
    await signIn(loginPage);
    await shell.logout();
  });
});

