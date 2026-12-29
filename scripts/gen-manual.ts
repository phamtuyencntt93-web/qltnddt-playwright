/**
 * Sinh test-data/manual-tc.json từ workbook: danh sách mọi TC của các sheet trong test-data/sheets.json.
 * tests/manual/manual.spec.ts dùng file này để đưa các TC CHƯA tự động hóa vào báo cáo dưới dạng skipped kèm lý do.
 * Chạy: TC_WORKBOOK=../TestCase_QLTNDDT_v1_1.xlsx npm run tc:manual
 */
import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';

const wbPath = process.env.TC_WORKBOOK ?? path.resolve(__dirname, '../../TestCase_QLTNDDT_v1_1.xlsx');
const sheets: string[] = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../test-data/sheets.json'), 'utf-8'));
const wb = XLSX.readFile(wbPath);
const out: Array<{ id: string; sheet: string; name: string }> = [];
for (const sheet of sheets) {
  const ws = wb.Sheets[sheet];
  if (!ws) { console.warn(`Không có sheet ${sheet} trong workbook`); continue; }
  for (const r of XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, range: 11 })) {
    const row = r as unknown[];
    const id = String(row[4] ?? '');
    if (id.startsWith('TC_')) out.push({ id, sheet, name: String(row[6] ?? '').replace(/\s+/g, ' ').slice(0, 160) });
  }
}
fs.writeFileSync(path.resolve(__dirname, '../test-data/manual-tc.json'), JSON.stringify(out, null, 1), 'utf-8');
console.log(`Đã ghi ${out.length} TC của ${sheets.length} sheet`);
