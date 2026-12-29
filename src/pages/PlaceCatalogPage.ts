import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { AppShell } from './components/AppShell';
import { NoticeComponent } from './components/NoticeComponent';
import { assertOwned } from '@utils/safe-data';
import { settle, submitAndWait } from './helpers';

/** Địa danh test dùng chung cho mọi spec (một bản ghi cố định, tìm-hoặc-tạo). */
export const TEST_PLACE: PlaceInput = { code: 'AUTOTEST_DD_01', province: 'AUTOTEST Tinh', ward: 'AUTOTEST Xa', type: 'Xã' };

export interface PlaceInput { code: string; province: string; ward: string; type?: 'Xã' | 'Phường' | 'Đặc khu' }

/** S-SYS-17 Danh mục địa danh (Quản trị hệ thống > Danh mục địa danh). Danh mục không có chức năng xóa: chỉ Ẩn/Hiện. */
export class PlaceCatalogPage extends BasePage {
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
    this.addBtn = page.getByRole('button', { name: 'Thêm địa danh' });
    this.search = page.getByRole('textbox', { name: /^Mã, tên xã\/phường/ });
    this.filterBtn = page.getByRole('button', { name: 'Lọc', exact: true });
    this.clearBtn = page.getByRole('button', { name: 'Xoá lọc' });
  }

  async open(): Promise<void> {
    await this.goto('/');
    await this.shell.openAdminLink('Danh mục địa danh');
    await expect(this.addBtn).toBeVisible();
  }

  row(code: string): Locator { return this.page.getByRole('row').filter({ hasText: code }); }
  get dialog(): Locator { return this.page.getByRole('dialog').last(); }

  /** Bộ lọc “Hiển thị” mặc định là Đang hiện → bản ghi đã ẩn không thấy; luôn đặt Tất cả trước khi lọc. */
  async searchBy(keyword: string): Promise<void> {
    // Thứ tự ô lọc: Tỉnh/TP, Loại, Hiển thị → “Hiển thị” là ô cuối có chữ Tất cả/Đang hiện/Đang ẩn
    const visibility = this.page.getByRole('combobox').filter({ hasText: /^\s*(Đang hiện|Đang ẩn|Tất cả)\s*$/ }).last();
    if (/Đang/.test((await visibility.innerText().catch(() => '')) ?? '')) {
      await visibility.click();
      await this.page.getByRole('option', { name: 'Tất cả', exact: true }).click();
    }
    await this.fill(this.search, keyword, 'Tìm mã, tên xã/phường');
    await this.click(this.filterBtn, 'Lọc');
    await settle(this.page);
  }

  f = {
    code: () => this.dialog.getByRole('textbox', { name: /^Mã địa danh/ }),
    province: () => this.dialog.getByRole('combobox', { name: /^Tỉnh\/TP/ }),
    ward: () => this.dialog.getByRole('textbox', { name: /^Xã\/Phường \*/ }),
    type: () => this.dialog.getByRole('combobox', { name: /^Loại/ }),
    provinceOrder: () => this.dialog.getByRole('spinbutton', { name: 'Thứ tự Tỉnh/TP' }),
    wardOrder: () => this.dialog.getByRole('spinbutton', { name: 'Thứ tự Xã/Phường' }),
    save: () => this.dialog.getByRole('button', { name: 'Lưu', exact: true }),
    cancel: () => this.dialog.getByRole('button', { name: 'Huỷ' }),
  };

  async openCreate(): Promise<void> {
    await this.click(this.addBtn, 'Thêm địa danh');
    await expect(this.f.code()).toBeVisible();
  }

  async fillValid(d: PlaceInput): Promise<void> {
    await this.step('Điền biểu mẫu địa danh (dữ liệu test)', async () => {
      await this.f.code().fill(d.code);
      await this.f.province().click();
      await this.f.province().fill(d.province);
      await this.f.ward().fill(d.ward);
      await this.chooseType(d.type ?? 'Xã');
    });
  }

  async chooseType(label: string): Promise<void> {
    await this.f.type().click();
    await this.page.getByRole('option', { name: label, exact: true }).click();
  }

  async typeOptions(): Promise<string[]> {
    await this.f.type().click();
    const names = await this.page.getByRole('option').allInnerTexts();
    await this.page.keyboard.press('Escape');
    return names.map((n) => n.trim()).filter(Boolean);
  }

  /** Tìm-hoặc-tạo: không sinh thêm bản ghi rác khi chạy lại (không có chức năng xóa). */
  async ensureExists(d: PlaceInput): Promise<void> {
    assertOwned(d.code, 'mã địa danh');
    await this.searchBy(d.code);
    if (await this.row(d.code).first().waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false)) return;
    await this.openCreate();
    await this.fillValid(d);
    await submitAndWait(this.page, this.dialog, this.f.save(), 'Tạo địa danh test');
    await this.searchBy(d.code);
    await expect(this.row(d.code)).toBeVisible();
  }

  hideBtn(code: string): Locator { return this.row(code).getByRole('button', { name: 'Ẩn', exact: true }); }
  showBtn(code: string): Locator { return this.row(code).getByRole('button', { name: 'Hiện', exact: true }); }
  editBtn(code: string): Locator { return this.row(code).getByRole('button', { name: 'Sửa' }); }

  /** Xác nhận hộp thoại hỏi lại: bấm nút khác Hủy/Huỷ/Đóng trong chính hộp thoại (không bấm nút trong dòng của bảng). */
  async confirmDialog(): Promise<void> {
    await this.page.getByRole('dialog').getByRole('button', { name: /^(?!.*(Hủy|Huỷ|Đóng|Close)).+$/ }).last().click();
  }

  /** Bảo đảm bản ghi test đang ở trạng thái Hiện (để biểu mẫu Thêm nhà trường chọn được Tỉnh/Xã của dữ liệu test). */
  async ensureVisible(d: PlaceInput): Promise<void> {
    await this.ensureExists(d);
    await this.searchBy(d.code);
    if ((await this.showBtn(d.code).count()) > 0) {
      await this.showBtn(d.code).click();
      await this.confirmDialog();
      await expect(this.hideBtn(d.code)).toBeVisible();
    }
  }

  /** Ẩn mọi bản ghi AUTOTEST còn đang hiện (dùng khi dọn dẹp cuối). */
  async hideAllOwned(): Promise<void> {
    await this.searchBy('AUTOTEST');
    for (let guard = 0; guard < 20; guard++) {
      const btn = this.page.getByRole('row').filter({ hasText: 'AUTOTEST' }).getByRole('button', { name: 'Ẩn', exact: true }).first();
      if ((await btn.count()) === 0) break;
      await btn.click();
      await this.page.getByRole('button', { name: /^Ẩn$/ }).last().click();
      await this.searchBy('AUTOTEST');
    }
  }

  /** Đưa bản ghi test về trạng thái Ẩn để không xuất hiện ở các ô chọn Tỉnh/TP, Xã/Phường của người dùng. */
  async hideOwned(code: string): Promise<void> {
    assertOwned(code, 'mã địa danh');
    await this.searchBy(code);
    if ((await this.hideBtn(code).count()) === 0) return; // đã ẩn
    await this.hideBtn(code).click();
    await this.confirmDialog();
  }
}
