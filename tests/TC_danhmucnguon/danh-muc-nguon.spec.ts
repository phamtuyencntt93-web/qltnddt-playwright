import { registerCrudSuite } from '@fixtures/crud-suite';
import { nguon } from '@pages/screens';

/**
 * Sheet TC_danhmucnguon – Danh mục nguồn (SYS-PL-11).
 * Lưu ý lệch testcase: testcase mô tả menu “Quản trị nền tảng > Danh mục nguồn” chỉ SUPER_ADMIN; trên hệ thống test màn hình này
 * nằm ở Quản trị nhà trường > Cơ cấu trường học và TENANT_ADMIN thao tác được → test chạy bằng TENANT_ADMIN.
 */
registerCrudSuite(nguon, {
  list: ['TC_PL11_01'], columns: { ids: ['TC_PL11_14'], cols: ['Tên nguồn'], note: 'Chưa xác nhận cột “Số lần ghi tăng đang dùng” trên giao diện' },
  create: ['TC_PL11_02'], edit: ['TC_PL11_03'], remove: ['TC_PL11_04'], cancel: ['TC_PL11_06'], filter: ['TC_PL11_13'],
  required: { name: ['TC_PL11_10'] }, boundary: { name: ['TC_PL11_11'] }, duplicate: { name: ['TC_PL11_12'] },
});
