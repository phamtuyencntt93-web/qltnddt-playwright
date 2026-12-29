/**
 * AN TOÀN DỮ LIỆU: mọi bản ghi do bộ test tạo ra đều có mã bắt đầu bằng AUTOTEST.
 * Test chỉ được sửa/xóa/khóa các bản ghi mang tiền tố này; assertOwned() chặn thao tác trên dữ liệu thật.
 */
export const PREFIX = 'AUTOTEST';
export const RUN = process.env.RUN_ID ?? Date.now().toString(36).toUpperCase();

/** Mã duy nhất cho mỗi lần chạy, ví dụ AUTOTEST_NT_LK9X2. Tối đa 50 ký tự. */
export const uniqueCode = (tag: string): string => `${PREFIX}_${tag}_${RUN}`.toUpperCase().slice(0, 50);

export const isOwned = (text: string | null | undefined): boolean => (text ?? '').trim().toUpperCase().startsWith(PREFIX);

export function assertOwned(text: string | null | undefined, what = 'bản ghi'): void {
  if (!isOwned(text)) throw new Error(`TỪ CHỐI thao tác trên ${what} không thuộc bộ test (không bắt đầu bằng ${PREFIX}): "${text}"`);
}

/** Chuỗi vượt giới hạn n+1 ký tự nhưng vẫn mang tiền tố để dọn dẹp được nếu hệ thống lỡ lưu. */
let n = 0;
export const overLimit = (max: number): string => (PREFIX + RUN + (++n)).padEnd(max + 1, 'X');
export const atLimit = (max: number): string => (PREFIX + RUN + (++n)).padEnd(max, 'X');
