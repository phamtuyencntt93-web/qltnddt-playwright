import { Page, Locator, expect, test } from '@playwright/test';
import { AppShell } from './components/AppShell';
import { settle, submitAndWait } from './helpers';

let seq = 0; // mã duy nhất cho từng lần gọi trong một tiến trình (tránh trùng giữa các test cùng chạy)
import { NoticeComponent } from './components/NoticeComponent';
import { assertOwned, PREFIX, RUN } from '@utils/safe-data';
import { getLogger } from '@utils/logger';

const log = getLogger('CrudScreen');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Name = string | RegExp;
const re = (n: Name, exact = false) => (typeof n === 'string' ? new RegExp(`${exact ? '^' : ''}${esc(n)}${exact ? '$' : ''}`, 'i') : n);

export interface Ctx { code: string; n: string }

export interface FieldSpec {
  key: string;
  /** Nhãn hiển thị (tên truy cập của ô), không cần dấu * ở cuối. */
  label: string;
  role?: 'textbox' | 'spinbutton' | 'combobox';
  kind?: 'text' | 'number' | 'date' | 'pick';
  /** Giao diện có đánh dấu * (bắt buộc). */
  required?: boolean;
  /** Độ dài tối đa theo testcase. */
  max?: number;
  /** Ô phải duy nhất (mỗi bản ghi test lấy giá trị riêng từ code). */
  unique?: boolean;
  /** Giá trị hợp lệ; với kind=pick: tên mục cần chọn ('' = mục đầu tiên). */
  valid: (c: Ctx) => string;
  /** Sinh giá trị có đúng `len` ký tự (ví dụ email) để kiểm tra biên độ dài. */
  maker?: (len: number) => string;
}

export interface ScreenConfig {
  id: string;
  title: string;
  open: (shell: AppShell) => Promise<void>;
  addBtn: Name;
  dialog?: Name;
  submit: Name;
  submitEdit?: Name;
  cancel?: Name;
  search?: Name;
  fields: FieldSpec[];
  /** key ô khóa duy nhất (mã/tên đăng nhập); bắt đầu bằng AUTOTEST nếu có thể. */
  codeField: string;
  /** key ô đổi giá trị khi sửa. */
  editField?: string;
  rows: { view?: Name; edit?: Name; remove?: Name; stop?: Name; start?: Name };
  removeConfirm?: Name;
  /** Chuyển giá trị mã sang mã dùng để tìm dòng trên danh sách. */
  rowKey?: (code: string) => string;
  makeCode?: (tag: string) => string;
  /** Thao tác thêm trước khi điền (ví dụ bật tab/khối). */
  beforeFill?: (dlg: Locator, page: Page) => Promise<void>;
  /** Mở đúng tab/khối bên trong màn hình sau khi open(). */
  afterOpen?: (page: Page) => Promise<void>;
  /** Sau khi lưu thành công chờ dialog đóng (mặc định true). */
  closesOnSave?: boolean;
}

export class CrudScreen {
  readonly shell: AppShell;
  readonly notice: NoticeComponent;
  constructor(readonly page: Page, readonly cfg: ScreenConfig) {
    this.shell = new AppShell(page);
    this.notice = new NoticeComponent(page);
  }

  // ---------- điều hướng ----------
  async open(): Promise<void> {
    await this.page.goto('/');
    await this.cfg.open(this.shell);
    if (this.cfg.afterOpen) await this.cfg.afterOpen(this.page);
    await expect(this.page.getByRole('button', { name: re(this.cfg.addBtn) }).first()).toBeVisible();
  }

  get dlg(): Locator {
    // Chỉ lấy hộp thoại chính có tiêu đề; danh sách gợi ý của ô chọn cũng có role=dialog nhưng không có tiêu đề.
    return this.cfg.dialog ? this.page.getByRole('dialog', { name: re(this.cfg.dialog) }) : this.page.getByRole('dialog').filter({ has: this.page.getByRole('heading') }).last();
  }

  field(key: string): FieldSpec {
    const f = this.cfg.fields.find((x) => x.key === key);
    if (!f) throw new Error(`Không có ô ${key} trong cấu hình ${this.cfg.id}`);
    return f;
  }

  loc(dlg: Locator, f: FieldSpec): Locator {
    return dlg.getByRole(f.role ?? (f.kind === 'number' ? 'spinbutton' : f.kind === 'pick' ? 'combobox' : 'textbox'), { name: new RegExp(`^${esc(f.label)}`, 'i') }).first();
  }

  async openCreate(): Promise<Locator> {
    const add = this.page.getByRole('button', { name: re(this.cfg.addBtn) }).first();
    // Nút có thể bị khóa tạm thời trong lúc trang nạp dữ liệu → chờ tối đa 6 giây trước khi kết luận là bị khóa thật (hết hạn mức)
    if (!(await expect(add).toBeEnabled({ timeout: 6000 }).then(() => true, () => false))) {
      const why = (await this.page.getByText(/đã đạt (giới hạn|hạn mức)|không thể tạo thêm/i).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      const msg = `Nút thêm của “${this.cfg.title}” đang bị khóa${why ? `: ${why}` : ''} – xóa bớt bản ghi AUTOTEST còn sót hoặc tăng hạn mức rồi chạy lại`;
      try { test.info().skip(true, msg); } catch { throw new Error(msg); }
    }
    await add.click();
    const d = this.dlg;
    await expect(d).toBeVisible();
    await settle(this.page); // biểu mẫu có thể nạp danh sách đơn vị rồi đặt lại giá trị
    return d;
  }

  // ---------- dữ liệu test ----------
  code(tag = 'T'): string {
    seq += 1;
    return this.cfg.makeCode ? this.cfg.makeCode(tag) : `${PREFIX}_${tag}${seq}_${RUN}`.toUpperCase().slice(0, 40);
  }

  values(code: string, n = '1'): Record<string, string> {
    const v: Record<string, string> = {};
    for (const f of this.cfg.fields) v[f.key] = f.key === this.cfg.codeField ? code : f.valid({ code, n });
    return v;
  }

  async fill(dlg: Locator, values: Record<string, string>, skip: string[] = []): Promise<void> {
    if (this.cfg.beforeFill) await this.cfg.beforeFill(dlg, this.page);
    for (const f of this.cfg.fields) {
      if (skip.includes(f.key)) continue;
      const val = values[f.key];
      const el = this.loc(dlg, f);
      if (f.kind === 'pick') {
        const cur = ((await el.innerText().catch(() => '')) || (await el.inputValue().catch(() => ''))).trim();
        if (cur && !/chưa chọn|chọn\.\.\./i.test(cur) && (!val || cur.toLowerCase().includes(val.toLowerCase()))) continue; // đã có giá trị phù hợp
        await el.click();
        const opts = this.page.getByRole('option', val ? { name: new RegExp(esc(val), 'i') } : undefined);
        await opts.first().waitFor({ state: 'visible' });
        await opts.first().click();
      } else if (val !== undefined && val !== null) {
        await el.fill(val);
      }
    }
    // Biểu mẫu có thể bị đặt lại sau khi nạp dữ liệu nền → kiểm tra và điền lại các ô chữ bị mất giá trị
    for (const f of this.cfg.fields) {
      if (skip.includes(f.key) || f.kind === 'pick' || !values[f.key]) continue;
      const el = this.loc(dlg, f);
      if ((await el.inputValue().catch(() => values[f.key])) !== values[f.key]) { await settle(this.page); await el.fill(values[f.key]); }
    }
  }

  submitBtn(dlg: Locator, edit = false): Locator {
    return dlg.getByRole('button', { name: re(edit && this.cfg.submitEdit ? this.cfg.submitEdit : this.cfg.submit) }).first();
  }

  async closeDialog(dlg: Locator): Promise<void> {
    await this.page.keyboard.press('Escape'); // toast có thể che nút Huỷ
    const confirm = this.page.getByRole('button', { name: /Đồng ý|Xác nhận|Thoát/ });
    if (await confirm.first().isVisible().catch(() => false)) await confirm.first().click();
    await expect(dlg).toBeHidden();
  }

  /** Tạo một bản ghi test hợp lệ và chờ dialog đóng. */
  async create(code: string, over: Record<string, string> = {}): Promise<Record<string, string>> {
    assertOwned(code, 'mã bản ghi');
    const dlg = await this.openCreate();
    const vals = { ...this.values(code), ...over };
    await this.fill(dlg, vals);
    if (this.cfg.closesOnSave !== false) await submitAndWait(this.page, dlg, this.submitBtn(dlg), `Tạo bản ghi test ở “${this.cfg.title}”`);
    else await this.submitBtn(dlg).click();
    return vals;
  }

  // ---------- danh sách ----------
  /** Nếu vừa bấm một hành động và hệ thống hỏi xác nhận (hộp thoại), bấm nút xác nhận; không có hộp thoại thì bỏ qua. */
  async confirmIfAsked(): Promise<void> {
    const d = this.page.locator('[role="dialog"],[role="alertdialog"]').filter({ has: this.page.getByRole('button') });
    if (!(await d.last().waitFor({ state: 'visible', timeout: 2500 }).then(() => true, () => false))) return;
    await d.last().getByRole('button', { name: /^(?!.*(Hủy|Huỷ|Đóng|Close)).+$/ }).last().click();
    await expect(d.last()).toBeHidden();
  }

  rowKey(code: string): string { return this.cfg.rowKey ? this.cfg.rowKey(code) : code; }
  row(code: string): Locator { return this.page.getByRole('row').filter({ hasText: this.rowKey(code) }); }

  async searchFor(keyword: string): Promise<void> {
    if (!this.cfg.search) return;
    const box = this.page.getByRole('textbox', { name: re(this.cfg.search) }).first();
    await box.fill(keyword);
    const apply = this.page.getByRole('button', { name: 'Lọc', exact: true });
    if (await apply.isVisible().catch(() => false)) await apply.click(); else await box.press('Enter');
    await settle(this.page);
  }

  async clearFilter(): Promise<void> {
    const b = this.page.getByRole('button', { name: 'Xoá lọc' });
    if ((await b.isVisible().catch(() => false)) && (await b.isEnabled())) await b.click();
    await settle(this.page);
  }

  async openEdit(code: string): Promise<Locator> {
    assertOwned(code, 'mã bản ghi');
    await this.searchFor(code);
    await this.row(code).getByRole('button', { name: re(this.cfg.rows.edit ?? 'Sửa') }).first().click();
    const d = this.dlg;
    await expect(d).toBeVisible();
    return d;
  }

  async remove(code: string): Promise<void> {
    assertOwned(code, 'mã bản ghi cần xóa');
    await this.searchFor(code);
    const btn = this.row(code).getByRole('button', { name: re(this.cfg.rows.remove ?? 'Xóa') });
    // chờ dòng và nút xóa hiển thị (đếm ngay sau khi lọc có thể sớm hơn lúc bảng vẽ xong nút)
    if (!(await btn.first().waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false))) return;
    await btn.first().click();
    await this.page.locator('[role="dialog"],[role="alertdialog"]').getByRole('button', { name: re(this.cfg.removeConfirm ?? /^(Xóa|Xoá)$/) }).last().click();
    const gone = await expect(this.row(code)).toHaveCount(0, { timeout: 8000 }).then(() => true, () => false);
    if (!gone) {
      const toast = (await this.page.locator('[data-sonner-toast],[role="status"],[role="alert"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      throw new Error(`Không xóa được “${code}” ở ${this.cfg.title}: ${toast || 'không có thông báo'}`);
    }
  }

  /** Xóa mọi bản ghi AUTOTEST của màn hình (chỉ dòng có chữ AUTOTEST ở mã). */
  async sweep(): Promise<number> {
    if (!this.cfg.rows.remove) return 0;
    let n = 0;
    await this.searchFor(PREFIX.toLowerCase());
    for (let guard = 0; guard < 40; guard++) {
      const rows = this.page.getByRole('row').filter({ hasText: new RegExp(PREFIX, 'i') });
      if ((await rows.count()) === 0) break;
      const first = rows.first();
      const text = (await first.innerText()).replace(/\s+/g, ' ');
      const m = text.match(new RegExp(`${PREFIX}[A-Za-z0-9_\\-.@]*`, 'i'));
      if (!m) break;
      assertOwned(m[0], 'dòng cần dọn');
      const btn = first.getByRole('button', { name: re(this.cfg.rows.remove) });
      if (!(await btn.first().waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false))) break;
      await btn.first().click();
      await this.page.locator('[role="dialog"],[role="alertdialog"]').getByRole('button', { name: re(this.cfg.removeConfirm ?? /^(Xóa|Xoá)$/) }).last().click();
      await settle(this.page);
      const toast = (await this.page.locator('[data-sonner-toast],[role="status"],[role="alert"]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      log.info(`${this.cfg.id}: xóa “${m[0]}” → ${toast || '(không có thông báo)'}`);
      await this.searchFor(PREFIX.toLowerCase());
      const still = await this.page.getByRole('row').filter({ hasText: m[0] }).count();
      if (still > 0) { log.warn(`${this.cfg.id}: “${m[0]}” vẫn còn sau khi xóa – dừng dọn để tránh lặp vô hạn`); break; }
      n++;
    }
    log.info(`${this.cfg.id}: đã dọn ${n} dòng AUTOTEST`);
    return n;
  }
}
