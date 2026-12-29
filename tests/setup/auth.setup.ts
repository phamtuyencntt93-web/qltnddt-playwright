import { test as setup, expect } from '@fixtures/test';
import { account, authFile, hasAccount } from '@config/env';
import { loadJson } from '@utils/data-loader';
import * as fs from 'fs';

interface Role { key: string; note?: string }
const roles = loadJson<Role[]>('roles.json');

/**
 * Đăng nhập MỘT lần mỗi vai trò và lưu phiên vào .auth/ để các spec nghiệp vụ dùng lại.
 * Không lặp đăng nhập → không làm tăng số phiên đang mở của tài khoản (giới hạn 3 phiên/tài khoản).
 */
for (const role of roles) {
  setup(`đăng nhập và lưu phiên: ${role.key}`, async ({ loginPage, page }) => {
    setup.skip(!hasAccount(role.key), `Chưa cấu hình ACC_${role.key}_USER/PASS`);
    const cred = account(role.key);
    await loginPage.open();
    await loginPage.login(cred.user, cred.pass);
    await loginPage.expectLoggedIn();
    await expect(page.getByRole('button', { name: /Đăng nhập/ })).toBeHidden();
    fs.mkdirSync('.auth', { recursive: true });
    await page.context().storageState({ path: authFile(role.key) });
  });
}
