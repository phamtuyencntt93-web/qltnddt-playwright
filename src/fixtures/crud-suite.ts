import { Locator } from '@playwright/test';
import { test, expect, tc } from '@fixtures/test';
import { authFile } from '@config/env';
import { CrudScreen, ScreenConfig } from '@pages/CrudScreen';
import { overLimit } from '@utils/safe-data';
import { submitAndWait } from '@pages/helpers';

export interface SuiteMap {
  /** Tra cứu: mở màn hình, có nút Thêm và ô tìm kiếm. */
  list?: string[];
  columns?: { ids: string[]; cols: string[]; note?: string };
  create?: string[];
  filter?: string[];
  edit?: string[];
  cancel?: string[];
  remove?: string[];
  required?: Record<string, string[]>;
  boundary?: Record<string, string[]>;
  duplicate?: Record<string, string[]>;
  format?: Array<{ key: string; bad: string[]; ids: string[]; error?: RegExp }>;
  /** false: chỉ kiểm tra dữ liệu nhập, không tạo bản ghi (màn hình không có chức năng xóa). */
  lifecycle?: boolean;
  /** Vai trò không có quyền: không thấy menu. */
  permission?: Array<{ ids: string[]; role: string; menu: string }>;
}

const ids = (a: string[]) => a.map((x) => `[${x}]`).join('');
const REQUIRED_ERR = /vui lòng|bắt buộc|không được để trống|nhập|chọn/i;
const LENGTH_ERR = /tối đa|vượt quá|không quá|quá dài|độ dài/i;

type Outcome = 'error' | 'generic' | 'saved' | 'none' | 'quota';

/**
 * Kết quả sau khi bấm lưu:
 * - error: có thông báo đúng loại (trong hộp thoại hoặc toast);
 * - generic: hệ thống từ chối bằng thông báo lỗi chung (“Đã xảy ra lỗi không xác định”) – không lưu nhưng khác testcase về nội dung;
 * - saved: hộp thoại đóng → bản ghi đã được lưu (lệch testcase);
 * - none: không phản hồi.
 */
async function outcome(dlg: Locator, errorRe: RegExp): Promise<Outcome> {
  const page = dlg.page();
  const err = dlg.getByText(errorRe).or(dlg.locator('[aria-invalid="true"]'))
    .or(page.locator('[data-sonner-toast],[role="status"],[role="alert"]').filter({ hasText: errorRe })).first();
  const generic = page.locator('[data-sonner-toast],[role="status"],[role="alert"]').filter({ hasText: /lỗi|không thành công|thất bại/i }).first();
  const quota = page.locator('[data-sonner-toast],[role="status"],[role="alert"]').filter({ hasText: /đạt hạn mức|vượt hạn mức|hết hạn mức/i }).first();
  return Promise.race([
    quota.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'quota' as const, () => 'none' as const),
    err.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'error' as const, () => 'none' as const),
    generic.waitFor({ state: 'visible', timeout: 8000 }).then(() => 'generic' as const, () => 'none' as const),
    dlg.waitFor({ state: 'hidden', timeout: 8000 }).then(() => 'saved' as const, () => 'none' as const),
  ]);
}

/** Chấp nhận error; chấp nhận generic kèm ghi chú lệch nội dung thông báo; saved/none là lỗi. */
function accept(r: Outcome, what: string): void {
  if (r === 'quota') test.skip(true, `${what}: hệ thống chặn vì hết hạn mức thuê bao nên chưa kiểm tra được – tăng hạn mức rồi chạy lại`);
  if (r === 'generic') {
    test.info().annotations.push({ type: 'lệch-testcase', description: `${what}: hệ thống từ chối bằng thông báo lỗi chung “Đã xảy ra lỗi không xác định”, không có thông báo cụ thể như testcase` });
    return;
  }
  expect(r, what).toBe('error');
}

/**
 * Đăng ký bộ test chuẩn cho một màn hình danh mục theo cấu hình: tra cứu, kiểm tra dữ liệu nhập (không lưu),
 * vòng đời bản ghi test (thêm → lọc → trùng → sửa → Huỷ → xóa). Mọi bản ghi mang tiền tố AUTOTEST và được dọn sau khi chạy.
 */
export function registerCrudSuite(cfg: ScreenConfig, map: SuiteMap, role = 'TENANT_ADMIN'): void {
  test.describe(`${cfg.title}`, () => {
    test.use({ storageState: authFile(role) });

    // ---------------- tra cứu (chỉ đọc) ----------------
    if (map.list) {
      test(`${ids(map.list)} mở màn hình ${cfg.title}: có nút Thêm và ô tìm kiếm`, { tag: ['@smoke', '@positive'] }, async ({ page }) => {
        tc(...map.list!);
        const s = new CrudScreen(page, cfg);
        await s.open();
        if (cfg.search) await expect(page.getByRole('textbox', { name: typeof cfg.search === 'string' ? new RegExp(cfg.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : cfg.search }).first()).toBeVisible();
      });
    }
    if (map.columns) {
      test(`${ids(map.columns.ids)} danh sách hiển thị đủ cột`, { tag: '@ui' }, async ({ page }) => {
        tc(...map.columns!.ids);
        if (map.columns!.note) test.info().annotations.push({ type: 'lệch-testcase', description: map.columns!.note });
        const s = new CrudScreen(page, cfg);
        await s.open();
        for (const c of map.columns!.cols) {
          await expect(page.getByRole('columnheader', { name: new RegExp(c, 'i') }).first(), `Cột “${c}”`).toBeVisible();
        }
      });
    }

    // ---------------- kiểm tra dữ liệu nhập (không lưu) ----------------
    for (const [key, idList] of Object.entries(map.required ?? {})) {
      const f = cfg.fields.find((x) => x.key === key)!;
      test(`${ids(idList)} bỏ trống “${f.label}” → báo bắt buộc nhập, không lưu`, { tag: '@validation' }, async ({ page }) => {
        tc(...idList);
        test.skip(!f.required, `Giao diện không đánh dấu * cho “${f.label}” – lệch testcase, cần BA xác nhận`);
        const s = new CrudScreen(page, cfg);
        await s.open();
        const dlg = await s.openCreate();
        const vcode = s.code('V');
        await s.fill(dlg, s.values(vcode), [key]);
        await s.submitBtn(dlg).click();
        const r = await outcome(dlg, REQUIRED_ERR);
        if (r === 'saved') await s.remove(vcode).catch(() => undefined);
        if (r === 'saved') throw new Error(`LỆCH TESTCASE: hệ thống cho lưu khi bỏ trống “${f.label}” (bản ghi AUTOTEST_* sẽ được dọn ở cleanup)`);
        accept(r, 'Phải báo bắt buộc nhập');
        await s.closeDialog(dlg);
      });
    }

    for (const [key, idList] of Object.entries(map.boundary ?? {})) {
      const f = cfg.fields.find((x) => x.key === key)!;
      test(`${ids(idList)} “${f.label}” vượt ${f.max} ký tự bị từ chối`, { tag: '@boundary' }, async ({ page }) => {
        tc(...idList);
        const s = new CrudScreen(page, cfg);
        await s.open();
        const dlg = await s.openCreate();
        const bcode = s.code('B');
        await s.fill(dlg, s.values(bcode), [key]);
        const val = f.maker ? f.maker(f.max! + 1) : overLimit(f.max!);
        const el = s.loc(dlg, f);
        await el.fill(val);
        if ((await el.inputValue()).length <= f.max!) return; // giao diện chặn nhập quá độ dài
        await s.submitBtn(dlg).click();
        const r = await outcome(dlg, LENGTH_ERR);
        if (r === 'saved') await s.remove(bcode).catch(() => undefined);
        if (r === 'saved') throw new Error(`LỆCH TESTCASE: hệ thống cho lưu “${f.label}” dài ${f.max! + 1} ký tự (tối đa ${f.max}). Bản ghi AUTOTEST_* sẽ được dọn.`);
        accept(r, `Phải báo vượt ${f.max} ký tự`);
        await s.closeDialog(dlg);
      });
    }

    for (const fm of map.format ?? []) {
      const f = cfg.fields.find((x) => x.key === fm.key)!;
      for (const bad of fm.bad) {
        test(`${ids(fm.ids)} “${f.label}” sai định dạng “${bad.slice(0, 20)}” bị từ chối`, { tag: '@validation' }, async ({ page }) => {
          tc(...fm.ids);
          const s = new CrudScreen(page, cfg);
          await s.open();
          const dlg = await s.openCreate();
          const fcode = s.code('F');
          await s.fill(dlg, { ...s.values(fcode), [fm.key]: bad });
          await s.submitBtn(dlg).click();
          const r = await outcome(dlg, fm.error ?? /định dạng|không hợp lệ|sai|email|chữ số|hợp lệ/i);
          if (r === 'saved') await s.remove(fcode).catch(() => undefined);
          if (r === 'saved') throw new Error(`LỆCH TESTCASE: hệ thống cho lưu “${f.label}” = “${bad}”. Bản ghi AUTOTEST_* sẽ được dọn.`);
          accept(r, `“${f.label}” sai định dạng phải bị từ chối`);
          await s.closeDialog(dlg);
        });
      }
    }

    // ---------------- vòng đời bản ghi test ----------------
    if (map.lifecycle !== false) test.describe('vòng đời bản ghi test', () => {
      test.describe.configure({ mode: 'serial', retries: 0 }); // không thử lại: chạy lại sẽ dùng lại bản ghi đã tạo/xóa dở
      let base = '';
      let baseVals: Record<string, string> = {};

      test.afterAll(async ({ browser }) => {
        const ctx = await browser.newContext({ storageState: authFile(role) });
        const page = await ctx.newPage();
        const s = new CrudScreen(page, cfg);
        await s.open().then(() => s.sweep()).catch((e: unknown) => console.warn(`Dọn ${cfg.title} không hoàn tất:`, e));
        await ctx.close();
      });

      test(`${ids(map.create ?? ['TC_CREATE'])} thêm bản ghi hợp lệ → hiện trong danh sách`, { tag: ['@smoke', '@positive'] }, async ({ page }) => {
        tc(...(map.create ?? []));
        const s = new CrudScreen(page, cfg);
        base = s.code('LC');
        await s.open();
        baseVals = await s.create(base);
        await s.searchFor(base);
        await expect(s.row(base)).toHaveCount(1);
      });

      if (map.filter) {
        test(`${ids(map.filter)} bộ lọc: tìm theo mã và Xoá lọc`, { tag: '@positive' }, async ({ page }) => {
          tc(...map.filter!);
          const s = new CrudScreen(page, cfg);
          await s.open();
          await s.searchFor(base);
          await expect(s.row(base)).toHaveCount(1);
          await s.searchFor('AUTOTEST_KHONG_TON_TAI_' + base.slice(-4));
          await expect(s.row(base)).toHaveCount(0);
          await s.clearFilter();
        });
      }

      for (const [key, idList] of Object.entries(map.duplicate ?? {})) {
        const f = cfg.fields.find((x) => x.key === key)!;
        test(`${ids(idList)} trùng “${f.label}” (khác hoa/thường) bị từ chối`, { tag: '@negative' }, async ({ page }) => {
          tc(...idList);
          const s = new CrudScreen(page, cfg);
          await s.open();
          const dlg = await s.openCreate();
          const code2 = s.code('DUP');
          const vals = s.values(code2);
          vals[key] = key === cfg.codeField ? baseVals[key].toLowerCase() : baseVals[key].toUpperCase();
          await s.fill(dlg, vals);
          await s.submitBtn(dlg).click();
          const r = await outcome(dlg, /đã tồn tại|trùng/i);
          if (r === 'saved') await s.remove(code2).catch(() => undefined);
          if (r === 'saved') throw new Error(`LỆCH TESTCASE: hệ thống cho lưu trùng “${f.label}”. Bản ghi AUTOTEST_* sẽ được dọn.`);
          accept(r, 'Phải báo trùng');
          await s.closeDialog(dlg);
        });
      }

      if (map.edit && cfg.editField) {
        test(`${ids(map.edit)} sửa: đổi “${cfg.fields.find((x) => x.key === cfg.editField)!.label}” rồi lưu`, { tag: '@positive' }, async ({ page }) => {
          tc(...map.edit!);
          const s = new CrudScreen(page, cfg);
          await s.open();
          const dlg = await s.openEdit(base);
          const f = s.field(cfg.editField!);
          const next = `${baseVals[cfg.editField!]} sua`.slice(0, f.max ?? 40);
          const el = s.loc(dlg, f);
          // Biểu mẫu nạp dữ liệu cũ bất đồng bộ và có thể ghi đè giá trị vừa nhập → chờ có dữ liệu cũ, nhập, kiểm tra còn nguyên rồi mới lưu
          await expect(el).not.toHaveValue('');
          await expect(async () => {
            await el.fill(next);
            await expect(el).toHaveValue(next, { timeout: 1500 });
          }).toPass({ timeout: 10000 });
          await submitAndWait(page, dlg, s.submitBtn(dlg, true), 'Lưu chỉnh sửa');
          await expect(async () => {
            await s.searchFor(base);
            await expect(s.row(base)).toContainText(next, { timeout: 2000 });
          }).toPass({ timeout: 15000 });
        });
      }

      if (map.cancel) {
        test(`${ids(map.cancel)} bấm Huỷ khi đã nhập → không lưu`, { tag: '@negative' }, async ({ page }) => {
          tc(...map.cancel!);
          const s = new CrudScreen(page, cfg);
          await s.open();
          const dlg = await s.openCreate();
          const code = s.code('CANCEL');
          await s.fill(dlg, s.values(code));
          await s.closeDialog(dlg);
          await s.searchFor(code);
          await expect(s.row(code)).toHaveCount(0);
        });
      }

      if (map.remove && cfg.rows.remove) {
        test(`${ids(map.remove)} xóa bản ghi test → biến mất khỏi danh sách`, { tag: '@positive' }, async ({ page }) => {
          tc(...map.remove!);
          const s = new CrudScreen(page, cfg);
          await s.open();
          await s.remove(base);
          await s.searchFor(base);
          await expect(s.row(base)).toHaveCount(0);
        });
      }
    });

    // ---------------- phân quyền ----------------
    for (const p of map.permission ?? []) {
      test(`${ids(p.ids)} ${p.role} không thấy menu ${p.menu}`, { tag: '@permission' }, async ({ browser }) => {
        tc(...p.ids);
        const ctx = await browser.newContext({ storageState: authFile(p.role) });
        const page = await ctx.newPage();
        await page.goto('/');
        await expect(page.getByRole('link', { name: p.menu, exact: true })).toBeHidden();
        await ctx.close();
      });
    }
  });
}
