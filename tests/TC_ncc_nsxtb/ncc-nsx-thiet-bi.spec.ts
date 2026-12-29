import { registerCrudSuite, SuiteMap } from '@fixtures/crud-suite';
import { ncc, nsx } from '@pages/screens';

/** Sheet TC_ncc_nsxtb – Nhà cung cấp, nhà sản xuất thiết bị (SYS-TC-16). Hai màn hình dùng chung bộ testcase. */
const map = (code: string, name: string): SuiteMap => ({
  list: ['TC_TC16_01'], create: ['TC_TC16_01'], cancel: ['TC_TC16_03'], filter: ['TC_TC16_18'], remove: [], edit: [],
  required: { code: ['TC_TC16_07'], name: ['TC_TC16_10'] },
  boundary: { code: ['TC_TC16_08'], name: ['TC_TC16_11'], address: ['TC_TC16_12'], phone: ['TC_TC16_13'], country: ['TC_TC16_15'], contact: ['TC_TC16_16'], position: ['TC_TC16_16'], note: ['TC_TC16_17'] },
  duplicate: { code: ['TC_TC16_09'] },
  format: [{ key: 'email', bad: ['khong-phai-email', 'a@'], ids: ['TC_TC16_14'] }],
});
registerCrudSuite(nsx, map('code', 'name'));
registerCrudSuite(ncc, map('code', 'name'));
