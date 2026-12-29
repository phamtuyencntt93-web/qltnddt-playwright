import { registerCrudSuite } from '@fixtures/crud-suite';
import { hocSinh } from '@pages/screens';

/**
 * Sheet TC_hocsinh – Học sinh (SYS-CC-06) và Khối, lớp (SYS-CC-05).
 * Học sinh không có chức năng xóa → chỉ kiểm tra dữ liệu nhập, KHÔNG tạo hồ sơ học sinh. Tab Khối, lớp chưa có kịch bản (xem danh sách chưa tự động hóa).
 */
registerCrudSuite(hocSinh, {
  lifecycle: false,
  required: { code: ['TC_CC06_15'], lastName: ['TC_CC06_18'], name: ['TC_CC06_20'], dob: ['TC_CC06_24'] },
  boundary: { code: ['TC_CC06_16'], lastName: ['TC_CC06_19'], name: ['TC_CC06_21'], address: ['TC_CC06_39'], note: ['TC_CC06_40'] },
  format: [
    { key: 'pid', bad: ['123', 'abcdefghijkl', '1234567890123'], ids: ['TC_CC06_26'], error: /12 chữ số|định danh|không hợp lệ/i },
    { key: 'dob', bad: ['2999-01-01'], ids: ['TC_CC06_25'], error: /sau hôm nay|tương lai|không hợp lệ/i },
  ],
});
