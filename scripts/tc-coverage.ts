/**
 * Đối chiếu mã testcase đã tự động hóa (tiêu đề spec có dạng [TC_xxx_nn]) với workbook TestCase_QLTNDDT_v1_1.xlsx.
 * Chạy: TC_WORKBOOK=../TestCase_QLTNDDT_v1_1.xlsx npm run tc:coverage
 */
import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';

const wbPath = process.env.TC_WORKBOOK ?? path.resolve(__dirname, '../../TestCase_QLTNDDT_v1_1.xlsx');
const wb = XLSX.readFile(wbPath);

/** Mọi sheet là sheet test case (mỗi chức năng một sheet + 3 sheet dùng chung) trừ các sheet quản lý. */
const META = new Set(['00_Huongdan', 'TongKet', 'TestData_Master', 'RTM_Traceability', 'BaoPhu_REQ', 'tonghop', 'Ton_dong_BA']);

const all = new Map<string, string>(); // id -> sheet
for (const name of wb.SheetNames.filter((n) => !META.has(n))) {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, range: 11 });
  for (const r of rows) {
    const id = String((r as unknown[])[4] ?? '');
    if (id.startsWith('TC_')) all.set(id, name);
  }
}

const walk = (d: string): string[] =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const automated = new Set<string>();
for (const f of walk(path.resolve(__dirname, '../tests')).filter((f) => f.endsWith('.spec.ts'))) {
  for (const m of fs.readFileSync(f, 'utf-8').matchAll(/\[(TC_[A-Z0-9_]+)\]/g)) automated.add(m[1]);
}
for (const f of fs.readdirSync(path.resolve(__dirname, '../test-data')).filter((f) => f.endsWith('.json'))) {
  for (const m of fs.readFileSync(path.resolve(__dirname, '../test-data', f), 'utf-8').matchAll(/"(TC_[A-Z0-9_]+)"/g)) automated.add(m[1]);
}

const unknown = [...automated].filter((id) => !all.has(id));
console.log(`Workbook: ${all.size} TC | Đã tự động hóa: ${[...automated].filter((i) => all.has(i)).length} (${((100 * [...automated].filter((i) => all.has(i)).length) / all.size).toFixed(1)}%)`);
if (unknown.length) console.log('Mã không có trong workbook:', unknown.join(', '));
