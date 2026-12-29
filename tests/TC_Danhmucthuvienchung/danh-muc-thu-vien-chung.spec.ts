import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { uniqueCode, PREFIX } from '@utils/safe-data';
import { expectRequiredError } from '@pages/helpers';
import { LibraryCatalogPage, TABS, TabSpec } from '@pages/LibraryCatalogPage';

/**
 * Sheet NT-08_PL12_Danh_muc_thu_vien (Quản trị hệ thống > Danh mục thư viện): 3 tab Khung phân loại / Nhà xuất bản / Tác giả.
 * AN TOÀN DỮ LIỆU: chỉ tạo dòng có mã AUTOTEST_*, sau đó Xóa mềm chính các dòng đó; dòng thật chỉ được xem.
 */
test.use({ storageState: authFile('SUPER_ADMIN') });

test.describe('NT-08 / SYS-PL-12 Danh mục thư viện – tra cứu (chỉ đọc)', () => {
  test('[TC_PL12_01] mở danh mục: có đủ 3 tab Khung phân loại, Nhà xuất bản, Tác giả', { tag: ['@smoke', '@positive'] }, async ({ libPage, page }) => {
    tc('TC_PL12_01');
    await libPage.open();
    for (const t of ['Khung phân loại', 'Nhà xuất bản', 'Tác giả'] as const) {
      await libPage.selectTab(t);
      await expect(page.getByRole('button', { name: 'Tải lại' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Nhập Excel' })).toBeVisible();
    }
  });
});

for (const [key, spec] of Object.entries(TABS) as Array<[string, TabSpec]>) {
  test.describe(`NT-08 / SYS-PL-12 Tab “${spec.tab}” – vòng đời một dòng test`, () => {
    test.describe.configure({ mode: 'serial', retries: 0 });
    const CODE = uniqueCode(`TV${key.slice(0, 2)}`);
    const NAME = `${PREFIX} ${spec.tab} ${CODE.slice(-5)}`;

    test.afterAll(async ({ browser }) => {
      const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
      const page = await ctx.newPage();
      const lib = new LibraryCatalogPage(page);
      await lib.open();
      await lib.sweepTab(spec).catch((e: unknown) => console.warn(`Dọn dẹp tab ${spec.tab} không hoàn tất:`, e));
      await ctx.close();
    });

    test(`[TC_PL12_02] thêm dòng mới ở tab ${spec.tab} → hiện trong danh sách`, { tag: ['@smoke', '@positive'] }, async ({ libPage }) => {
      tc('TC_PL12_02', 'TC_PL12_09');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.create(spec, CODE, NAME);
      await libPage.searchBy(CODE);
      await expect(libPage.row(CODE)).toHaveCount(1);
    });

    test(`[TC_PL12_02] bỏ trống mã khi thêm ở tab ${spec.tab} → báo bắt buộc nhập`, { tag: '@validation' }, async ({ libPage }) => {
      tc('TC_PL12_02');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.openCreate(spec);
      await libPage.nameField(spec).fill(`${PREFIX} thieu ma`);
      await libPage.submitNew().click();
      await expectRequiredError(libPage.dialog);
      await expect(libPage.dialog).toBeVisible();
      await libPage.cancelBtn().click();
    });

    test(`[TC_PL12_02] trùng mã (khác hoa/thường) ở tab ${spec.tab} bị từ chối (MSG-1241)`, { tag: '@negative' }, async ({ libPage }) => {
      tc('TC_PL12_02', 'TC_PL12_12');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.openCreate(spec);
      await libPage.codeField(spec).fill(CODE.toLowerCase());
      await libPage.nameField(spec).fill(`${PREFIX} trung ma`);
      await libPage.submitNew().click();
      await libPage.notice.expectText(/đã tồn tại|trùng/i);
      await expect(libPage.dialog).toBeVisible();
      await libPage.cancelBtn().click();
      await libPage.searchBy(CODE);
      await expect(libPage.row(CODE)).toHaveCount(1);
    });

    test(`[TC_PL12_10] bộ lọc tab ${spec.tab}: tìm theo mã và Xoá lọc`, { tag: '@positive' }, async ({ libPage }) => {
      tc('TC_PL12_10');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.searchBy(CODE);
      await expect(libPage.row(CODE)).toHaveCount(1);
      await libPage.clearBtn.click();
      await expect(libPage.search).toHaveValue('');
    });

    test(`[TC_PL12_02] sửa dòng test ở tab ${spec.tab}: đổi tên rồi Cập nhật`, { tag: '@positive' }, async ({ libPage }) => {
      tc('TC_PL12_02');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.searchBy(CODE);
      await libPage.row(CODE).getByRole('button', { name: 'Sửa' }).click();
      await libPage.nameField(spec).fill(`${NAME} (sua)`);
      await libPage.submitUpdate().click();
      await expect(libPage.dialog).toBeHidden();
      await libPage.searchBy(CODE);
      await expect(libPage.row(CODE)).toContainText('(sua)');
    });

    test(`[TC_PL12_06] bấm Huỷ khi đang sửa ở tab ${spec.tab} → không lưu`, { tag: '@negative' }, async ({ libPage, page }) => {
      tc('TC_PL12_06');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.searchBy(CODE);
      await libPage.row(CODE).getByRole('button', { name: 'Sửa' }).click();
      await libPage.nameField(spec).fill(`${PREFIX} KHONG-LUU`);
      await libPage.cancelBtn().click();
      const confirm = page.getByRole('button', { name: /Đồng ý|Xác nhận|Thoát/ });
      if (await confirm.first().isVisible().catch(() => false)) await confirm.first().click(); // MSG-006
      await expect(libPage.dialog).toBeHidden();
      await libPage.searchBy(CODE);
      await expect(libPage.row(CODE)).not.toContainText('KHONG-LUU');
    });

    test(`[TC_PL12_02] Ngừng sử dụng rồi Kích hoạt sử dụng lại ở tab ${spec.tab}`, { tag: '@positive' }, async ({ libPage, page }) => {
      tc('TC_PL12_02');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.searchBy(CODE);
      await libPage.row(CODE).getByRole('button', { name: 'Ngừng sử dụng' }).click();
      await page.getByRole('button', { name: 'Xác nhận' }).click();
      await expect(libPage.row(CODE).getByRole('button', { name: 'Kích hoạt sử dụng' })).toBeVisible();
      await libPage.row(CODE).getByRole('button', { name: 'Kích hoạt sử dụng' }).click();
      await page.getByRole('button', { name: 'Xác nhận' }).click();
      await expect(libPage.row(CODE).getByRole('button', { name: 'Ngừng sử dụng' })).toBeVisible();
    });

    test(`[TC_PL12_03] Xóa mềm dòng test ở tab ${spec.tab} → biến mất khỏi danh sách`, { tag: '@positive' }, async ({ libPage }) => {
      tc('TC_PL12_03');
      await libPage.open();
      await libPage.selectTab(spec.tab);
      await libPage.softDelete(CODE);
      await libPage.searchBy(CODE);
      await expect(libPage.row(CODE)).toHaveCount(0);
    });
  });
}

test.describe('NT-08 Phân quyền: không phải SUPER_ADMIN', () => {
  for (const [id, role] of [['TC_PL12_04', 'TENANT_ADMIN'], ['TC_PL12_07', 'USER_TC']] as const) {
    test(`[${id}] ${role} không thấy menu Quản trị hệ thống > Danh mục thư viện`, { tag: '@permission' }, async ({ browser }) => {
      tc(id);
      const ctx = await browser.newContext({ storageState: authFile(role) });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Quản trị hệ thống', exact: true })).toBeHidden();
      await expect(page.getByRole('link', { name: 'Danh mục thư viện', exact: true })).toBeHidden();
      await ctx.close();
    });
  }
});

