import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { AppShell } from '@pages/components/AppShell';

/**
 * Sheet QT-05_TC14_Cau_hinh_ma_dinh – Cơ cấu trường học › Số liệu hệ thống › phần mã định danh, tem QR (SYS-TC-14).
 * Thiết lập chung của Trường chính: ca ghi thử chỉ chạy khi ALLOW_SETTINGS_WRITE=true và tự khôi phục giá trị cũ.
 */
test.use({ storageState: authFile('TENANT_ADMIN') });
const writeAllowed = process.env.ALLOW_SETTINGS_WRITE === 'true';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await new AppShell(page).openNav('Số liệu hệ thống', 'Cơ cấu trường học');
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toBeVisible();
});

test('[TC_TC14_01] mở màn hình: có các ô ký hiệu mã số tài liệu, độc giả, thiết bị và số hiệu tăng', { tag: ['@smoke', '@positive'] }, async ({ page }) => {
  tc('TC_TC14_01');
  for (const label of ['Ký hiệu mã số tài liệu', 'Ký tự mã số độc giả', 'Ký hiệu mã số thiết bị']) await expect(page.getByRole('textbox', { name: label })).toBeVisible();
  for (const label of ['Số hiệu tăng tài liệu', 'Số hiệu tăng độc giả', 'Số hiệu tăng thiết bị']) await expect(page.getByRole('spinbutton', { name: label })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Bật quét mã' })).toBeVisible();
});

const symbols: Array<[string, string]> = [['TC_TC14_06', 'Ký hiệu mã số thiết bị'], ['TC_TC14_10', 'Ký hiệu mã số tài liệu'], ['TC_TC14_14', 'Ký tự mã số độc giả']];
for (const [id, label] of symbols) {
  for (const bad of ['ABCDEFGHIJK', 'abc', 'A-B']) {
    test(`[${id}] “${label}” = “${bad}” (quá 10 ký tự / chữ thường / ký tự lạ) bị từ chối`, { tag: '@validation' }, async ({ page }) => {
      tc(id);
      test.skip(!writeAllowed, 'Chỉ chạy khi ALLOW_SETTINGS_WRITE=true (ghi thử rồi khôi phục)');
      const el = page.getByRole('textbox', { name: label });
      const original = await el.inputValue();
      let saved = false;
      try {
        await el.fill(bad);
        await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
        const err = page.getByText(/1.?10|in hoa|không hợp lệ|ký hiệu/i).or(page.locator('[data-sonner-toast],[role="alert"]').filter({ hasText: /lỗi|không/i })).first();
        const ok = page.locator('[data-sonner-toast],[role="status"]').filter({ hasText: /đã lưu|thành công|cập nhật/i }).first();
        const r = await Promise.race([
          err.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'error' as const, () => 'none' as const),
          ok.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'saved' as const, () => 'none' as const),
        ]);
        saved = r === 'saved';
        if (saved) throw new Error(`LỆCH TESTCASE: hệ thống cho lưu “${label}” = “${bad}”; giá trị cũ sẽ được khôi phục`);
        expect(r).toBe('error');
      } finally {
        await el.fill(original).catch(() => undefined);
        if (saved) await page.getByRole('button', { name: 'Lưu thay đổi' }).click().catch(() => undefined);
      }
    });
  }
}
