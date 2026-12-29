import { registerCrudSuite } from '@fixtures/crud-suite';
import { nguoiDung } from '@pages/screens';

/** Sheet TC_nguoidung – Quản trị nhà trường > Người dùng (SYS-TC-05, SYS-TC-06). Tài khoản test: tên đăng nhập AUTOTEST_*. */
registerCrudSuite(nguoiDung, {
  list: [],
  create: ['TC_TC05_02'], edit: ['TC_TC05_03'], cancel: ['TC_TC05_08'], filter: ['TC_TC05_16'], remove: [],
  required: { username: ['TC_TC05_21'], fullName: ['TC_TC05_19'], email: ['TC_TC05_24'] },
  boundary: { username: ['TC_TC05_22'], fullName: ['TC_TC05_20'], email: ['TC_TC05_25'], phone: ['TC_TC05_28'], position: ['TC_TC05_29'] },
  duplicate: { username: ['TC_TC05_23'], email: ['TC_TC05_26'] },
  format: [{ key: 'email', bad: ['khong-phai-email', 'a@', '@example.com'], ids: ['TC_TC05_27'] }],
  permission: [{ ids: ['TC_TC05_11'], role: 'USER_TC', menu: 'Người dùng' }],
});
