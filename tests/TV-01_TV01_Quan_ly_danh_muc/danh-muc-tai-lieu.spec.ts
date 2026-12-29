import { registerCrudSuite } from '@fixtures/crud-suite';
import { taiLieu } from '@pages/screens';

/**
 * Sheet TV-01_TV01_Quan_ly_danh_muc – Thư viện › Danh mục tài liệu › tab “Tài liệu đơn vị” (APP-TV-01).
 * Bản ghi test: Mã tài liệu AUTOTEST_*, xóa sau khi chạy (nút Xóa). Tab “Danh mục tài liệu chuẩn” và nhập Excel chưa tự động hóa.
 * Lệch testcase: giao diện không đánh dấu * cho Nhan đề, Phân loại, Đơn vị tính (TV01_13/25/29) → các ca đó skipped.
 */
registerCrudSuite(taiLieu, {
  list: [], create: ['TC_TV01_01'], edit: ['TC_TV01_02'], cancel: ['TC_TV01_06'], filter: ['TC_TV01_31'], remove: [],
  required: { title: ['TC_TV01_13'], unit: ['TC_TV01_29'] },
  boundary: { code: ['TC_TV01_11'], title: ['TC_TV01_14'], author: ['TC_TV01_15'], unit: ['TC_TV01_30'] },
  duplicate: { code: ['TC_TV01_12'] },
});
