import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { AppShell } from './components/AppShell';
import { NoticeComponent } from './components/NoticeComponent';
import { assertOwned, PREFIX } from '@utils/safe-data';
import { settle, submitAndWait } from './helpers';

export type LibTab = 'Khung phân loại' | 'Nhà xuất bản' | 'Tác giả';

export interface TabSpec {
  tab: LibTab; addBtn: string; dialogCode: RegExp; dialogName: RegExp; extra?: RegExp;
  codeKey: string;
}

/** Cấu hình 3 tab của S-SYS-25 theo DOM thật. */
export const TABS: Record<'khung' | 'nxb' | 'tacgia', TabSpec> = {
  khung: { tab: 'Khung phân loại', addBtn: 'Thêm khung phân loại', dialogCode: /^Ký hiệu phân loại/, dialogName: /^Danh mục cơ bản/, extra: /^Danh mục nhóm/, codeKey: 'Ký hiệu phân loại' },
  nxb:   { tab: 'Nhà xuất bản',    addBtn: 'Thêm nhà xuất bản',    dialogCode: /^Mã nhà xuất bản/,    dialogName: /^Tên nhà xuất bản/,   extra: /^Nơi xuất bản/, codeKey: 'Mã nhà xuất bản' },
  tacgia:{ tab: 'Tác giả',         addBtn: 'Thêm tác giả',         dialogCode: /^Mã tác giả/,         dialogName: /^Tên tác giả/,        extra: /^Quê quán/,    codeKey: 'Mã tác giả' },
};

/** S-SYS-25 Danh mục thư viện dùng chung (Quản trị hệ thống > Danh mục thư viện): 3 tab. */
export class LibraryCatalogPage extends BasePage {
  readonly shell: AppShell;
  readonly notice: NoticeComponent;
  constructor(page: Page) {
    super(page);
    this.shell = new AppShell(page);
    this.notice = new NoticeComponent(page);
  }

  async open(): Promise<void> {
    await this.goto('/');
    await this.shell.openAdminLink('Danh mục thư viện');
    await expect(this.page.getByRole('tab', { name: 'Khung phân loại' })).toBeVisible();
  }

  async selectTab(tab: LibTab): Promise<void> {
    await this.page.getByRole('tab', { name: tab }).click();
    await expect(this.page.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
  }

  get search(): Locator { return this.page.getByRole('textbox', { name: 'Tìm theo mã, tên...' }); }
  get filterBtn(): Locator { return this.page.getByRole('button', { name: 'Lọc', exact: true }); }
  get clearBtn(): Locator { return this.page.getByRole('button', { name: 'Xoá lọc' }); }
  get statusFilter(): Locator { return this.page.getByRole('combobox', { name: /^trạng thái:/ }); }
  get dialog(): Locator { return this.page.getByRole('dialog').last(); }

  row(code: string): Locator { return this.page.getByRole('row').filter({ hasText: code }); }

  async searchBy(keyword: string): Promise<void> {
    await this.fill(this.search, keyword, 'Tìm theo mã, tên');
    await this.click(this.filterBtn, 'Lọc');
    await settle(this.page);
  }

  async openCreate(spec: TabSpec): Promise<void> {
    await this.click(this.page.getByRole('button', { name: spec.addBtn }), spec.addBtn);
    await expect(this.dialog.getByRole('textbox', { name: spec.dialogCode })).toBeVisible();
  }

  codeField(spec: TabSpec): Locator { return this.dialog.getByRole('textbox', { name: spec.dialogCode }); }
  nameField(spec: TabSpec): Locator { return this.dialog.getByRole('textbox', { name: spec.dialogName }); }
  submitNew(): Locator { return this.dialog.getByRole('button', { name: 'Thêm mới' }); }
  submitUpdate(): Locator { return this.dialog.getByRole('button', { name: 'Cập nhật' }); }
  cancelBtn(): Locator { return this.dialog.getByRole('button', { name: 'Huỷ' }); }

  /** Tạo một dòng test (mã bắt đầu AUTOTEST). Khung phân loại cần thêm Danh mục cơ bản = tên. */
  async create(spec: TabSpec, code: string, name: string): Promise<void> {
    assertOwned(code, 'mã danh mục thư viện');
    await this.openCreate(spec);
    await this.codeField(spec).fill(code);
    await this.nameField(spec).fill(name);
    await submitAndWait(this.page, this.dialog, this.submitNew(), 'Tạo dòng thư viện test');
  }

  /** Xóa mềm một dòng test, chỉ khi mã thuộc bộ test. */
  async softDelete(code: string): Promise<void> {
    assertOwned(code, 'dòng cần xóa mềm');
    await this.searchBy(code);
    const btn = this.row(code).getByRole('button', { name: 'Xóa mềm' });
    if ((await btn.count()) === 0) return;
    await btn.first().click();
    await this.page.getByRole('button', { name: 'Xóa', exact: true }).click();
    await expect(this.row(code)).toHaveCount(0);
  }

  /** Dọn toàn bộ dòng AUTOTEST ở tab hiện tại (chỉ dòng có mã bắt đầu AUTOTEST). */
  async sweepTab(spec: TabSpec): Promise<void> {
    await this.selectTab(spec.tab);
    await this.searchBy(PREFIX);
    for (let guard = 0; guard < 30; guard++) {
      const rows = this.page.getByRole('row').filter({ hasText: PREFIX });
      if ((await rows.count()) === 0) break;
      const code = (await rows.first().getByRole('cell').first().innerText()).trim();
      assertOwned(code, 'dòng cần dọn');
      await this.softDelete(code);
      await this.searchBy(PREFIX);
    }
  }
}
