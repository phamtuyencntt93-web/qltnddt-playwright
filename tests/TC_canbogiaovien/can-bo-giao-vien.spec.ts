import { registerCrudSuite } from '@fixtures/crud-suite';
import { canBo, toChuyenMon } from '@pages/screens';

/**
 * Sheet TC_canbogiaovien – Cán bộ giáo viên (SYS-CC-07) và Tổ chuyên môn (SYS-CC-08).
 * Hai màn hình không có chức năng xóa (chỉ Ngừng hiển thị) → chỉ kiểm tra dữ liệu nhập, KHÔNG tạo bản ghi để không để lại dữ liệu.
 */
registerCrudSuite(canBo, {
  lifecycle: false,
  required: { code: ['TC_CC07_13'], name: ['TC_CC07_16'], kind: ['TC_CC07_23'] },
  boundary: { code: ['TC_CC07_14'], name: ['TC_CC07_17'], email: ['TC_CC07_21'], position: ['TC_CC07_25'] },
  format: [
    { key: 'email', bad: ['khong-phai-email', 'a@'], ids: ['TC_CC07_22'] },
    { key: 'phone', bad: ['123', 'abcdefghij', '1234567890'], ids: ['TC_CC07_20'] },
    { key: 'dob', bad: ['2999-01-01'], ids: ['TC_CC07_19'], error: /sau hôm nay|tương lai|không hợp lệ/i },
  ],
});
registerCrudSuite(toChuyenMon, {
  lifecycle: false,
  required: { code: ['TC_CC08_06'], name: ['TC_CC08_09'] },
  boundary: { code: ['TC_CC08_07'], name: ['TC_CC08_10'] },
});
