import { test } from '@fixtures/test';
import { loadJson } from '@utils/data-loader';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Đưa MỌI testcase của các sheet trong phạm vi vào báo cáo: TC nào đã có test tự động ở thư mục tests/ thì bỏ qua ở đây,
 * TC còn lại hiện dạng skipped kèm lý do (tag @manual). Khi bạn viết thêm test cho một TC, nó tự biến mất khỏi danh sách này.
 * Danh sách TC sinh từ workbook bằng `npm run tc:manual`; lý do riêng ở test-data/manual-reasons.json.
 */
interface Item { id: string; sheet: string; name: string }
const items = loadJson<Item[]>('manual-tc.json');
const custom = loadJson<Record<string, string>>('manual-reasons.json');

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? (e.name === 'manual' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
const automated = new Set<string>();
for (const f of walk(path.resolve(__dirname, '..')).filter((x) => x.endsWith('.spec.ts'))) {
  for (const m of fs.readFileSync(f, 'utf-8').matchAll(/TC_[A-Za-z0-9]+_\d+/g)) automated.add(m[0]);
}

function reasonOf(i: Item): string {
  if (custom[i.id]) return custom[i.id];
  const n = i.name;
  if (/Dữ liệu và nhật ký ghi đúng/i.test(n)) return 'cần đối chiếu CSDL/nhật ký hệ thống';
  if (/Hai người cùng|Đồng thời|Người thứ hai/i.test(n)) return 'cần hai phiên làm việc đồng thời';
  if (/Thẻ thống kê/i.test(n)) return 'cần đối chiếu số liệu với CSDL của dữ liệu thật';
  if (/Nhập .*Excel|Excel/i.test(n)) return 'nhập Excel cần tệp mẫu riêng để không tác động dữ liệu thật';
  if (/Phân quyền|không phải TENANT_ADMIN|gọi (trực tiếp|thao tác)/i.test(n)) return 'phân quyền/gọi trực tiếp: cần tài khoản đúng vai trò hoặc địa chỉ API';
  if (/Ràng buộc|Bỏ trống|Biên độ|Trùng/i.test(n)) return 'ô này khác hoặc chưa có trên giao diện hiện tại – cần BA xác nhận (xem README, mục lệch testcase)';
  return 'chưa có kịch bản tự động (cần dữ liệu nền hoặc DOM bổ sung)';
}

// Mặc định KHÔNG đăng ký (tránh hàng trăm dòng skipped làm rối báo cáo). Đặt SHOW_MANUAL=1 trong .env để xem danh sách TC chưa tự động hóa.
const show = process.env.SHOW_MANUAL === '1';
for (const i of show ? items : []) {
  if (automated.has(i.id)) continue;
  test(`[${i.id}] ${i.name}`, { tag: '@manual' }, async () => {
    test.info().annotations.push({ type: 'TestCase', description: i.id }, { type: 'sheet', description: i.sheet });
    test.skip(true, `Chưa tự động hóa: ${reasonOf(i)}`);
  });
}
