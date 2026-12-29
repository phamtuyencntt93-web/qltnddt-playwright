import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { AppShell } from '@pages/components/AppShell';

/** Sheet TC_sodococau – Cơ cấu trường học > Sơ đồ cơ cấu (SYS-CC-01). Chỉ đọc. */
test.describe('Sơ đồ cơ cấu (SYS-CC-01) – chỉ đọc', () => {
  test.use({ storageState: authFile('TENANT_ADMIN') });
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await new AppShell(page).openNav('Sơ đồ cơ cấu', 'Cơ cấu trường học');
    await expect(page.getByRole('button', { name: 'Làm mới' })).toBeVisible();
  });

  test('[TC_CC01_01] mở sơ đồ: có ô tìm nhanh, chọn năm học, Mở rộng tất cả', { tag: ['@smoke', '@positive'] }, async ({ page }) => {
    tc('TC_CC01_01');
    await expect(page.getByRole('textbox', { name: /^Tìm nhanh đơn vị/ })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /^Chọn năm học/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mở rộng tất cả' })).toBeVisible();
  });

  test('[TC_CC01_02] đổi năm học: sơ đồ tải lại theo năm được chọn', { tag: '@positive' }, async ({ page }) => {
    tc('TC_CC01_02');
    const year = page.getByRole('combobox', { name: /^Chọn năm học/ });
    const before = (await year.innerText()).trim();
    await year.click();
    const options = page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    const n = await options.count();
    test.skip(n < 2, 'Chỉ có một năm học để chọn');
    const other = options.filter({ hasNotText: before.replace(/^\D+/, '') }).first();
    await other.click();
    await expect(year).not.toHaveText(before);
  });

  test('[TC_CC01_04][TC_CC01_08] bật/tắt “Hiện mục ngừng hoạt động” và Mở rộng tất cả / Thu gọn', { tag: '@positive' }, async ({ page }) => {
    tc('TC_CC01_04', 'TC_CC01_08');
    const toggle = page.getByRole('checkbox', { name: 'Hiện mục ngừng hoạt động' });
    await toggle.check();
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await expect(toggle).not.toBeChecked();
    await page.getByRole('button', { name: 'Mở rộng tất cả' }).click();
    await expect(page.getByRole('button', { name: 'Thu gọn' }).first()).toBeVisible();
  });

  test('[TC_CC01_08] tìm nhanh theo từ khóa không có kết quả', { tag: '@positive' }, async ({ page }) => {
    tc('TC_CC01_08');
    const box = page.getByRole('textbox', { name: /^Tìm nhanh đơn vị/ });
    await box.fill('khong-ton-tai-autotest');
    await expect(page.getByText(/không có|không tìm thấy|chưa có/i).first()).toBeVisible();
    await box.fill('');
  });
});

test.describe('Sơ đồ cơ cấu – phân quyền', () => {
  test('[TC_CC01_05] SUPER_ADMIN (Quản trị nền tảng) không thấy menu Sơ đồ cơ cấu', { tag: '@permission' }, async ({ browser }) => {
    tc('TC_CC01_05');
    const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Sơ đồ cơ cấu', exact: true })).toBeHidden();
    await ctx.close();
  });
});
