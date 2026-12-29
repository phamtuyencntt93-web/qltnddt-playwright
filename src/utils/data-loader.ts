import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';

const root = path.resolve(__dirname, '../../test-data');

/** Đọc dữ liệu kiểm thử từ tệp ngoài (Data-Driven Testing): JSON, CSV hoặc Excel. */
export function loadJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(root, file), 'utf-8')) as T;
}

export function loadCsv<T = Record<string, string>>(file: string): T[] {
  return parse(fs.readFileSync(path.join(root, file), 'utf-8'), { columns: true, skip_empty_lines: true, trim: true }) as T[];
}

export function loadExcel<T = Record<string, unknown>>(file: string, sheet?: string): T[] {
  const wb = XLSX.readFile(path.join(root, file));
  return XLSX.utils.sheet_to_json<T>(wb.Sheets[sheet ?? wb.SheetNames[0]]);
}
