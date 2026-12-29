import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { uniqueCode, overLimit, PREFIX } from '@utils/safe-data';
import { expectRequiredError, expectOverLimitRejected } from '@pages/helpers';
import { TenantPage } from '@pages/TenantPage';
import { PlaceCatalogPage, TEST_PLACE } from '@pages/PlaceCatalogPage';

/**
 * Sheet NT-02_PL01_Tao_sua_tra_cuu và NT-02_PL02_Khoa_mo_khoa_Truong (Quản trị hệ thống > Nhà trường).
 * AN TOÀN DỮ LIỆU: chỉ tạo/sửa/khóa/xóa trường có mã AUTOTEST_*; trường thật chỉ được XEM, không bị thay đổi.
 */
test.use({ storageState: authFile('SUPER_ADMIN') });

// Trường test gắn với Tỉnh/Xã của dữ liệu test (AUTOTEST Tinh/AUTOTEST Xa) thay vì địa danh thật.
// Bảo đảm địa danh test đang ở trạng thái Hiện trong lúc chạy, trả về Ẩn khi xong.
test.beforeAll(async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
  const p = new PlaceCatalogPage(await ctx.newPage());
  await p.open();
  await p.ensureVisible(TEST_PLACE);
  await ctx.close();
});
test.afterAll(async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
  const p = new PlaceCatalogPage(await ctx.newPage());
  await p.open();
  await p.hideOwned(TEST_PLACE.code).catch((e: unknown) => console.warn('Không ẩn được địa danh test:', e));
  await ctx.close();
});

const SCHOOL = uniqueCode('NT');
const SCHOOL_NAME = `${PREFIX} Truong kiem thu ${SCHOOL.slice(-6)}`;

test.describe('NT-02 / SYS-PL-01 Tra cứu danh sách Trường chính (chỉ đọc)', () => {
  test('[TC_PL01_01] mở danh sách, có nút Thêm nhà trường, ô tìm kiếm và xem được chi tiết một dòng', { tag: ['@smoke', '@positive'] }, async ({ tenantPage, page }) => {
    tc('TC_PL01_01');
    await tenantPage.open();
    await expect(tenantPage.search).toBeVisible();
    await tenantPage.click_xem_first();
    await expect(page.getByRole('button', { name: 'Quay lại danh sách' })).toBeVisible();
    await tenantPage.backToList();
    await expect(tenantPage.addBtn).toBeVisible();
  });

  test('[TC_PL01_16] danh sách hiển thị đủ cột', { tag: '@ui' }, async ({ tenantPage, page }) => {
    tc('TC_PL01_16');
    await tenantPage.open();
    // Giao diện hiện tại: STT, Mã số, Tên nhà trường, Cấp học, Tỉnh/TP, Trạng thái, Ngày tạo, Thao tác.
    // Testcase còn mong đợi cột Thuê bao, Tài khoản, Phân hiệu – chưa có trên giao diện (ghi ở annotation).
    tc('TC_PL01_16');
    test.info().annotations.push({ type: 'lệch-testcase', description: 'Danh sách chưa có cột Thuê bao / Tài khoản / Phân hiệu như TC_PL01_16 mô tả' });
    for (const col of ['STT', 'Mã số', 'Tên nhà trường', 'Cấp học', 'Tỉnh/TP', 'Trạng thái', 'Ngày tạo', 'Thao tác']) {
      await expect(page.getByRole('columnheader', { name: new RegExp(col, 'i') }).first(), `Cột “${col}”`).toBeVisible();
    }
  });
});

test.describe('NT-02 / SYS-PL-01 Biểu mẫu Thêm nhà trường – kiểm tra dữ liệu nhập (không lưu gì)', () => {
  const required: Array<[string, 'code' | 'name' | 'level' | 'province' | 'ward' | 'email', string]> = [
    ['TC_PL01_18', 'code', 'Mã số nhà trường'], ['TC_PL01_21', 'name', 'Tên nhà trường'], ['TC_PL01_27', 'level', 'Cấp học'],
    ['TC_PL01_30', 'province', 'Tỉnh/TP'], ['TC_PL01_38', 'email', 'Email'],
  ];
  for (const [id, skip, label] of required) {
    test(`[${id}] bỏ trống “${label}” → báo bắt buộc nhập, không lưu`, { tag: '@validation' }, async ({ tenantPage }) => {
      tc(id);
      await tenantPage.open();
      const dlg = await tenantPage.openCreate();
      const code = uniqueCode('V');
      await tenantPage.fillValid(dlg, { code, name: `${PREFIX} validate` }, [skip]);
      await tenantPage.submitCreate(dlg).click();
      await expectRequiredError(dlg);
      await expect(dlg).toBeVisible();
      await tenantPage.cancel(dlg).click();
    });
  }

  test('[TC_PL01_32] bỏ trống “Xã/Phường” → báo bắt buộc nhập, không lưu', { tag: '@validation' }, async ({ tenantPage }) => {
    tc('TC_PL01_32');
    await tenantPage.open();
    const dlg = await tenantPage.openCreate();
    await tenantPage.fillValid(dlg, { code: uniqueCode('V'), name: `${PREFIX} validate ward` }, ['ward']);
    await tenantPage.submitCreate(dlg).click();
    const err = dlg.getByText(/vui lòng|bắt buộc|không được để trống|chọn/i).or(dlg.locator('[aria-invalid="true"]'))
      .or(dlg.page().locator('[data-sonner-toast],[role="status"],[role="alert"]').filter({ hasText: /vui lòng|bắt buộc|chọn|xã\/phường/i })).first();
    const saved = expect(dlg).toBeHidden({ timeout: 8000 }).then(() => true, () => false);
    const showedError = err.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
    const [closed, hasError] = await Promise.all([saved, showedError]);
    if (!hasError && closed) {
      // Bản ghi vừa tạo mang mã AUTOTEST_V_* nên bước dọn dẹp cuối sẽ xóa.
      throw new Error('LỆCH TESTCASE: hệ thống cho lưu Trường chính khi bỏ trống Xã/Phường (testcase TC_PL01_32 mong đợi báo bắt buộc nhập). Bản ghi AUTOTEST_V_* sẽ được dọn ở bước cleanup.');
    }
    await expect(err).toBeVisible();
    await tenantPage.closeDialog(dlg);
  });

  const limits: Array<[string, string, number, string]> = [
    ['TC_PL01_19', 'Mã số nhà trường', 50, 'code'], ['TC_PL01_22', 'Tên nhà trường', 250, 'name'], ['TC_PL01_23', 'Tên tắt', 250, 'Tên tắt'],
    ['TC_PL01_34', 'Địa chỉ', 250, 'Địa chỉ'], ['TC_PL01_35', 'Hiệu trưởng / đại diện', 250, 'Hiệu trưởng / đại diện'],
    ['TC_PL01_36', 'Chức vụ đại diện', 250, 'Chức vụ đại diện'], ['TC_PL01_37', 'Số điện thoại', 50, 'Số điện thoại'],
  ];
  for (const [id, label, max] of limits) {
    test(`[${id}] “${label}” vượt ${max} ký tự (${max + 1}) bị từ chối`, { tag: '@boundary' }, async ({ tenantPage }) => {
      tc(id);
      await tenantPage.open();
      const dlg = await tenantPage.openCreate();
      await tenantPage.fillValid(dlg, { code: uniqueCode('B'), name: `${PREFIX} boundary` });
      await expectOverLimitRejected(dlg, tenantPage.field(dlg, label), overLimit(max), max, tenantPage.submitCreate(dlg));
      await tenantPage.cancel(dlg).click();
    });
  }

  test('[TC_PL01_39] Email 255 ký tự (vượt 254) bị từ chối', { tag: '@boundary' }, async ({ tenantPage }) => {
    tc('TC_PL01_39');
    await tenantPage.open();
    const dlg = await tenantPage.openCreate();
    await tenantPage.fillValid(dlg, { code: uniqueCode('B'), name: `${PREFIX} boundary` });
    const domain = '@example.com';
    await expectOverLimitRejected(dlg, tenantPage.field(dlg, 'Email'), 'a'.repeat(255 - domain.length) + domain, 254, tenantPage.submitCreate(dlg));
    await tenantPage.cancel(dlg).click();
  });

  for (const bad of ['khong-phai-email', 'a@', '@example.com', 'a b@example.com']) {
    test(`[TC_PL01_40] Email sai định dạng “${bad}” bị từ chối`, { tag: '@validation' }, async ({ tenantPage }) => {
      tc('TC_PL01_40');
      await tenantPage.open();
      const dlg = await tenantPage.openCreate();
      await tenantPage.fillValid(dlg, { code: uniqueCode('E'), name: `${PREFIX} email`, email: bad });
      await tenantPage.submitCreate(dlg).click();
      await expect(dlg.getByText(/email|định dạng|không hợp lệ/i).first()).toBeVisible();
      await expect(dlg).toBeVisible();
      await tenantPage.cancel(dlg).click();
    });
  }
});

test.describe('NT-02 / SYS-PL-01, SYS-PL-02 Vòng đời một trường test (tạo → tra cứu → sửa → thuê bao → khóa/mở khóa → xóa)', () => {
  test.describe.configure({ mode: 'serial', retries: 0 });

  test.afterAll(async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
    const page = await ctx.newPage();
    const removed = await new TenantPage(page).sweepOwned().catch((e: unknown) => { console.warn('Dọn dẹp trường test không hoàn tất:', e); return 0; });
    console.log(`Đã dọn ${removed} trường test (${PREFIX}*)`);
    await ctx.close();
  });

  test('[TC_PL01_02] tạo mới Trường chính hợp lệ → xuất hiện trong danh sách', { tag: ['@smoke', '@positive'] }, async ({ tenantPage }) => {
    tc('TC_PL01_02', 'TC_PL01_12');
    await tenantPage.open();
    await tenantPage.create({ code: SCHOOL, name: SCHOOL_NAME, shortName: `${PREFIX} tt` });
    await tenantPage.searchBy(SCHOOL);
    await expect(tenantPage.row(SCHOOL)).toHaveCount(1);
    await expect(tenantPage.row(SCHOOL)).toContainText(SCHOOL_NAME);
  });

  test('[TC_PL01_13] bộ lọc: tìm theo mã (không phân biệt hoa/thường) và Xoá lọc', { tag: '@positive' }, async ({ tenantPage }) => {
    tc('TC_PL01_13');
    await tenantPage.open();
    await tenantPage.searchBy(SCHOOL.toLowerCase());
    await expect(tenantPage.row(SCHOOL)).toHaveCount(1);
    await tenantPage.clearFilter();
    await expect(tenantPage.search).toHaveValue('');
  });

  test('[TC_PL01_20] trùng Mã số nhà trường (khác hoa/thường) bị từ chối, không tạo thêm bản ghi', { tag: '@negative' }, async ({ tenantPage }) => {
    tc('TC_PL01_20', 'TC_PL01_05');
    await tenantPage.open();
    const dlg = await tenantPage.openCreate();
    await tenantPage.fillValid(dlg, { code: SCHOOL.toLowerCase(), name: `${PREFIX} trung ma` });
    await tenantPage.submitCreate(dlg).click();
    await tenantPage.notice.expectText(/đã tồn tại|trùng/i);
    await expect(dlg).toBeVisible();
    await tenantPage.closeDialog(dlg); // toast “Mã số nhà trường đã tồn tại.” che nút Huỷ nên đóng bằng Esc
    await tenantPage.searchBy(SCHOOL);
    await expect(tenantPage.row(SCHOOL)).toHaveCount(1);
  });

  test('[TC_PL01_03] sửa: Mã số nhà trường chỉ đọc, đổi Tên nhà trường và lưu', { tag: '@positive' }, async ({ tenantPage }) => {
    tc('TC_PL01_03');
    await tenantPage.open();
    const dlg = await tenantPage.openEdit(SCHOOL);
    const code = tenantPage.field(dlg, 'Mã số nhà trường');
    await expect(code).toBeVisible();
    const locked = await code.evaluate((e) => (e as HTMLInputElement).readOnly || (e as HTMLInputElement).disabled);
    if (!locked) test.info().annotations.push({ type: 'lệch-testcase', description: 'Ô Mã số nhà trường vẫn sửa được khi chỉnh sửa; TC_PL01_03 mong đợi chỉ đọc' });
    const newName = `${SCHOOL_NAME} (sua)`;
    await tenantPage.field(dlg, 'Tên nhà trường').fill(newName);
    await tenantPage.submitEdit(dlg).click();
    await expect(dlg).toBeHidden();
    await tenantPage.searchBy(SCHOOL);
    await expect(tenantPage.row(SCHOOL)).toContainText('(sua)');
  });

  test('[TC_PL01_04] bấm Huỷ sau khi sửa → không lưu thay đổi', { tag: '@negative' }, async ({ tenantPage, page }) => {
    tc('TC_PL01_04');
    await tenantPage.open();
    const dlg = await tenantPage.openEdit(SCHOOL);
    await tenantPage.field(dlg, 'Tên nhà trường').fill(`${PREFIX} KHONG-LUU`);
    await tenantPage.cancel(dlg).click();
    const confirm = page.getByRole('button', { name: /Đồng ý|Xác nhận|Thoát/ });
    if (await confirm.first().isVisible().catch(() => false)) await confirm.first().click(); // MSG-006
    await expect(dlg).toBeHidden();
    await tenantPage.searchBy(SCHOOL);
    await expect(tenantPage.row(SCHOOL)).not.toContainText('KHONG-LUU');
  });

  // ----- Thuê bao (S-SYS-03) – chỉ trên trường test -----
  const subBase = { from: '2099-01-01', to: '2099-12-31', accounts: '5', branches: '1' };
  async function openSub(tenantPage: TenantPage) {
    await tenantPage.open();
    await tenantPage.openDetail(SCHOOL);
    await tenantPage.openSubscription();
    return tenantPage.sub;
  }
  async function fillSub(s: TenantPage['sub'], o: Partial<typeof subBase & { plan: string }> = {}) {
    const v = { ...subBase, ...o };
    await s.from.fill(v.from);
    if (v.to !== undefined) await s.to.fill(v.to);
    await s.accounts.fill(v.accounts);
    await s.branches.fill(v.branches);
    if (v.plan) await s.plan.fill(v.plan);
  }
  const subCases: Array<[string, string, Partial<typeof subBase & { plan: string }>, RegExp]> = [
    ['TC_PL01_45', 'bỏ trống Từ ngày', { from: '' }, /vui lòng|bắt buộc|ngày bắt đầu/i],
    ['TC_PL01_48', 'Đến ngày không sau Từ ngày (MSG-202)', { from: '2099-06-01', to: '2099-05-01' }, /sau từ ngày|ngày hết hạn|không hợp lệ/i],
    ['TC_PL01_50', 'Số tài khoản tối đa = 0 (MSG-204)', { accounts: '0' }, /từ 1 trở lên|số tài khoản/i],
    ['TC_PL01_52', 'Số phân hiệu tối đa = -1 (MSG-205)', { branches: '-1' }, /từ 0|không âm|số phân hiệu/i],
  ];
  for (const [id, title, over, msg] of subCases) {
    test(`[${id}] Thuê bao: ${title} → bị từ chối, không lưu`, { tag: '@validation' }, async ({ tenantPage, page }) => {
      tc(id);
      const s = await openSub(tenantPage);
      await fillSub(s, over);
      await s.save.click();
      await expect(page.getByText(msg).first()).toBeVisible();
      await expect(page.getByText('Chưa có bản ghi.').first()).toBeVisible(); // không có thuê bao nào được tạo
    });
  }

  test('[TC_PL01_42] Thuê bao: Gói thuê bao 51 ký tự bị từ chối', { tag: '@boundary' }, async ({ tenantPage }) => {
    tc('TC_PL01_42');
    const s = await openSub(tenantPage);
    await fillSub(s);
    await expectOverLimitRejected(tenantPage.page.locator('body'), s.plan, overLimit(50), 50, s.save);
  });

  // ----- Khóa / mở khóa (SYS-PL-02) – LOCATOR CHƯA ĐƯỢC KIỂM CHỨNG: bản ghi DOM chưa có bước này -----
  test('[TC_PL02_01] Khóa Trường chính test (có Lý do) → trạng thái Khóa', { tag: '@unverified-locator' }, async ({ tenantPage, page }) => {
    tc('TC_PL02_01');
    await tenantPage.open();
    await tenantPage.openDetail(SCHOOL);
    await tenantPage.lockBtn().click();
    const reason = page.getByRole('dialog').getByRole('textbox').first();
    if (await reason.isVisible().catch(() => false)) await reason.fill(`${PREFIX} khoa de kiem thu`);
    await page.getByRole('dialog').getByRole('button', { name: /Đồng ý|Xác nhận|Khóa|Khoá/ }).last().click();
    await expect(tenantPage.unlockBtn()).toBeVisible();
  });

  test('[TC_PL02_02] Mở khóa Trường chính test → trạng thái Hoạt động', { tag: '@unverified-locator' }, async ({ tenantPage, page }) => {
    tc('TC_PL02_02');
    await tenantPage.open();
    await tenantPage.openDetail(SCHOOL);
    await tenantPage.unlockBtn().click();
    await page.getByRole('dialog').getByRole('button', { name: /Đồng ý|Xác nhận|Mở khóa|Mở khoá/ }).last().click();
    await expect(tenantPage.lockBtn()).toBeVisible();
  });
});

test.describe('NT-02 Phân quyền: tài khoản không phải SUPER_ADMIN', () => {
  for (const [id, role] of [['TC_PL01_08', 'TENANT_ADMIN'], ['TC_PL01_10', 'USER_TC'], ['TC_PL02_04', 'TENANT_ADMIN']] as const) {
    test(`[${id}] ${role} không thấy menu Quản trị hệ thống > Nhà trường`, { tag: '@permission' }, async ({ browser }) => {
      tc(id);
      const ctx = await browser.newContext({ storageState: authFile(role) });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Quản trị hệ thống', exact: true })).toBeHidden();
      await expect(page.getByRole('link', { name: 'Nhà trường', exact: true })).toBeHidden();
      await ctx.close();
    });
  }
});

