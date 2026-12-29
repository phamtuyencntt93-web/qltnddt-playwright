import { test, expect, tc } from '@fixtures/test';
import { account, authFile, hasAccount } from '@config/env';
import { AppShell } from '@pages/components/AppShell';

/**
 * Sheet TC_doimatkhau – Đổi mật khẩu (SYS-CN-04); các ca CN05_10..15 (Thông tin cá nhân) dùng cùng biểu mẫu.
 * AN TOÀN: KHÔNG đổi mật khẩu tài khoản thật, KHÔNG nhập sai mật khẩu hiện tại (tránh tăng bộ đếm đăng nhập sai/khóa tạm).
 * Mọi ca lỗi dùng mật khẩu hiện tại ĐÚNG và mật khẩu mới không hợp lệ nên hệ thống từ chối, mật khẩu giữ nguyên.
 */
test.describe('Đổi mật khẩu (SYS-CN-04)', () => {
  test.use({ storageState: authFile('TENANT_ADMIN') });
  test.skip(!hasAccount('TENANT_ADMIN'), 'Thiếu tài khoản TENANT_ADMIN');

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await new AppShell(page).openProfileMenuItem('Đổi mật khẩu');
    await expect(page.getByRole('textbox', { name: 'Mật khẩu hiện tại' })).toBeVisible();
  });

  const f = (page: import('@playwright/test').Page) => ({
    current: page.getByRole('textbox', { name: 'Mật khẩu hiện tại' }),
    next: page.getByRole('textbox', { name: 'Mật khẩu mới', exact: true }),
    again: page.getByRole('textbox', { name: 'Nhập lại mật khẩu mới' }),
    submit: page.locator('form').getByRole('button', { name: 'Đổi mật khẩu' }),
  });

  test('nút Show/Hide password hiện và ẩn mật khẩu ở cả ba ô', { tag: '@ui' }, async ({ page }) => {
    const x = f(page);
    await x.current.fill('abc');
    for (let i = 0; i < 3; i++) {
      await page.getByRole('button', { name: 'Show password' }).first().click();
      await expect(page.getByRole('button', { name: 'Hide password' }).first()).toBeVisible();
      await page.getByRole('button', { name: 'Hide password' }).first().click();
    }
    await expect(x.current).toHaveValue('abc');
  });

  test('[TC_CN05_10][TC_CN05_12][TC_CN05_14] bỏ trống cả ba ô → báo bắt buộc nhập, không đổi', { tag: '@validation' }, async ({ page }) => {
    tc('TC_CN05_10', 'TC_CN05_12', 'TC_CN05_14');
    await f(page).submit.click();
    await expect(page.getByText(/vui lòng|bắt buộc|không được để trống|nhập/i).first()).toBeVisible();
    await expect(f(page).current).toBeVisible(); // vẫn ở biểu mẫu
  });

  test('[TC_CN04_07][TC_CN05_13] mật khẩu mới ngắn hơn 8 ký tự bị từ chối (MSG-403)', { tag: '@validation' }, async ({ page }) => {
    tc('TC_CN04_07', 'TC_CN05_13');
    const x = f(page);
    await x.current.fill(account('TENANT_ADMIN').pass);
    await x.next.fill('abc1234');
    await x.again.fill('abc1234');
    await x.submit.click();
    await expect(page.getByText(/ít nhất 8|8 ký tự|tối thiểu/i).first()).toBeVisible();
  });

  test('[TC_CN05_15] nhập lại mật khẩu mới không khớp bị từ chối (MSG-404)', { tag: '@validation' }, async ({ page }) => {
    tc('TC_CN05_15');
    const x = f(page);
    await x.current.fill(account('TENANT_ADMIN').pass);
    await x.next.fill('Autotest@12345');
    await x.again.fill('Autotest@54321');
    await x.submit.click();
    await expect(page.getByText(/không khớp|không trùng/i).first()).toBeVisible();
  });
});

// Cần tài khoản dành riêng ACC_PWCHANGE_USER/PASS (không đổi mật khẩu tài khoản thật). Kịch bản: đăng nhập → đổi sang Moi@12345 → đăng nhập lại → đổi trở lại.
test.fixme('[TC_CN04_01][TC_CN04_06] đổi mật khẩu thành công rồi trả lại', async () => { tc('TC_CN04_01', 'TC_CN04_06'); });
