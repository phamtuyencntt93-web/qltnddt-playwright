import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { AppShell } from '@pages/components/AppShell';

/** Sheet TC_phiendangnhap – Quản trị nhà trường > Phiên đăng nhập (SYS-TC-11). Chỉ ĐỌC/lọc, không kết thúc phiên của ai. */
test.describe('Phiên đăng nhập (SYS-TC-11) – chỉ đọc', () => {
  test.use({ storageState: authFile('TENANT_ADMIN') });
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await new AppShell(page).openNav('Phiên đăng nhập', 'Quản trị nhà trường');
    await expect(page.getByRole('button', { name: 'Làm mới' })).toBeVisible();
  });

  test('[TC_TC11_01] mở màn hình: có Làm mới, ô tìm kiếm, bộ lọc Đơn vị, Trạng thái', { tag: ['@smoke', '@positive'] }, async ({ page }) => {
    tc('TC_TC11_01');
    await expect(page.getByRole('textbox', { name: /^Tìm theo họ tên/ })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /^Đơn vị:/ })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /^Trạng thái:/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lọc', exact: true })).toBeVisible();
  });

  test('[TC_TC11_08] danh sách hiển thị đủ cột', { tag: '@ui' }, async ({ page }) => {
    tc('TC_TC11_08');
    for (const col of ['Tài khoản', 'Đơn vị', 'Thiết bị', 'Địa chỉ IP', 'Đăng nhập lúc', 'Thao tác gần nhất', 'Trạng thái']) {
      await expect(page.getByRole('columnheader', { name: new RegExp(col, 'i') }).first(), `Cột “${col}”`).toBeVisible();
    }
  });

  test('[TC_TC11_06] bộ lọc: từ khóa, Trạng thái = Đã kết thúc và Xoá lọc', { tag: '@positive' }, async ({ page }) => {
    tc('TC_TC11_06');
    const box = page.getByRole('textbox', { name: /^Tìm theo họ tên/ });
    await box.fill('khong-ton-tai-autotest');
    await page.getByRole('button', { name: 'Lọc', exact: true }).click();
    await expect(page.getByRole('row').filter({ hasText: /Đang hoạt động|Đã kết thúc/ })).toHaveCount(0);
    const clear1 = page.getByRole('button', { name: 'Xoá lọc' });
    if (await clear1.isEnabled()) await clear1.click();
    await expect(box).toHaveValue('');
    await page.getByRole('combobox', { name: /^Trạng thái:/ }).click();
    await page.getByRole('option', { name: 'Đã kết thúc' }).click();
    await page.getByRole('button', { name: 'Lọc', exact: true }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Đang hoạt động' })).toHaveCount(0);
    const clear2 = page.getByRole('button', { name: 'Xoá lọc' });
    if (await clear2.isEnabled()) await clear2.click();
  });

  test('[TC_TC11_01] khoảng ngày: Từ ngày sau Đến ngày bị từ chối (MSG-903)', { tag: '@validation' }, async ({ page }) => {
    tc('TC_TC11_01');
    const dates = page.locator('input[type="date"]');
    await dates.nth(0).fill('2026-12-21');
    await dates.nth(1).fill('2026-12-01');
    await page.getByRole('button', { name: 'Lọc', exact: true }).click();
    await expect(page.getByText(/từ ngày|đến ngày/i).first()).toBeVisible();
    const clear3 = page.getByRole('button', { name: 'Xoá lọc' });
    if (await clear3.isEnabled()) await clear3.click();
  });
});

test.describe('Phiên đăng nhập – phân quyền', () => {
  test('[TC_TC11_03][TC_TC11_04] USER không thấy menu Phiên đăng nhập', { tag: '@permission' }, async ({ browser }) => {
    tc('TC_TC11_03', 'TC_TC11_04');
    const ctx = await browser.newContext({ storageState: authFile('USER_TC') });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Phiên đăng nhập', exact: true })).toBeHidden();
    await ctx.close();
  });
});
