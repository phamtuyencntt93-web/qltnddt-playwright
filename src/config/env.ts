import 'dotenv/config';

const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

/** Toàn bộ cấu hình đọc từ biến môi trường / file .env – không hardcode trong mã nguồn. */
export const env = {
  baseUrl: (process.env.BASE_URL ?? '').replace(/\/$/, ''),
  loginPath: process.env.LOGIN_PATH ?? '/dang-nhap-he-thong',
  browser: (process.env.BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit',
  headless: (process.env.HEADLESS ?? 'true') !== 'false',
  workers: num(process.env.WORKERS, 1),
  actionTimeout: num(process.env.ACTION_TIMEOUT_MS, 10_000),
  navigationTimeout: num(process.env.NAVIGATION_TIMEOUT_MS, 30_000),
  expectTimeout: num(process.env.EXPECT_TIMEOUT_MS, 8_000),
  logLevel: process.env.LOG_LEVEL ?? 'info',
  testSchoolLevel: process.env.TEST_SCHOOL_LEVEL ?? 'Mầm non',
  allowFailedLoginOnRealAccount: process.env.ALLOW_FAILED_LOGIN_ON_REAL_ACCOUNT === 'true',
};

export interface Credential { user: string; pass: string }

const keyName = (key: string) => key.toUpperCase().replace(/[^A-Z0-9]/g, '_');

export function hasAccount(key: string): boolean {
  const k = keyName(key);
  return !!process.env[`ACC_${k}_USER`] && !!process.env[`ACC_${k}_PASS`];
}

export function account(key: string): Credential {
  const k = keyName(key);
  const user = process.env[`ACC_${k}_USER`];
  const pass = process.env[`ACC_${k}_PASS`];
  if (!user || !pass) throw new Error(`Thiếu biến môi trường ACC_${k}_USER / ACC_${k}_PASS`);
  return { user, pass };
}

/** Đường dẫn phiên đã lưu cho một vai trò (tạo bởi tests/setup/auth.setup.ts). */
export const authFile = (role: string) => `.auth/${keyName(role)}.json`;
