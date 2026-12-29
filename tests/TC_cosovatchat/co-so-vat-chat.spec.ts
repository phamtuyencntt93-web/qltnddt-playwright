import { registerCrudSuite } from '@fixtures/crud-suite';
import { kho, loaiPhong, phong } from '@pages/screens';

/**
 * Sheet TC_cosovatchat – Cơ sở vật chất: Phòng (SYS-CC-02), Kho & Thư viện (SYS-CC-03/04), Loại phòng (SYS-CC-09).
 * Các màn hình này chỉ có Ngừng sử dụng (không xóa) → chỉ kiểm tra dữ liệu nhập, KHÔNG tạo bản ghi.
 */
registerCrudSuite(loaiPhong, {
  lifecycle: false,
  required: { code: ['TC_CC09_09'], name: ['TC_CC09_12'], order: ['TC_CC09_14'] },
  boundary: { code: ['TC_CC09_10'], name: ['TC_CC09_13'] },
  format: [{ key: 'order', bad: ['-1', '0a'], ids: ['TC_CC09_15'], error: /≥ ?0|không âm|thứ tự|số/i }],
});
registerCrudSuite(phong, {
  lifecycle: false,
  required: { unit: ['TC_CC02_17'], code: ['TC_CC02_19'], name: ['TC_CC02_22'], type: ['TC_CC02_26'] },
  boundary: { code: ['TC_CC02_20'], name: ['TC_CC02_23'], floor: ['TC_CC02_28'] },
  format: [{ key: 'capacity', bad: ['0', '-1'], ids: ['TC_CC02_29'], error: /lớn hơn 0|sức chứa|> ?0/i }],
});
registerCrudSuite(kho, {
  lifecycle: false,
  required: { unit: ['TC_CC04_06'], code: ['TC_CC04_08'], name: ['TC_CC04_11'], type: ['TC_CC04_13'] },
  boundary: { code: ['TC_CC04_09'], name: ['TC_CC04_12'], note: ['TC_CC04_16'] },
});
