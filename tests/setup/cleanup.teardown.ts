import { test as teardown } from '@fixtures/test';
import { authFile, hasAccount } from '@config/env';
import { TenantPage } from '@pages/TenantPage';
import { PlaceCatalogPage } from '@pages/PlaceCatalogPage';
import { LibraryCatalogPage, TABS } from '@pages/LibraryCatalogPage';
import { CrudScreen } from '@pages/CrudScreen';
import { ncc, nguon, nguoiDung, nsx, phanHieu, tvKhung, tvNxb, tvTacGia } from '@pages/screens';

/**
 * Chạy SAU CÙNG: dọn mọi dữ liệu có mã AUTOTEST còn sót (kể cả khi test fail giữa chừng).
 * Chỉ tác động bản ghi mang tiền tố AUTOTEST (assertOwned chặn mọi bản ghi khác).
 */
teardown('dọn dữ liệu AUTOTEST', async ({ browser }) => {
  teardown.skip(!hasAccount('SUPER_ADMIN'), 'Không có tài khoản SUPER_ADMIN');
  const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
  const page = await ctx.newPage();

  const removedSchools = await new TenantPage(page).sweepOwned().catch((e: unknown) => { console.warn('Dọn Nhà trường lỗi:', e); return 0; });
  console.log(`Đã xóa ${removedSchools} nhà trường AUTOTEST`);

  const lib = new LibraryCatalogPage(page);
  await lib.open();
  for (const spec of Object.values(TABS)) await lib.sweepTab(spec).catch((e: unknown) => console.warn(`Dọn tab ${spec.tab} lỗi:`, e));

  const place = new PlaceCatalogPage(page);
  await place.open();
  await place.hideAllOwned().catch((e: unknown) => console.warn('Ẩn địa danh AUTOTEST lỗi:', e));

  await ctx.close();
});

/** Dọn dữ liệu AUTOTEST của các màn hình Quản trị nhà trường/Cơ cấu trường học (phiên TENANT_ADMIN). */
teardown('dọn dữ liệu AUTOTEST của Trường chính', async ({ browser }) => {
  teardown.skip(!hasAccount('TENANT_ADMIN'), 'Không có tài khoản TENANT_ADMIN');
  const ctx = await browser.newContext({ storageState: authFile('TENANT_ADMIN') });
  const page = await ctx.newPage();
  for (const cfg of [nguoiDung, phanHieu, nguon, tvNxb, tvKhung, tvTacGia, nsx, ncc]) {
    const s = new CrudScreen(page, cfg);
    await s.open().then(() => s.sweep()).catch((e: unknown) => console.warn(`Dọn ${cfg.title} lỗi:`, e));
  }
  await ctx.close();
});
