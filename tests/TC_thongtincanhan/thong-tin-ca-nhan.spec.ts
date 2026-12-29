import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { AppShell } from '@pages/components/AppShell';

/**
 * Sheet TC_thongtincanhan – Thông tin cá nhân (SYS-CN-05).
 * Ca có lưu: sửa Điện thoại sang giá trị test rồi KHÔI PHỤC giá trị gốc (kể cả khi test fail) để không đổi dữ liệu tài khoản.
 */
test.describe('Thông tin cá nhân (SYS-CN-05)', () => {
  test.use({ storageState: authFile('TENANT_ADMIN') });
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await new AppShell(page).openProfileMenuItem('Thông tin cá nhân');
    await expect(page.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible();
  });

  const phone = (p: import('@playwright/test').Page) => p.getByRole('textbox', { name: 'Điện thoại' });
  const position = (p: import('@playwright/test').Page) => p.getByRole('textbox', { name: 'Chức vụ' });

  test('[TC_CN05_01] sửa Điện thoại, lưu thành công rồi khôi phục giá trị cũ', { tag: ['@smoke', '@positive'] }, async ({ page }) => {
    tc('TC_CN05_01');
    await page.getByRole('button', { name: 'Sửa', exact: true }).click();
    const original = await phone(page).inputValue();
    try {
      await phone(page).fill('0900000001');
      await page.getByRole('button', { name: 'Lưu', exact: true }).click();
      await expect(page.getByText('0900000001').first()).toBeVisible();
    } finally {
      await page.getByRole('button', { name: 'Sửa', exact: true }).click();
      await phone(page).fill(original);
      await page.getByRole('button', { name: 'Lưu', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible();
    }
  });

  test('[TC_CN05_02] bấm Hủy sau khi sửa → không lưu', { tag: '@negative' }, async ({ page }) => {
    tc('TC_CN05_02');
    await page.getByRole('button', { name: 'Sửa', exact: true }).click();
    const original = await phone(page).inputValue();
    await phone(page).fill('0911111111');
    await page.getByRole('button', { name: 'Hủy' }).click();
    await page.getByRole('button', { name: 'Sửa', exact: true }).click();
    await expect(phone(page)).toHaveValue(original);
    await page.getByRole('button', { name: 'Hủy' }).click();
  });

  for (const [id, label, max, get] of [['TC_CN05_07', 'Điện thoại', 30, phone], ['TC_CN05_08', 'Chức vụ', 250, position]] as const) {
    test(`[${id}] “${label}” vượt ${max} ký tự (${max + 1}) bị từ chối`, { tag: '@boundary' }, async ({ page }) => {
      tc(id);
      await page.getByRole('button', { name: 'Sửa', exact: true }).click();
      const el = get(page);
      await el.fill('1'.repeat(max + 1));
      if ((await el.inputValue()).length <= max) { await page.getByRole('button', { name: 'Hủy' }).click(); return; } // giao diện chặn
      await page.getByRole('button', { name: 'Lưu', exact: true }).click();
      await expect(page.getByText(/tối đa|vượt quá|không quá/i).first()).toBeVisible();
      await page.getByRole('button', { name: 'Hủy' }).click();
    });
  }
});
