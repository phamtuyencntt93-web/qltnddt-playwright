import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { AppShell } from '@pages/components/AppShell';

/**
 * Sheet QT-04_TC02_Cap_nhat_thong_tin (và QT-05_TC14) – Cơ cấu trường học › Số liệu hệ thống (SYS-TC-02, SYS-TC-14).
 * Đây là biểu mẫu thiết lập CHUNG của Trường chính (không phải danh sách bản ghi) nên:
 *  - ca đọc (mở màn hình, các tab) luôn chạy;
 *  - ca thử LƯU giá trị sai (biên độ dài…) chỉ chạy khi ALLOW_SETTINGS_WRITE=true và tự KHÔI PHỤC giá trị cũ sau khi thử.
 */
test.use({ storageState: authFile('TENANT_ADMIN') });
const writeAllowed = process.env.ALLOW_SETTINGS_WRITE === 'true';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await new AppShell(page).openNav('Số liệu hệ thống', 'Cơ cấu trường học');
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toBeVisible();
});

test.describe('Số liệu hệ thống – đọc', () => {
  test('[TC_TC02_01] mở màn hình: có các ô thiết lập chứng từ và nút Lưu thay đổi', { tag: ['@smoke', '@positive'] }, async ({ page }) => {
    tc('TC_TC02_01');
    for (const label of ['Dạng hiển thị số liệu', 'Đơn vị tiền tệ', 'Mã số thuế', 'Mã số cơ quan', 'Thủ trưởng đơn vị', 'Người lập biểu', 'Cán bộ thư viện']) {
      await expect(page.getByRole('textbox', { name: label }).first(), `Ô “${label}”`).toBeVisible();
    }
    await expect(page.getByRole('spinbutton', { name: 'Size chữ' })).toBeVisible();
  });

  test('chuyển qua các tab Phân quyền người dùng và Nhật ký thay đổi', { tag: '@ui' }, async ({ page }) => {
    for (const tab of [/Phân quyền người dùng/, /Nhật ký thay đổi/]) {
      await page.getByRole('tab', { name: tab }).click();
      await expect(page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    }
  });
});

interface Limit { id: string; label: string; max: number }
const limits: Limit[] = [
  { id: 'TC_TC02_22', label: 'Địa chỉ', max: 250 }, { id: 'TC_TC02_19', label: 'Mã số thuế', max: 50 }, { id: 'TC_TC02_20', label: 'Mã số cơ quan', max: 50 },
  { id: 'TC_TC02_21', label: 'Điện thoại cơ quan', max: 50 }, { id: 'TC_TC02_23', label: 'Cơ quan cấp trên', max: 250 }, { id: 'TC_TC02_24', label: 'Cơ quan thu gọn', max: 250 },
  { id: 'TC_TC02_25', label: 'Bộ phận', max: 250 }, { id: 'TC_TC02_26', label: 'Thủ trưởng đơn vị', max: 100 }, { id: 'TC_TC02_27', label: 'Chức vụ người ký', max: 100 },
  { id: 'TC_TC02_28', label: 'Thủ quỹ đơn vị', max: 100 }, { id: 'TC_TC02_29', label: 'Phụ trách kế toán', max: 100 }, { id: 'TC_TC02_30', label: 'Người lập biểu', max: 100 },
  { id: 'TC_TC02_31', label: 'Cán bộ thiết bị', max: 100 }, { id: 'TC_TC02_32', label: 'Cán bộ thư viện', max: 100 }, { id: 'TC_TC02_33', label: 'Địa danh trên chứng từ', max: 100 },
  { id: 'TC_TC02_34', label: 'Dạng hiển thị số liệu', max: 50 }, { id: 'TC_TC02_36', label: 'Đơn vị tiền tệ', max: 50 },
];

test.describe('Số liệu hệ thống – kiểm tra biên độ dài (ghi thử rồi khôi phục)', () => {
  test.describe.configure({ retries: 0 });
  for (const l of limits) {
    test(`[${l.id}] “${l.label}” vượt ${l.max} ký tự bị từ chối`, { tag: '@boundary' }, async ({ page }) => {
      tc(l.id);
      test.skip(!writeAllowed, 'Chỉ chạy khi ALLOW_SETTINGS_WRITE=true (ghi thử vào thiết lập chung rồi tự khôi phục)');
      const el = page.getByRole('textbox', { name: l.label, exact: true });
      const original = await el.inputValue();
      const over = 'AUTOTEST'.padEnd(l.max + 1, 'X');
      const save = page.getByRole('button', { name: 'Lưu thay đổi' });
      let saved = false;
      try {
        await el.fill(over);
        if ((await el.inputValue()).length <= l.max) return; // giao diện chặn nhập quá độ dài
        await save.click();
        const ok = page.locator('[data-sonner-toast],[role="status"]').filter({ hasText: /đã lưu|thành công|cập nhật/i }).first();
        const err = page.getByText(/tối đa|vượt quá|không quá/i).or(page.locator('[data-sonner-toast],[role="alert"]').filter({ hasText: /lỗi|không/i })).first();
        const r = await Promise.race([
          err.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'error' as const, () => 'none' as const),
          ok.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'saved' as const, () => 'none' as const),
        ]);
        saved = r === 'saved';
        if (saved) throw new Error(`LỆCH TESTCASE: hệ thống cho lưu “${l.label}” dài ${l.max + 1} ký tự (tối đa ${l.max}); giá trị cũ sẽ được khôi phục`);
        expect(r, `Phải báo vượt ${l.max} ký tự`).toBe('error');
      } finally {
        await el.fill(original).catch(() => undefined);
        if (saved) { await save.click().catch(() => undefined); }
      }
    });
  }

  test('[TC_TC02_35] Cỡ chữ nhỏ hơn 9 bị từ chối', { tag: '@validation' }, async ({ page }) => {
    tc('TC_TC02_35');
    test.skip(!writeAllowed, 'Chỉ chạy khi ALLOW_SETTINGS_WRITE=true');
    const el = page.getByRole('spinbutton', { name: 'Size chữ' });
    const original = await el.inputValue();
    let saved = false;
    try {
      await el.fill('8');
      await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
      const err = page.getByText(/≥ ?9|tối thiểu|không nhỏ hơn|cỡ chữ|size/i).first();
      const ok = page.locator('[data-sonner-toast],[role="status"]').filter({ hasText: /đã lưu|thành công|cập nhật/i }).first();
      const r = await Promise.race([
        err.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'error' as const, () => 'none' as const),
        ok.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'saved' as const, () => 'none' as const),
      ]);
      saved = r === 'saved';
      if (saved) throw new Error('LỆCH TESTCASE: hệ thống cho lưu Cỡ chữ = 8 (tối thiểu 9); giá trị cũ sẽ được khôi phục');
      expect(r).toBe('error');
    } finally {
      await el.fill(original).catch(() => undefined);
      if (saved) await page.getByRole('button', { name: 'Lưu thay đổi' }).click().catch(() => undefined);
    }
  });
});
