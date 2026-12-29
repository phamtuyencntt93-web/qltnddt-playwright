import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { registerCrudSuite } from '@fixtures/crud-suite';
import { CrudScreen } from '@pages/CrudScreen';
import { tvKhung, tvNxb, tvTacGia } from '@pages/screens';

/**
 * Sheet TC_danhmucthuviencs – Cơ cấu trường học > Danh mục thư viện của Trường chính (SYS-CC-10).
 * Giao diện hiện có 4 tab: Chức năng, Khung phân loại, Nhà xuất bản, Tác giả. Testcase còn mô tả “loại sổ” (Ký hiệu loại sổ, Số đã cấp)
 * – chưa thấy trên giao diện nên các ca CC10_14..20 chưa tự động hóa (lệch testcase).
 */
registerCrudSuite(tvNxb, {
  list: ['TC_CC10_01'], create: ['TC_CC10_02'], edit: ['TC_CC10_02'], cancel: ['TC_CC10_09'], remove: ['TC_CC10_04'], filter: ['TC_CC10_40'],
  required: { code: ['TC_CC10_28'], name: ['TC_CC10_31'] },
  boundary: { code: ['TC_CC10_29'], name: ['TC_CC10_32'], place: ['TC_CC10_33'] },
  duplicate: { code: ['TC_CC10_30'] },
});
registerCrudSuite(tvKhung, {
  create: [], remove: [],
  required: { symbol: ['TC_CC10_21'], base: ['TC_CC10_24'] },
  boundary: { symbol: ['TC_CC10_22'], base: ['TC_CC10_25'], group: ['TC_CC10_26'], detail: ['TC_CC10_27'] },
  duplicate: { symbol: ['TC_CC10_23'] },
});
registerCrudSuite(tvTacGia, {
  create: [], remove: [],
  required: { code: ['TC_CC10_34'], name: ['TC_CC10_37'] },
  boundary: { code: ['TC_CC10_35'], name: ['TC_CC10_38'], home: ['TC_CC10_39'] },
  duplicate: { code: ['TC_CC10_36'] },
});

test.describe('Danh mục thư viện cơ sở – Ngừng sử dụng / Sử dụng lại dòng riêng (SYS-CC-10)', () => {
  test.use({ storageState: authFile('TENANT_ADMIN') });
  test.describe.configure({ mode: 'serial', retries: 0 });
  let code = '';
  test.afterAll(async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: authFile('TENANT_ADMIN') });
    const s = new CrudScreen(await ctx.newPage(), tvNxb);
    await s.open().then(() => s.sweep()).catch((e: unknown) => console.warn('Dọn NXB test không hoàn tất:', e));
    await ctx.close();
  });

  test('[TC_CC10_03] Ngừng sử dụng rồi Sử dụng lại dòng riêng (Nhà xuất bản)', { tag: '@positive' }, async ({ page }) => {
    tc('TC_CC10_03');
    const s = new CrudScreen(page, tvNxb);
    code = s.code('STOP');
    await s.open();
    await s.create(code);
    await s.searchFor(code);
    await s.row(code).getByRole('button', { name: 'Ngừng sử dụng' }).click();
    await s.confirmIfAsked();
    await expect(s.row(code).getByRole('button', { name: 'Sử dụng lại' })).toBeVisible();
    await s.row(code).getByRole('button', { name: 'Sử dụng lại' }).click();
    await s.confirmIfAsked();
    await expect(s.row(code).getByRole('button', { name: 'Ngừng sử dụng' })).toBeVisible();
  });
});
