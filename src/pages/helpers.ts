import { Locator, Page, expect, test } from '@playwright/test';

/** Chờ các yêu cầu tải danh sách hoàn tất (SPA gọi API sau khi bấm Lọc). */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle').catch(() => undefined);
}

/**
 * Bấm nút lưu và chờ hộp thoại đóng. Nếu hệ thống từ chối (toast lỗi) hoặc hộp thoại vẫn mở, ném lỗi kèm NỘI DUNG thông báo
 * để biết ngay vì sao không lưu được (thay vì chỉ báo “hộp thoại chưa đóng”).
 */
export async function submitAndWait(page: Page, dlg: Locator, submit: Locator, what: string): Promise<void> {
  await submit.click();
  const bad = page.locator('[data-sonner-toast],[role="status"],[role="alert"]')
    .filter({ hasText: /lỗi|không|đã tồn tại|trùng|vui lòng|bắt buộc|thất bại|tối đa|hạn mức/i }).first();
  const r = await Promise.race([
    dlg.waitFor({ state: 'hidden', timeout: 12000 }).then(() => 'ok' as const, () => 'stuck' as const),
    bad.waitFor({ state: 'visible', timeout: 12000 }).then(() => 'error' as const, () => 'stuck' as const),
  ]);
  if (r === 'ok') return;
  const toast = (await bad.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  if (/đạt hạn mức|vượt hạn mức|hết hạn mức/i.test(toast)) {
    const msg = `${what}: ${toast} – tăng hạn mức thuê bao của Trường chính test (SUPER_ADMIN › Nhà trường › Thuê bao) hoặc xóa bớt bản ghi rồi chạy lại`;
    try { test.info().skip(true, msg); } catch { throw new Error(msg); }
  }
  const invalid = await dlg.locator('[aria-invalid="true"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? (e as HTMLInputElement).name ?? e.id)).catch(() => [] as string[]);
  throw new Error(`${what}: hệ thống không lưu – thông báo: “${toast || '(không có)'}”${invalid.length ? `; ô lỗi: ${invalid.join(', ')}` : ''}`);
}

/** Thông báo lỗi bắt buộc nhập nằm trong phạm vi scope (hoặc ô bị đánh dấu aria-invalid). */
export async function expectRequiredError(scope: Locator): Promise<void> {
  const err = scope.getByText(/vui lòng|bắt buộc|không được để trống/i).or(scope.locator('[aria-invalid="true"]')).first();
  await expect(err, 'Phải hiện lỗi bắt buộc nhập').toBeVisible();
}

/**
 * Nhập chuỗi dài hơn giới hạn 1 ký tự: hợp lệ nếu giao diện chặn (maxlength cắt bớt)
 * hoặc khi bấm xác nhận hệ thống báo vượt độ dài và biểu mẫu vẫn mở (không lưu).
 */
export async function expectOverLimitRejected(scope: Locator, field: Locator, value: string, max: number, submit: Locator): Promise<void> {
  await field.fill(value);
  const kept = (await field.inputValue()).length;
  if (kept <= max) return; // giao diện chặn nhập quá độ dài
  await submit.click();
  await expect(scope.getByText(/tối đa|vượt quá|không quá|quá dài/i).first(), `Phải báo vượt ${max} ký tự`).toBeVisible();
  await expect(scope).toBeVisible();
}

/** Chọn mục đầu tiên của danh sách gợi ý (combobox/listbox) sau khi mở. */
export async function pickFirstOption(page: Page, opener: Locator): Promise<string> {
  await opener.click();
  const opt = page.getByRole('option').first();
  await opt.waitFor({ state: 'visible' });
  const text = (await opt.innerText()).trim();
  await opt.click();
  return text;
}

/** Chọn mục bắt đầu bằng AUTOTEST (địa danh test) nếu đang hiện; không có thì chọn mục đầu tiên. */
export async function pickPreferred(page: Page, opener: Locator): Promise<string> {
  await opener.click();
  const options = page.getByRole('option');
  await options.first().waitFor({ state: 'visible' });
  const test = options.filter({ hasText: /^\s*AUTOTEST/i });
  const opt = (await test.count()) > 0 ? test.first() : options.first();
  const text = (await opt.innerText()).trim();
  await opt.click();
  return text;
}

/** Ô chữ có gợi ý: nhập giá trị, nếu có danh sách thì chọn mục đầu tiên. */
export async function fillWithSuggest(page: Page, field: Locator, text: string): Promise<void> {
  await field.click();
  await field.fill(text);
  const opt = page.getByRole('option').first();
  if (await opt.waitFor({ state: 'visible', timeout: 1500 }).then(() => true).catch(() => false)) await opt.click();
}
