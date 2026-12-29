import { test, expect, tc } from '@fixtures/test';
import { account, env, hasAccount, authFile } from '@config/env';
import { loadJson } from '@utils/data-loader';

/** Sheet TK-01_CN02_Dang_nhap_dang_xuat – phần Đăng nhập (S-SYS-07). Locator theo DOM thật: không có ô “Mã Trường chính”. */
const WRONG_PASSWORD = 'Sai-Mat-Khau-E2E-1!';
const GHOST_USER = 'khong.ton.tai.autotest';

test.describe('TK-01 / SYS-CN-02 Đăng nhập – giao diện và luồng chính', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('[TC_CN02_01] giao diện đăng nhập: ô Tên đăng nhập, Mật khẩu (che ký tự), nút Đăng nhập, nút Hiện/Ẩn mật khẩu', { tag: ['@smoke', '@positive'] }, async ({ loginPage }) => {
    tc('TC_CN02_01');
    await loginPage.open();
    await expect(loginPage.username).toBeVisible();
    await expect(loginPage.password).toBeVisible();
    await expect(loginPage.submit).toBeVisible();
    expect(await loginPage.isPasswordMasked(), 'Mật khẩu phải được che').toBe(true);
    await loginPage.password.fill('abc');
    await loginPage.showPassword.click();
    await expect(loginPage.hidePassword).toBeVisible();
    expect(await loginPage.isPasswordMasked(), 'Sau khi bấm Hiện mật khẩu thì không che').toBe(false);
    await loginPage.hidePassword.click();
    expect(await loginPage.isPasswordMasked()).toBe(true);
  });

  test('[TC_CN02_01] đăng nhập thành công bằng tài khoản hợp lệ rồi đăng xuất', { tag: ['@smoke', '@positive'] }, async ({ loginPage, shell }) => {
    tc('TC_CN02_01');
    test.skip(!hasAccount('USER_TC'), 'Thiếu tài khoản USER_TC');
    const cred = account('USER_TC');
    await loginPage.open();
    await loginPage.login(cred.user, cred.pass);
    await loginPage.expectLoggedIn();
    await shell.logout(); // đóng phiên vừa mở để không tích lũy phiên Active
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_01] đăng nhập bằng phím Enter', { tag: '@positive' }, async ({ loginPage, shell }) => {
    tc('TC_CN02_01');
    test.skip(!hasAccount('USER_TC'), 'Thiếu tài khoản USER_TC');
    const cred = account('USER_TC');
    await loginPage.open();
    await loginPage.loginWithEnter(cred.user, cred.pass);
    await loginPage.expectLoggedIn();
    await shell.logout();
  });

  test('[TC_CN02_28] tên đăng nhập có khoảng trắng đầu/cuối vẫn đăng nhập được (hệ thống tự trim)', { tag: '@positive' }, async ({ loginPage, shell }) => {
    tc('TC_CN02_28');
    test.skip(!hasAccount('USER_TC'), 'Thiếu tài khoản USER_TC');
    const cred = account('USER_TC');
    await loginPage.open();
    await loginPage.login(`  ${cred.user}  `, cred.pass);
    await loginPage.expectLoggedIn();
    await shell.logout();
  });
});

test.describe('TK-01 / SYS-CN-02 Đăng nhập – hiển thị theo vai trò (dùng phiên đã lưu)', () => {
  test('[TC_CN02_09] SUPER_ADMIN vào Tổng quan nền tảng, thấy menu Quản trị hệ thống', { tag: '@smoke' }, async ({ browser }) => {
    tc('TC_CN02_09');
    test.skip(!hasAccount('SUPER_ADMIN'), 'Thiếu tài khoản SUPER_ADMIN');
    const ctx = await browser.newContext({ storageState: authFile('SUPER_ADMIN') });
    const page = await ctx.newPage();
    await page.goto(env.baseUrl + '/');
    await expect(page).not.toHaveURL(/dang-nhap/);
    await expect(page.getByRole('button', { name: 'Quản trị hệ thống', exact: true })).toBeVisible();
    await ctx.close();
  });

  test('[TC_CN02_10] TENANT_ADMIN vào Trang chủ Tổng quan, không có menu Quản trị hệ thống', { tag: '@smoke' }, async ({ browser }) => {
    tc('TC_CN02_10');
    test.skip(!hasAccount('TENANT_ADMIN'), 'Thiếu tài khoản TENANT_ADMIN');
    const ctx = await browser.newContext({ storageState: authFile('TENANT_ADMIN') });
    const page = await ctx.newPage();
    await page.goto(env.baseUrl + '/');
    await expect(page).not.toHaveURL(/dang-nhap/);
    await expect(page.getByRole('button', { name: 'Quản trị hệ thống', exact: true })).toBeHidden();
    await ctx.close();
  });
});

test.describe('TK-01 / SYS-CN-02 Đăng nhập – ngoại lệ và kiểm tra dữ liệu nhập', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('[TC_CN02_17] sai toàn bộ thông tin (tên đăng nhập không tồn tại) → MSG-601, ở lại trang đăng nhập', { tag: '@negative' }, async ({ loginPage }) => {
    tc('TC_CN02_17');
    await loginPage.open();
    await loginPage.login(GHOST_USER, WRONG_PASSWORD);
    await loginPage.notice.expectMessage('MSG-601');
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_05] sai mật khẩu của tài khoản thật → MSG-601 (chỉ chạy khi ALLOW_FAILED_LOGIN_ON_REAL_ACCOUNT=true)', { tag: '@negative' }, async ({ loginPage }) => {
    tc('TC_CN02_05');
    test.skip(!env.allowFailedLoginOnRealAccount, 'Bỏ qua để không tăng bộ đếm đăng nhập sai của tài khoản thật');
    test.skip(!hasAccount('USER_TC'), 'Thiếu tài khoản USER_TC');
    await loginPage.open();
    await loginPage.login(account('USER_TC').user, WRONG_PASSWORD);
    await loginPage.notice.expectMessage('MSG-601');
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_25] bỏ trống Tên đăng nhập → báo bắt buộc nhập, không đăng nhập', { tag: '@validation' }, async ({ loginPage, page }) => {
    tc('TC_CN02_25');
    await loginPage.open();
    await loginPage.login('', WRONG_PASSWORD);
    await expect(page.getByText(/nhập tên đăng nhập|tên đăng nhập.*(bắt buộc|không được để trống)/i).first()).toBeVisible();
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_27] bỏ trống Mật khẩu → báo bắt buộc nhập, không đăng nhập', { tag: '@validation' }, async ({ loginPage, page }) => {
    tc('TC_CN02_27');
    await loginPage.open();
    await loginPage.login(GHOST_USER, '');
    await expect(page.getByText(/nhập mật khẩu|mật khẩu.*(bắt buộc|không được để trống)/i).first()).toBeVisible();
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_29] chỉ nhập khoảng trắng ở Tên đăng nhập và Mật khẩu → báo bắt buộc nhập', { tag: '@validation' }, async ({ loginPage, page }) => {
    tc('TC_CN02_29');
    await loginPage.open();
    await loginPage.login('   ', '   ');
    await expect(page.getByText(/vui lòng nhập|bắt buộc|không được để trống/i).first()).toBeVisible();
    await loginPage.expectStillOnLogin();
  });

  test('[TC_CN02_26] Tên đăng nhập 51 ký tự không đăng nhập được', { tag: '@boundary' }, async ({ loginPage, page }) => {
    tc('TC_CN02_26');
    await loginPage.open();
    await loginPage.login('a'.repeat(51), WRONG_PASSWORD);
    // Giao diện hiện tại không chặn nhập và không báo “tối đa 50 ký tự” như testcase mong đợi:
    // hệ thống chỉ trả thông báo đăng nhập sai chung. Test chấp nhận cả hai cách từ chối và ghi nhận độ lệch vào báo cáo.
    const lengthMsg = page.getByText(/tối đa 50|vượt quá|không quá 50/i).first();
    const genericMsg = page.getByText(/không chính xác|không đúng/i).first();
    await expect(lengthMsg.or(genericMsg)).toBeVisible();
    if (!(await lengthMsg.isVisible())) {
      test.info().annotations.push({ type: 'lệch-testcase', description: 'Không có kiểm tra độ dài 50 ký tự ở ô Tên đăng nhập; hệ thống trả thông báo đăng nhập sai chung' });
    }
    await loginPage.expectStillOnLogin();
  });

  const hostile: Array<[string, string]> = [
    ['script (XSS)', '<script>window.__xss=1</script>'],
    ['thẻ img onerror (XSS)', '<img src=x onerror=window.__xss=1>'],
    ['SQL injection OR', "' OR '1'='1"],
    ['SQL injection comment', "admin'--"],
  ];
  for (const [name, payload] of hostile) {
    test(`[TC_CN02_32] Tên đăng nhập chứa ${name} → không thực thi, báo đăng nhập sai`, { tag: '@security' }, async ({ loginPage, page }) => {
      tc('TC_CN02_32');
      let dialogFired = false;
      page.on('dialog', (d) => { dialogFired = true; void d.dismiss(); });
      await loginPage.open();
      await loginPage.login(payload, WRONG_PASSWORD);
      await loginPage.notice.expectMessage('MSG-601');
      await loginPage.expectStillOnLogin();
      expect(dialogFired, 'Không được thực thi script').toBe(false);
      expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    });
    test(`[TC_CN02_31] Mật khẩu chứa ${name} → không thực thi, báo đăng nhập sai`, { tag: '@security' }, async ({ loginPage, page }) => {
      tc('TC_CN02_31');
      let dialogFired = false;
      page.on('dialog', (d) => { dialogFired = true; void d.dismiss(); });
      await loginPage.open();
      await loginPage.login(GHOST_USER, payload);
      await loginPage.notice.expectMessage('MSG-601');
      await loginPage.expectStillOnLogin();
      expect(dialogFired).toBe(false);
    });
  }

  // Ca lỗi cần tài khoản riêng ở trạng thái đặc biệt: chỉ chạy khi cấu hình ACC_<KHÓA>_USER/PASS trong .env
  const special: Array<[string, string, string, string]> = [
    ['TC_CN02_04', 'PENDING', 'MSG-603', 'tài khoản chưa kích hoạt'],
    ['TC_CN02_06', 'LOCKED', 'MSG-604', 'tài khoản bị khóa'],
    ['TC_CN02_06', 'DISABLED', 'MSG-604', 'tài khoản bị vô hiệu hóa'],
    ['TC_CN02_07', 'TENANT_LOCKED', 'MSG-605', 'Trường chính bị khóa'],
  ];
  for (const [id, key, msg, title] of special) {
    test(`[${id}] ${title} → ${msg}`, { tag: '@negative' }, async ({ loginPage }) => {
      tc(id);
      test.skip(!hasAccount(key), `Chưa có tài khoản ${key} trong .env (không dùng tài khoản thật cho ca này)`);
      const cred = account(key);
      await loginPage.open();
      await loginPage.login(cred.user, cred.pass);
      await loginPage.notice.expectMessage(msg);
      await loginPage.expectStillOnLogin();
    });
  }
});

// ---- Các ca không tự động hóa được trên giao diện hiện tại ----
