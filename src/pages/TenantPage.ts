import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { AppShell } from './components/AppShell';
import { NoticeComponent } from './components/NoticeComponent';
import { fillWithSuggest, pickPreferred, settle, submitAndWait } from './helpers';
import { assertOwned, PREFIX } from '@utils/safe-data';
import { env } from '@config/env';

export interface TenantInput {
  code: string; name: string; shortName?: string; email?: string;
  representative?: string; position?: string; phone?: string; address?: string;
}

/** S-SYS-01 Danh sách Trường chính, S-SYS-02 Thông tin Trường chính, S-SYS-03 Thuê bao (menu Quản trị hệ thống > Nhà trường). */
export class TenantPage extends BasePage {
  readonly shell: AppShell;
  readonly notice: NoticeComponent;
  readonly addBtn: Locator;
  readonly search: Locator;
  readonly filterBtn: Locator;
  readonly clearBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.shell = new AppShell(page);
    this.notice = new NoticeComponent(page);
    this.addBtn = page.getByRole('button', { name: 'Thêm nhà trường' });
    this.search = page.getByRole('textbox', { name: 'Tìm mã số, tên, tên tắt…' });
    this.filterBtn = page.getByRole('button', { name: 'Lọc', exact: true });
    this.clearBtn = page.getByRole('button', { name: 'Xoá lọc' });
  }

  // ---------- điều hướng / tra cứu ----------
  async open(): Promise<void> {
    await this.goto('/');
    await this.shell.openAdminLink('Nhà trường');
    await expect(this.addBtn).toBeVisible();
  }

  row(code: string): Locator { return this.page.getByRole('row').filter({ hasText: code }); }

  async searchBy(keyword: string): Promise<void> {
    await this.fill(this.search, keyword, 'Tìm mã số, tên, tên tắt');
    await this.click(this.filterBtn, 'Lọc');
    await settle(this.page);
  }

  async clearFilter(): Promise<void> {
    if (await this.clearBtn.isEnabled()) await this.click(this.clearBtn, 'Xoá lọc');
    await settle(this.page);
  }

  // ---------- biểu mẫu thêm / sửa ----------
  dialog(kind: 'Thêm nhà trường' | 'Sửa nhà trường'): Locator { return this.page.getByRole('dialog', { name: kind }); }

  field(dlg: Locator, label: string): Locator { return dlg.getByRole('textbox', { name: new RegExp(`^${label}`) }); }

  async openCreate(): Promise<Locator> {
    await this.click(this.addBtn, 'Thêm nhà trường');
    const dlg = this.dialog('Thêm nhà trường');
    await expect(dlg).toBeVisible();
    return dlg;
  }

  /** Điền các trường bắt buộc ở dạng hợp lệ (Mã, Tên, Cấp học, Tỉnh/TP, Xã/Phường, Email) và trường tuỳ chọn nếu có. */
  async fillValid(dlg: Locator, d: TenantInput, skip: Array<'code' | 'name' | 'level' | 'province' | 'ward' | 'email'> = []): Promise<void> {
    await this.step('Điền biểu mẫu nhà trường (dữ liệu test)', async () => {
      if (!skip.includes('code')) await this.field(dlg, 'Mã số nhà trường').fill(d.code);
      if (!skip.includes('name')) await this.field(dlg, 'Tên nhà trường').fill(d.name);
      if (d.shortName) await this.field(dlg, 'Tên tắt').fill(d.shortName);
      if (!skip.includes('level')) await fillWithSuggest(this.page, this.field(dlg, 'Cấp học'), env.testSchoolLevel);
      if (!skip.includes('province')) await pickPreferred(this.page, dlg.getByRole('combobox', { name: /^tỉnh\/thành phố:/i }));
      if (!skip.includes('ward') && !skip.includes('province')) await pickPreferred(this.page, dlg.getByRole('combobox', { name: /^xã\/phường:/i }));
      if (!skip.includes('email')) await this.field(dlg, 'Email').fill(d.email ?? `${d.code.toLowerCase()}@example.com`);
      if (d.representative) await this.field(dlg, 'Hiệu trưởng / đại diện').fill(d.representative);
      if (d.position) await this.field(dlg, 'Chức vụ đại diện').fill(d.position);
      if (d.phone) await this.field(dlg, 'Số điện thoại').fill(d.phone);
      if (d.address) await this.field(dlg, 'Địa chỉ').fill(d.address);
    });
  }

  submitCreate(dlg: Locator): Locator { return dlg.getByRole('button', { name: 'Thêm mới' }); }
  cancel(dlg: Locator): Locator { return dlg.getByRole('button', { name: 'Huỷ' }); }

  /** Đóng dialog bằng Esc: thông báo (toast) có thể che nút Huỷ nên không bấm chuột. */
  async closeDialog(dlg: Locator): Promise<void> {
    await this.page.keyboard.press('Escape');
    const confirm = this.page.getByRole('button', { name: /Đồng ý|Xác nhận|Thoát/ });
    if (await confirm.first().isVisible().catch(() => false)) await confirm.first().click(); // MSG-006
    await expect(dlg).toBeHidden();
  }
  submitEdit(dlg: Locator): Locator { return dlg.getByRole('button', { name: /^(Lưu|Cập nhật)/ }); }

  /** Tạo một trường test (mã phải bắt đầu bằng AUTOTEST) và chờ dialog đóng. */
  async create(d: TenantInput): Promise<void> {
    assertOwned(d.code, 'mã nhà trường');
    const dlg = await this.openCreate();
    await this.fillValid(dlg, d);
    await submitAndWait(this.page, dlg, this.submitCreate(dlg), 'Tạo nhà trường test');
  }

  async openEdit(code: string): Promise<Locator> {
    assertOwned(code, 'mã nhà trường');
    await this.searchBy(code);
    await this.click(this.row(code).getByRole('button', { name: 'Sửa' }), 'Sửa');
    const dlg = this.dialog('Sửa nhà trường');
    await expect(dlg).toBeVisible();
    return dlg;
  }

  async openDetail(code: string): Promise<void> {
    await this.searchBy(code);
    await this.click(this.row(code).getByRole('button', { name: 'Xem' }).first(), 'Xem');
    await expect(this.page.getByRole('button', { name: 'Quay lại danh sách' })).toBeVisible();
  }

  async click_xem_first(): Promise<void> { await this.click(this.page.getByRole('button', { name: 'Xem' }).first(), 'Xem (dòng đầu)'); }

  async backToList(): Promise<void> { await this.click(this.page.getByRole('button', { name: 'Quay lại danh sách' }), 'Quay lại danh sách'); }

  // ---------- thuê bao (S-SYS-03) ----------
  async openSubscription(): Promise<void> {
    await this.click(this.page.getByRole('button', { name: 'Thuê bao', exact: true }), 'Thuê bao');
  }
  get sub() {
    const p = this.page;
    return {
      plan: p.getByRole('textbox', { name: 'Gói thuê bao' }),
      from: p.getByRole('textbox', { name: /^Ngày bắt đầu/ }),
      to: p.getByRole('textbox', { name: 'Ngày hết hạn' }),
      accounts: p.getByRole('spinbutton', { name: /^Số tài khoản ĐN/ }),
      branches: p.getByRole('spinbutton', { name: /^Số phân hiệu/ }),
      save: p.getByRole('button', { name: 'Lưu thuê bao mới' }),
    };
  }

  // ---------- khóa / mở khóa (SYS-PL-02) – locator chưa có trong bản ghi DOM, theo tên chức năng ở SRS ----------
  lockBtn(): Locator { return this.page.getByRole('button', { name: /Khóa Trường chính|Khoá Trường chính/ }); }
  unlockBtn(): Locator { return this.page.getByRole('button', { name: /Mở khóa Trường chính|Mở khoá Trường chính/ }); }

  // ---------- dọn dẹp: chỉ xóa bản ghi có mã bắt đầu AUTOTEST ----------
  async sweepOwned(): Promise<number> {
    await this.open();
    await this.searchBy(PREFIX);
    let removed = 0;
    for (let guard = 0; guard < 30; guard++) {
      const rows = this.page.getByRole('row').filter({ hasText: PREFIX });
      if ((await rows.count()) === 0) break;
      const first = rows.first();
      const code = (await first.getByRole('cell').first().innerText()).trim();
      assertOwned(code, 'dòng cần xóa');
      const del = first.getByRole('button', { name: /^Xóa|^Xoá/ });
      if (!(await del.count())) break; // không có nút xóa: để nguyên, không tác động dữ liệu khác
      await del.first().click();
      await this.page.getByRole('button', { name: /^Xóa$|^Xoá$/ }).last().click();
      await expect(first.getByRole('cell').first()).not.toHaveText(code).catch(() => undefined);
      removed++;
      await this.searchBy(PREFIX);
    }
    return removed;
  }
}
