import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { registerCrudSuite } from '@fixtures/crud-suite';
import { CrudScreen } from '@pages/CrudScreen';
import { phanHieu } from '@pages/screens';

/** Sheet TC_phanhieu – Quản trị nhà trường > Phân hiệu (SYS-TC-03, SYS-TC-04). Phân hiệu test: mã AUTOTEST_*, xóa sau khi chạy. */
registerCrudSuite(phanHieu, {
  list: ['TC_TC03_01'],
  create: ['TC_TC03_02'], edit: ['TC_TC03_03'], cancel: ['TC_TC03_04'], filter: ['TC_TC03_33'], remove: ['TC_TC04_03'],
  required: { code: ['TC_TC03_11'], name: ['TC_TC03_14'] },
  boundary: { code: ['TC_TC03_12'], name: ['TC_TC03_15'], short: ['TC_TC03_16'], address: ['TC_TC03_25'], manager: ['TC_TC03_26'], position: ['TC_TC03_27'], phone: ['TC_TC03_28'], email: ['TC_TC03_29'] },
  duplicate: { code: ['TC_TC03_13'] },
  format: [
    { key: 'email', bad: ['khong-phai-email', 'a@'], ids: ['TC_TC03_30'] },
    { key: 'distance', bad: ['-1'], ids: ['TC_TC03_31'], error: /không âm|≥ ?0|lớn hơn|khoảng cách/i },
  ],
  permission: [{ ids: ['TC_TC03_09'], role: 'USER_TC', menu: 'Phân hiệu' }],
});

test.describe('Phân hiệu – ngừng hoạt động / kích hoạt lại (SYS-TC-04)', () => {
  test.use({ storageState: authFile('TENANT_ADMIN') });
  test.describe.configure({ mode: 'serial', retries: 0 });
  let code = '';

  test.afterAll(async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: authFile('TENANT_ADMIN') });
    const s = new CrudScreen(await ctx.newPage(), phanHieu);
    await s.open().then(() => s.sweep()).catch((e: unknown) => console.warn('Dọn phân hiệu test không hoàn tất:', e));
    await ctx.close();
  });

  test('[TC_TC04_01] Ngừng hoạt động phân hiệu test → có nút Kích hoạt lại', { tag: '@positive' }, async ({ page }) => {
    tc('TC_TC04_01');
    const s = new CrudScreen(page, phanHieu);
    code = s.code('STOP');
    await s.open();
    await s.create(code);
    await s.searchFor(code);
    await s.row(code).getByRole('button', { name: 'Ngừng hoạt động đơn vị' }).click();
    await s.confirmIfAsked();
    await expect(s.row(code).getByRole('button', { name: 'Kích hoạt lại đơn vị' })).toBeVisible();
  });

  test('[TC_TC04_02] Kích hoạt lại phân hiệu test → trở về hoạt động', { tag: '@positive' }, async ({ page }) => {
    tc('TC_TC04_02');
    const s = new CrudScreen(page, phanHieu);
    await s.open();
    await s.searchFor(code);
    await s.row(code).getByRole('button', { name: 'Kích hoạt lại đơn vị' }).click();
    await s.confirmIfAsked();
    await expect(s.row(code).getByRole('button', { name: 'Ngừng hoạt động đơn vị' })).toBeVisible();
  });
});
