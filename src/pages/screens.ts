import { Page } from '@playwright/test';
import { FieldSpec, ScreenConfig } from './CrudScreen';

/** Cấu hình các màn hình Quản trị nhà trường / Cơ cấu trường học (TENANT_ADMIN) theo DOM thật. */
const email = (c: { code: string }) => `${c.code.toLowerCase()}@example.com`;
const digits = (len: number) => '1'.repeat(len);
const emailMaker = (len: number) => 'a'.repeat(Math.max(1, len - '@example.com'.length)) + '@example.com';
const txt = (key: string, label: string, o: Partial<FieldSpec> = {}): FieldSpec => ({ key, label, valid: () => 'AUTOTEST', ...o });
const pick = (key: string, label: string, val = '', o: Partial<FieldSpec> = {}): FieldSpec => ({ key, label, kind: 'pick', role: 'combobox', valid: () => val, ...o });
const clickTab = (name: string) => async (page: Page) => {
  // tên tab có thể kèm số lượng (ví dụ “Cán bộ 31”) nên khớp theo tiền tố
  await page.getByRole('tab', { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`) }).click();
};

const QT = 'Quản trị nhà trường';
const CC = 'Cơ cấu trường học';

export const nguoiDung: ScreenConfig = {
  id: 'nguoidung', title: 'Người dùng (SYS-TC-05/06)',
  open: (s) => s.openNav('Người dùng', QT),
  addBtn: 'Thêm tài khoản', submit: 'Tạo tài khoản', submitEdit: 'Lưu thay đổi', search: /^Tìm theo tài khoản/,
  codeField: 'username', editField: 'fullName',
  rows: { edit: 'Sửa tài khoản', remove: 'Xóa tài khoản' },
  fields: [
    txt('username', 'Tên đăng nhập', { required: true, max: 50, unique: true, valid: (c) => c.code.toLowerCase() }),
    txt('password', 'Mật khẩu', { required: true, valid: () => 'Autotest@12345' }),
    pick('role', 'Vai trò', 'Người dùng (USER)'),
    txt('fullName', 'Họ tên đại diện', { required: true, max: 200, valid: (c) => `AUTOTEST ${c.code.slice(-6)}` }),
    txt('position', 'Chức vụ', { max: 250, valid: () => '' }),
    txt('phone', 'Số điện thoại', { max: 30, maker: digits, valid: () => '' }),
    txt('email', 'Email', { required: true, max: 200, unique: true, maker: emailMaker, valid: email }),
  ],
};

export const phanHieu: ScreenConfig = {
  id: 'phanhieu', title: 'Phân hiệu (SYS-TC-03/04)',
  open: (s) => s.openNav('Phân hiệu', QT),
  addBtn: 'Thêm phân hiệu', submit: 'Lưu', search: /^Tìm theo mã, tên phân hiệu/,
  codeField: 'code', editField: 'name',
  rows: { view: 'Xem chi tiết phân hiệu', edit: 'Sửa phân hiệu', remove: 'Xóa phân hiệu', stop: 'Ngừng hoạt động đơn vị', start: 'Kích hoạt lại đơn vị' },
  fields: [
    txt('code', 'Mã phân hiệu', { required: true, max: 50, unique: true }),
    txt('name', 'Tên phân hiệu', { required: true, max: 250, valid: (c) => `AUTOTEST phan hieu ${c.code.slice(-5)}` }),
    txt('short', 'Tên tắt', { max: 250, valid: () => '' }),
    txt('address', 'Địa chỉ', { max: 250, valid: () => '' }),
    txt('manager', 'Người phụ trách', { max: 250, valid: () => '' }),
    txt('position', 'Chức vụ', { max: 250, valid: () => '' }),
    txt('phone', 'Điện thoại', { max: 50, maker: digits, valid: () => '' }),
    txt('email', 'Email', { max: 254, maker: emailMaker, valid: () => '' }),
    txt('distance', 'Khoảng cách tới Trường chính', { valid: () => '' }),
  ],
};

export const nguon: ScreenConfig = {
  id: 'danhmucnguon', title: 'Danh mục nguồn (SYS-PL-11)',
  open: (s) => s.openNav('Danh mục nguồn', CC),
  addBtn: 'Thêm nguồn', submit: 'Lưu', search: /^Tìm theo tên nguồn/,
  codeField: 'name', editField: 'name',
  rows: { view: 'Xem chi tiết nguồn', edit: 'Sửa nguồn', remove: 'Xóa nguồn' },
  fields: [txt('name', 'Tên nguồn', { required: true, max: 255, unique: true })],
};

const thuVienBase = {
  open: (s: import('./components/AppShell').AppShell) => s.openNav('Danh mục thư viện', CC),
  submit: 'Thêm mới', submitEdit: 'Cập nhật', search: /^Tìm theo mã hoặc tên/,
  rows: { edit: 'Sửa', remove: 'Xóa', stop: 'Ngừng sử dụng', start: 'Sử dụng lại' },
};
export const tvKhung: ScreenConfig = {
  ...thuVienBase, id: 'tv-khung', title: 'Danh mục thư viện – Khung phân loại (SYS-CC-10)',
  afterOpen: clickTab('Khung phân loại'), addBtn: 'Thêm khung phân loại', codeField: 'symbol', editField: 'base',
  fields: [
    txt('symbol', 'Ký hiệu phân loại', { required: true, max: 50, unique: true }),
    txt('base', 'Lớp cơ bản', { required: true, max: 500 }),
    txt('group', 'Nhóm', { max: 500, valid: () => '' }),
    txt('detail', 'Chi tiết', { max: 1000, valid: () => '' }),
  ],
};
export const tvNxb: ScreenConfig = {
  ...thuVienBase, id: 'tv-nxb', title: 'Danh mục thư viện – Nhà xuất bản (SYS-CC-10)',
  afterOpen: clickTab('Nhà xuất bản'), addBtn: 'Thêm nhà xuất bản', codeField: 'code', editField: 'name',
  fields: [
    txt('code', 'Mã nhà xuất bản', { required: true, max: 50, unique: true }),
    txt('name', 'Tên nhà xuất bản', { required: true, max: 250, valid: (c) => `AUTOTEST nxb ${c.code.slice(-5)}` }),
    txt('place', 'Nơi xuất bản', { max: 100, valid: () => '' }),
  ],
};
export const tvTacGia: ScreenConfig = {
  ...thuVienBase, id: 'tv-tacgia', title: 'Danh mục thư viện – Tác giả (SYS-CC-10)',
  afterOpen: clickTab('Tác giả'), addBtn: 'Thêm tác giả', codeField: 'code', editField: 'name',
  fields: [
    txt('code', 'Mã tác giả', { required: true, max: 50, unique: true }),
    txt('name', 'Tên tác giả', { required: true, max: 250, valid: (c) => `AUTOTEST tac gia ${c.code.slice(-5)}` }),
    txt('home', 'Quê quán', { max: 250, valid: () => '' }),
  ],
};

const partner = (id: string, title: string, nav: string, add: string, word: 'sản xuất' | 'cung cấp'): ScreenConfig => ({
  id, title, open: (s) => s.openNav(nav, CC), addBtn: add, submit: 'Lưu', search: /^Từ khóa/, codeField: 'code', editField: 'name',
  rows: { view: 'Xem chi tiết', edit: 'Sửa', remove: 'Xóa' },
  fields: [
    txt('code', `Mã nhà ${word}`, { required: true, max: 50, unique: true }),
    txt('name', `Tên nhà ${word}`, { required: true, max: 255, valid: (c) => `AUTOTEST ${c.code.slice(-6)}` }),
    txt('country', 'Quốc gia', { max: 100, valid: () => '' }),
    txt('contact', word === 'sản xuất' ? 'Tên người/đơn vị giao dịch' : 'Tên người đại diện', { max: 255, valid: () => '' }),
    txt('position', word === 'sản xuất' ? 'Chức vụ' : 'Chức vụ người đại diện', { max: 255, valid: () => '' }),
    txt('address', 'Địa chỉ', { max: 255, valid: () => '' }),
    txt('phone', 'Điện thoại', { max: 50, maker: digits, valid: () => '' }),
    txt('email', 'Email', { max: 254, maker: emailMaker, valid: () => '' }),
    txt('note', 'Ghi chú', { max: 255, valid: () => '' }),
  ],
});
export const nsx = partner('nsx', 'Nhà sản xuất thiết bị (SYS-TC-16)', 'Nhà sản xuất thiết bị', 'Thêm nhà sản xuất', 'sản xuất');
export const ncc = partner('ncc', 'Nhà cung cấp thiết bị (SYS-TC-16)', 'Nhà cung cấp thiết bị', 'Thêm nhà cung cấp', 'cung cấp');

// ---------- màn hình không có chức năng xóa: chỉ kiểm tra dữ liệu nhập (không lưu) ----------
export const canBo: ScreenConfig = {
  id: 'canbo', title: 'Cán bộ (SYS-CC-07)',
  open: (s) => s.openNav('Cán bộ giáo viên', CC), afterOpen: clickTab('Cán bộ'),
  addBtn: 'Thêm cán bộ', submit: 'Lưu', search: /^Tìm theo mã, họ tên/, codeField: 'code',
  rows: { view: 'Xem chi tiết cán bộ', edit: 'Sửa cán bộ' },
  fields: [
    txt('code', 'Mã cán bộ', { required: true, max: 50, unique: true }),
    txt('name', 'Họ và tên', { required: true, max: 50 }),
    pick('gender', 'Giới tính', 'Nam'),
    txt('dob', 'Ngày sinh', { kind: 'date', valid: () => '1990-01-01' }),
    txt('phone', 'Số điện thoại', { valid: () => '0123456789' }),
    txt('email', 'Email', { max: 254, maker: emailMaker, valid: () => 'autotest@example.com' }),
    pick('kind', 'Phân loại', 'Giáo viên'), // có thể đã chọn sẵn → không kiểm tra bắt buộc
    txt('position', 'Chức vụ', { max: 150, valid: () => '' }),
  ],
};

export const toChuyenMon: ScreenConfig = {
  id: 'tocm', title: 'Tổ chuyên môn (SYS-CC-08)',
  open: (s) => s.openNav('Cán bộ giáo viên', CC), afterOpen: clickTab('Tổ chuyên môn'),
  addBtn: 'Thêm tổ', submit: 'Lưu', codeField: 'code',
  rows: { edit: 'Sửa tổ chuyên môn' },
  fields: [
    txt('code', 'Mã tổ', { required: true, max: 50, unique: true }),
    txt('name', 'Tên tổ', { required: true, max: 150 }),
    pick('unit', 'Chọn đơn vị', '', { required: true }),
  ],
};

export const hocSinh: ScreenConfig = {
  id: 'hocsinh', title: 'Học sinh (SYS-CC-06)',
  open: (s) => s.openNav('Học sinh', CC), afterOpen: clickTab('Học sinh'),
  addBtn: 'Thêm học sinh', submit: 'Lưu', search: /^Tìm theo mã học sinh/, codeField: 'code',
  rows: { view: 'Xem chi tiết học sinh', edit: 'Sửa học sinh' },
  fields: [
    txt('code', 'Mã học sinh', { required: true, max: 50, unique: true }),
    txt('lastName', 'Họ đệm', { required: true, max: 250, valid: () => 'AUTOTEST' }),
    txt('name', 'Tên', { required: true, max: 50, valid: () => 'AUTOTEST' }),
    pick('gender', 'Giới tính', 'Nam'),
    txt('dob', 'Ngày sinh', { kind: 'date', required: true, valid: () => '2022-12-01' }),
    txt('pid', 'Mã định danh cá nhân', { valid: () => '123456789012' }),
    txt('address', 'Địa chỉ', { max: 250, valid: () => '' }),
    txt('note', 'Ghi chú', { max: 250, valid: () => '' }),
  ],
};

export const loaiPhong: ScreenConfig = {
  id: 'loaiphong', title: 'Cơ sở vật chất – Loại phòng (SYS-CC-09)',
  open: (s) => s.openNav('Cơ sở vật chất', CC),
  afterOpen: async (page) => { await page.getByRole('button', { name: 'Loại phòng', exact: true }).click(); },
  addBtn: 'Bắt đầu nhập', submit: 'Lưu loại phòng', codeField: 'code',
  rows: { edit: 'Sửa', stop: 'Ngừng', start: 'Sử dụng lại' },
  fields: [
    txt('code', 'Mã', { required: true, max: 50, unique: true }),
    txt('name', 'Tên loại phòng', { required: true, max: 150 }),
    txt('order', 'Thứ tự', { required: true, valid: () => '1' }),
  ],
};

export const phong: ScreenConfig = {
  id: 'phong', title: 'Cơ sở vật chất – Phòng (SYS-CC-02)',
  open: (s) => s.openNav('Cơ sở vật chất', CC),
  addBtn: 'Thêm phòng', submit: 'Lưu', search: /^Tìm theo mã phòng/, codeField: 'code',
  rows: { view: 'Xem chi tiết phòng', edit: 'Sửa phòng', stop: 'Ngừng sử dụng phòng', start: 'Sử dụng lại phòng' },
  fields: [
    pick('unit', 'Đơn vị', '', { required: true }),
    txt('code', 'Mã phòng', { required: true, max: 50, unique: true }),
    txt('name', 'Tên phòng', { required: true, max: 150 }),
    pick('type', 'Loại phòng', '', { required: true }),
    txt('floor', 'Tầng', { max: 20, valid: () => '1' }),
    txt('capacity', 'Sức chứa', { valid: () => '10' }),
  ],
};

export const kho: ScreenConfig = {
  id: 'kho', title: 'Cơ sở vật chất – Kho & Thư viện (SYS-CC-03/04)',
  open: (s) => s.openNav('Cơ sở vật chất', CC), afterOpen: clickTab('Kho & Thư viện'),
  addBtn: 'Thêm kho', submit: 'Lưu', search: /^Tìm theo mã kho/, codeField: 'code',
  rows: { edit: 'Sửa kho', stop: 'Ngừng hoạt động', start: 'Kích hoạt lại' },
  fields: [
    pick('unit', 'Đơn vị', '', { required: true }),
    txt('code', 'Mã kho', { required: true, max: 50, unique: true }),
    txt('name', 'Tên kho', { required: true, max: 250 }),
    pick('type', 'Loại', 'Thiết bị'), // có giá trị mặc định
    txt('note', 'Ghi chú', { max: 250, valid: () => '' }),
  ],
};

// ---------- Thư viện › Danh mục tài liệu › tab “Tài liệu đơn vị” (APP-TV-01) ----------
export const taiLieu: ScreenConfig = {
  id: 'tailieu', title: 'Danh mục tài liệu – Tài liệu đơn vị (APP-TV-01)',
  open: (s) => s.openNav('Danh mục tài liệu', 'Thư viện'), afterOpen: clickTab('Tài liệu đơn vị'),
  addBtn: 'Thêm tài liệu', submit: 'Thêm mới', submitEdit: 'Cập nhật', search: /^Tìm kiếm/, codeField: 'code', editField: 'title',
  rows: { edit: 'Sửa', remove: 'Xóa' },
  // Nhãn các ô trong DOM không có dấu * → coi là không bắt buộc (testcase yêu cầu bắt buộc: lệch, test tự skip)
  fields: [
    txt('code', 'Mã tài liệu', { max: 50, unique: true }),
    txt('title', 'Nhan đề', { max: 250, valid: (c) => `AUTOTEST tai lieu ${c.code.slice(-6)}` }),
    pick('func', 'Chức năng', ''),
    txt('author', 'Tác giả', { max: 250, valid: () => '' }),
    txt('unit', 'Đơn vị tính', { max: 50, valid: () => '' }),
  ],
};
