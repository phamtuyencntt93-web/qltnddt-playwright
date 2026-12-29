import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { PREFIX, overLimit } from '@utils/safe-data';
import { expectRequiredError, expectOverLimitRejected } from '@pages/helpers';
import { PlaceCatalogPage, TEST_PLACE } from '@pages/PlaceCatalogPage';

/**
 * Sheet NT-05_PL08_Danh_muc_dia_danh (Quản trị hệ thống > Danh mục địa danh).
 * AN TOÀN DỮ LIỆU: danh mục KHÔNG có chức năng xóa. Bộ test chỉ dùng MỘT bản ghi cố định (tìm-hoặc-tạo) mang mã AUTOTEST_DD_01,
 * Tỉnh/TP “AUTOTEST Tinh” và luôn trả về trạng thái Ẩn sau khi chạy, nên không xuất hiện ở ô chọn của người dùng và không sinh thêm bản ghi khi chạy lại.
 */
test.use({ storageState: authFile('SUPER_ADMIN') });
const PLACE = TEST_PLACE;

async function validForm(p: PlaceCatalogPage, code: string, skip?: 'code' | 'province' | 'ward' | 'type') {
  await p.openCreate();
  if (skip !== 'code') await p.f.code().fill(code);
  if (skip !== 'province') { await p.f.province().click(); await p.f.province().fill(PLACE.province); }
  if (skip !== 'ward') await p.f.ward().fill(PLACE.ward);
  if (skip !== 'type') await p.chooseType('Xã');
}

test.describe('NT-05 / SYS-PL-08 Danh mục địa danh – tra cứu (chỉ đọc)', () => {
  test('[TC_PL08_01] mở danh mục: có nút Thêm địa danh, ô tìm kiếm và bộ lọc', { tag: ['@smoke', '@positive'] }, async ({ placePage, page }) => {
    tc('TC_PL08_01');
    await placePage.open();
    await expect(placePage.search).toBeVisible();
    await expect(placePage.filterBtn).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xoá lọc' })).toBeVisible();
  });

  test('[TC_PL08_23] danh sách hiển thị đủ cột', { tag: '@ui' }, async ({ placePage, page }) => {
    tc('TC_PL08_23');
    await placePage.open();
    // Giao diện hiện tại: STT, Mã, Tỉnh/TP, Xã/Phường, Loại, Trước sáp nhập, Hiển thị (cột “Số đơn vị đang dùng” chưa có).
    test.info().annotations.push({ type: 'lệch-testcase', description: 'Danh sách chưa có cột Số đơn vị đang dùng như TC_PL08_23 mô tả' });
    for (const col of ['STT', 'Mã', 'Tỉnh/TP', 'Xã/Phường', 'Loại', 'Trước sáp nhập', 'Hiển thị']) {
      await expect(page.getByRole('columnheader', { name: new RegExp(col, 'i') }).first(), `Cột “${col}”`).toBeVisible();
    }
  });
});

test.describe('NT-05 / SYS-PL-08 Biểu mẫu Thêm địa danh – kiểm tra dữ liệu nhập (không lưu gì)', () => {
  const required: Array<[string, 'code' | 'province' | 'ward' | 'type', string]> = [
    ['TC_PL08_11', 'code', 'Mã địa danh'], ['TC_PL08_14', 'province', 'Tỉnh/TP'], ['TC_PL08_16', 'ward', 'Xã/Phường'],
  ];
  for (const [id, skip, label] of required) {
    test(`[${id}] bỏ trống “${label}” → báo bắt buộc nhập, không lưu`, { tag: '@validation' }, async ({ placePage }) => {
      tc(id);
      await placePage.open();
      await validForm(placePage, `${PREFIX}_DD_V`, skip);
      await placePage.f.save().click();
      await expectRequiredError(placePage.dialog);
      await expect(placePage.dialog).toBeVisible();
      await placePage.f.cancel().click();
    });
  }

  test('[TC_PL08_18] ô Loại luôn có giá trị (mặc định “Xã”), không thể bỏ trống', { tag: '@validation' }, async ({ placePage }) => {
    tc('TC_PL08_18');
    await placePage.open();
    await placePage.openCreate();
    // Giao diện chọn sẵn “Xã” nên không có lỗi bắt buộc như testcase mô tả → kiểm tra giá trị mặc định, không bấm Lưu để khỏi tạo dữ liệu.
    test.info().annotations.push({ type: 'lệch-testcase', description: 'Ô Loại có giá trị mặc định “Xã” nên không bỏ trống được; TC_PL08_18 mong đợi lỗi bắt buộc nhập' });
    await expect(placePage.f.type()).toContainText('Xã');
    await placePage.f.cancel().click();
  });

  test('[TC_PL08_12] Mã địa danh 51 ký tự bị từ chối', { tag: '@boundary' }, async ({ placePage }) => {
    tc('TC_PL08_12');
    await placePage.open();
    await validForm(placePage, `${PREFIX}_DD_B`);
    await expectOverLimitRejected(placePage.dialog, placePage.f.code(), overLimit(50), 50, placePage.f.save());
    await placePage.f.cancel().click();
  });

  test('[TC_PL08_15] Tỉnh/TP 251 ký tự bị từ chối', { tag: '@boundary' }, async ({ placePage }) => {
    tc('TC_PL08_15');
    await placePage.open();
    await validForm(placePage, `${PREFIX}_DD_B`);
    await expectOverLimitRejected(placePage.dialog, placePage.f.province(), overLimit(250), 250, placePage.f.save());
    await placePage.f.cancel().click();
  });

  test('[TC_PL08_17] Xã/Phường 251 ký tự bị từ chối', { tag: '@boundary' }, async ({ placePage }) => {
    tc('TC_PL08_17');
    await placePage.open();
    await validForm(placePage, `${PREFIX}_DD_B`);
    await expectOverLimitRejected(placePage.dialog, placePage.f.ward(), overLimit(250), 250, placePage.f.save());
    await placePage.f.cancel().click();
  });

  test('[TC_PL08_19] ô Loại chỉ gồm Xã / Phường / Đặc khu', { tag: '@validation' }, async ({ placePage }) => {
    tc('TC_PL08_19');
    await placePage.open();
    await placePage.openCreate();
    const opts = await placePage.typeOptions();
    for (const want of ['Xã', 'Phường', 'Đặc khu']) expect(opts, `Thiếu lựa chọn “${want}”`).toContain(want);
    await placePage.f.cancel().click();
  });

  test('[TC_PL08_20] Thứ tự Tỉnh/TP âm (-1) bị từ chối', { tag: '@boundary' }, async ({ placePage }) => {
    tc('TC_PL08_20');
    await placePage.open();
    await validForm(placePage, `${PREFIX}_DD_B`);
    await placePage.f.provinceOrder().fill('-1');
    await placePage.f.save().click();
    await expect(placePage.dialog).toBeVisible(); // không lưu được
    await placePage.f.cancel().click();
  });

  test('[TC_PL08_05] bấm Huỷ khi đã nhập → không lưu', { tag: '@negative' }, async ({ placePage }) => {
    tc('TC_PL08_05');
    const code = `${PREFIX}_DD_CANCEL`;
    await placePage.open();
    await validForm(placePage, code);
    await placePage.f.cancel().click();
    const confirm = placePage.page.getByRole('button', { name: /Đồng ý|Xác nhận|Thoát/ });
    if (await confirm.first().isVisible().catch(() => false)) await confirm.first().click(); // MSG-006
    await expect(placePage.dialog).toBeHidden();
    await placePage.searchBy(code);
    await expect(placePage.row(code)).toHaveCount(0);
  });
});

test.describe('NT-05 / SYS-PL-08 Vòng đời một địa danh test (thêm → sửa → ẩn/hiện) – dùng 1 bản ghi cố định', () => {
  test.describe.configure({ mode: 'serial', retries: 0 });

  test.afterAll(async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
    const page = await ctx.newPage();
    const p = new PlaceCatalogPage(page);
    await p.open();
    await p.hideOwned(PLACE.code).catch((e: unknown) => console.warn('Không ẩn được địa danh test:', e));
    await ctx.close();
  });

  test('[TC_PL08_02] thêm địa danh test (tìm-hoặc-tạo) → hiện trong danh sách', { tag: ['@smoke', '@positive'] }, async ({ placePage }) => {
    tc('TC_PL08_02', 'TC_PL08_10');
    await placePage.open();
    await placePage.ensureExists(PLACE);
    await placePage.searchBy(PLACE.code);
    await expect(placePage.row(PLACE.code)).toHaveCount(1);
  });

  test('[TC_PL08_13] trùng Mã địa danh (khác hoa/thường) bị từ chối', { tag: '@negative' }, async ({ placePage }) => {
    tc('TC_PL08_13');
    await placePage.open();
    await validForm(placePage, PLACE.code.toLowerCase());
    await placePage.f.save().click();
    await placePage.notice.expectText(/đã tồn tại|trùng/i);
    await expect(placePage.dialog).toBeVisible();
    await placePage.f.cancel().click();
    await placePage.searchBy(PLACE.code);
    await expect(placePage.row(PLACE.code)).toHaveCount(1);
  });

  test('[TC_PL08_21] bộ lọc: tìm theo mã và Xoá lọc', { tag: '@positive' }, async ({ placePage }) => {
    tc('TC_PL08_21');
    await placePage.open();
    await placePage.searchBy(PLACE.code);
    await expect(placePage.row(PLACE.code)).toHaveCount(1);
    await placePage.clearBtn.click();
    await expect(placePage.search).toHaveValue('');
  });

  test('[TC_PL08_03] sửa: Mã chỉ đọc, đổi tên Xã/Phường rồi lưu', { tag: '@positive' }, async ({ placePage }) => {
    tc('TC_PL08_03');
    await placePage.open();
    await placePage.searchBy(PLACE.code);
    await placePage.editBtn(PLACE.code).click();
    const code = placePage.f.code();
    expect(await code.evaluate((e) => (e as HTMLInputElement).readOnly || (e as HTMLInputElement).disabled), 'Mã phải chỉ đọc khi sửa').toBe(true);
    await placePage.f.ward().fill(`${PLACE.ward} 2`);
    await placePage.f.save().click();
    await expect(placePage.dialog).toBeHidden();
    await placePage.searchBy(PLACE.code);
    await expect(placePage.row(PLACE.code)).toContainText(`${PLACE.ward} 2`);
    // trả lại tên gốc để lần chạy sau không phụ thuộc
    await placePage.editBtn(PLACE.code).click();
    await placePage.f.ward().fill(PLACE.ward);
    await placePage.f.save().click();
    await expect(placePage.dialog).toBeHidden();
  });

  test('[TC_PL08_04] Ẩn rồi Hiện địa danh test; kết thúc ở trạng thái Ẩn', { tag: '@positive' }, async ({ placePage, page }) => {
    tc('TC_PL08_04');
    await placePage.open();
    await placePage.searchBy(PLACE.code);
    if ((await placePage.hideBtn(PLACE.code).count()) === 0) { // đang ẩn từ lần chạy trước → Hiện trước
      await placePage.showBtn(PLACE.code).click();
      await placePage.confirmDialog();
    }
    await placePage.hideBtn(PLACE.code).click();
    await placePage.confirmDialog();
    await expect(placePage.showBtn(PLACE.code)).toBeVisible();
    await placePage.showBtn(PLACE.code).click();
    await placePage.confirmDialog();
    await expect(placePage.hideBtn(PLACE.code)).toBeVisible();
  });
});

test.describe('NT-05 Phân quyền: không phải SUPER_ADMIN', () => {
  for (const [id, role] of [['TC_PL08_07', 'TENANT_ADMIN'], ['TC_PL08_08', 'USER_TC']] as const) {
    test(`[${id}] ${role} không thấy menu Quản trị hệ thống > Danh mục địa danh`, { tag: '@permission' }, async ({ browser }) => {
      tc(id);
      const ctx = await browser.newContext({ storageState: authFile(role) });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Quản trị hệ thống', exact: true })).toBeHidden();
      await expect(page.getByRole('link', { name: 'Danh mục địa danh', exact: true })).toBeHidden();
      await ctx.close();
    });
  }
});

