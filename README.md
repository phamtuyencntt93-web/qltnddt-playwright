# QLTNDDT – Bộ kiểm thử tự động (Playwright + TypeScript)

Tự động hóa các testcase trong `TestCase_QLTNDDT_v1_1.xlsx` (bản workbook mới nhất bạn gửi) cho hệ thống test `https://qtgdtest.dtsoft.vn`.
Phạm vi: 16 sheet (xem mục Cấu trúc). Mỗi test có mã testcase trong tiêu đề.
Mỗi test có mã testcase trong tiêu đề, dạng `[TC_PL08_02]`; ca chưa tự động hóa được vẫn có mặt trong báo cáo ở trạng thái *skipped* kèm lý do (tag `@manual`).

## Chạy
```bat
npm install
npx playwright install chromium
copy .env.example .env      (file .env đã điền sẵn tài khoản test nếu bạn dùng bản .env trong zip)
npx playwright test --list  (xem danh sách test)
npm test                    (chạy tất cả)
npx playwright test tests/nt --headed       (xem trình duyệt chạy)
npx playwright test --grep @smoke           (chỉ ca chính)
npm run report:html         (báo cáo HTML)    |   npm run report:allure   (báo cáo Allure)
npm run tc:coverage         (đối chiếu mã TC đã tự động hóa với workbook; đặt TC_WORKBOOK nếu workbook ở nơi khác)
```

## Dữ liệu test KHÔNG ảnh hưởng dữ liệu cũ
| Quy tắc | Cách thực hiện |
|---|---|
| Mọi bản ghi do test tạo đều mang mã `AUTOTEST_*` | `src/utils/safe-data.ts` (`uniqueCode`, `PREFIX`) |
| Chỉ sửa/xóa/khóa bản ghi `AUTOTEST_*` | `assertOwned()` ném lỗi nếu thao tác trên bản ghi không có tiền tố; thao tác luôn đi qua ô tìm kiếm theo mã rồi mới bấm nút **trong đúng dòng đó** |
| Dữ liệu thật chỉ được XEM | các ca tra cứu chỉ mở danh sách/chi tiết, không bấm Sửa/Xóa |
| Tự dọn sau khi chạy | Nhà trường: xóa trường `AUTOTEST_*`; Danh mục thư viện: **Xóa mềm** dòng `AUTOTEST_*`; Danh mục địa danh (không có chức năng xóa): dùng **1 bản ghi cố định** `AUTOTEST_DD_01` (tìm-hoặc-tạo, chạy lại không sinh thêm) và luôn để ở trạng thái **Ẩn** |
| Dọn cả dữ liệu sót lần chạy lỗi | bước dọn quét theo tiền tố `AUTOTEST` |
| Không làm đổi trạng thái tài khoản thật | không nhập sai mật khẩu trên tài khoản thật (mặc định tắt, bật bằng `ALLOW_FAILED_LOGIN_ON_REAL_ACCOUNT=true`); ca sai mật khẩu dùng tên đăng nhập không tồn tại; không thử khóa tạm 5 lần sai |
| Không làm hết phiên của tài khoản | đăng nhập lưu **một phiên** mỗi vai trò (`.auth/`), test đăng nhập/đăng xuất tự đăng xuất sau khi xong (hệ thống giới hạn 3 phiên/tài khoản) |
| Không chạy hai lần song song trên cùng môi trường | bước dọn quét theo tiền tố nên hai người chạy cùng lúc có thể dọn nhầm dữ liệu test của nhau (không đụng dữ liệu thật) |

## Cấu trúc (thư mục test = tên sheet trong workbook)
```
src/config/env.ts               cấu hình + tài khoản từ .env
src/utils/safe-data.ts          tiền tố AUTOTEST, assertOwned
src/pages/CrudScreen.ts         bộ máy dùng chung cho màn hình danh mục (mở, thêm, điền, tìm, sửa, xóa, dọn)
src/pages/screens.ts            cấu hình từng màn hình tenant (ô nhập, nút, độ dài tối đa) theo DOM thật
src/fixtures/crud-suite.ts      sinh bộ test chuẩn: tra cứu, bắt buộc, độ dài, định dạng, trùng, sửa, Huỷ, xóa
src/pages/*.ts                  Page Object riêng: LoginPage, TenantPage, PlaceCatalogPage, LibraryCatalogPage
tests/setup/                    auth.setup.ts (đăng nhập 1 lần/vai trò), cleanup.teardown.ts (dọn AUTOTEST sau cùng)
tests/TC_<tên sheet>/*.spec.ts  mỗi sheet một thư mục: TC_dangnhapdangxuat, TC_nhatruong, TC_danhmucdiadanh, TC_Danhmucthuvienchung,
                                TC_nguoidung, TC_phanhieu, TC_phiendangnhap, TC_doimatkhau, TC_thongtincanhan, TC_sodococau,
                                TC_cosovatchat, TC_hocsinh, TC_canbogiaovien, TC_danhmucnguon, TC_danhmucthuviencs, TC_ncc_nsxtb
tests/manual/manual.spec.ts     đưa MỌI TC chưa tự động hóa vào báo cáo dạng skipped kèm lý do (tự biến mất khi bạn viết test cho TC đó)
test-data/                      roles.json, messages.json, sheets.json, manual-tc.json (sinh từ workbook), manual-reasons.json
```
Cập nhật workbook mới: đặt file `.xlsx` cạnh thư mục dự án (hoặc đặt `TC_WORKBOOK`), chạy `npm run tc:manual` để sinh lại `test-data/manual-tc.json`, rồi `npm run tc:coverage`.

## Viết thêm test cho một màn hình danh mục
1. Thêm cấu hình vào `src/pages/screens.ts` (tên nút, nhãn ô, độ dài tối đa, hàm lấy giá trị hợp lệ).
2. Tạo `tests/TC_<sheet>/<tên>.spec.ts` gọi `registerCrudSuite(cfg, { required: {...}, boundary: {...}, ... })` và điền mã TC tương ứng.

## Vì sao báo cáo từng có hàng trăm test “skipped”
Phần lớn (hơn 90%) là các TC **chưa tự động hóa** mà framework liệt kê để theo dõi độ phủ, không phải test bị lỗi. Từ bản này mặc định **không đăng ký** chúng
(báo cáo gọn). Muốn xem lại danh sách: đặt `SHOW_MANUAL=1` trong `.env`. Skip còn lại là có chủ đích: hết hạn mức thuê bao, ô không bắt buộc trên giao diện (lệch testcase),
thiếu tài khoản riêng cho ca lỗi, hoặc nhóm tuần tự bị dừng vì test trước đó lỗi.

## Quy ước kết quả
- Ô không có dấu * trên giao diện nhưng testcase yêu cầu bắt buộc → test **skipped** kèm lý do (không thử lưu để khỏi tạo dữ liệu).
- Hệ thống cho lưu dù testcase mong đợi từ chối → test **fail** với thông báo `LỆCH TESTCASE: …`; bản ghi `AUTOTEST_*` vừa tạo sẽ được dọn.
- Màn hình **không có chức năng xóa** (Cán bộ, Tổ chuyên môn, Học sinh, Phòng, Loại phòng, Kho) chỉ chạy các ca kiểm tra dữ liệu nhập, **không tạo bản ghi**.

## Locator đã kiểm chứng và chưa kiểm chứng
Locator lấy từ bản ghi Playwright codegen bạn gửi (đăng nhập, Nhà trường, Địa danh, Danh mục thư viện). Chưa có DOM cho:
- **Menu tài khoản / Đăng xuất / Thông tin cá nhân / Đổi mật khẩu**: lấy theo DOM mới (phần tử `role=menu` mang họ tên tài khoản, các `menuitem`).
- Các ô chọn (Đơn vị, Loại phòng, Loại kho, Phân loại cán bộ, Giới tính, Lớp…) trong biểu mẫu Phòng, Kho, Cán bộ, Học sinh, Tổ chuyên môn: nhãn ô suy từ bản ghi, **chưa kiểm chứng** – nếu fail ở bước điền, gửi DOM biểu mẫu để chỉnh `src/pages/screens.ts`.
- **Nút Khóa / Mở khóa Trường chính** (`TC_PL02_01/02`, tag `@unverified-locator`).
- **Thông báo (toast)**: đang tìm `role=alert/status`, `[data-sonner-toast]`, `data-testid=notice`; nội dung mong đợi ở `test-data/messages.json`.
- Nút Lưu của biểu mẫu **Sửa nhà trường** (đang chấp nhận “Lưu”/“Cập nhật”).

## Chạy tuần tự và dọn dẹp
- Nhóm test tuần tự (vòng đời bản ghi) **không thử lại**: chạy lại sẽ dùng lại mã đã tạo nên báo “đã tồn tại” và che mất lỗi thật. Chỉ các test độc lập được thử lại.
- Phân hiệu có hạn mức theo kỳ thuê bao (ví dụ 6/6). Nếu nút “Thêm phân hiệu” bị khóa, các test tạo phân hiệu tự **skip** kèm lý do; xóa bớt phân hiệu `AUTOTEST…` còn sót rồi chạy lại.
- Test kiểm tra dữ liệu nhập nếu lỡ làm hệ thống lưu bản ghi thì xóa ngay bản ghi đó trước khi báo `LỆCH TESTCASE`.
- Mỗi test được thử lại tối đa 1 lần (`RETRIES` trong `.env`); test pass ở lần thử lại hiện là *flaky* trong báo cáo.
- Sau khi bấm Lọc, test chờ mạng yên (`networkidle`) rồi mới đếm dòng, tránh kết luận sai “chưa có bản ghi”.
- Mặc định `WORKERS=1` (chạy tuần tự): tránh nhiều phiên đăng nhập đồng thời cùng một tài khoản và tranh chấp dữ liệu dùng chung. Muốn chạy song song, tăng `WORKERS` trong `.env`.
- Sau cùng project `cleanup` (`tests/setup/cleanup.teardown.ts`) tự dọn: xóa Nhà trường `AUTOTEST_*`, xóa mềm dòng thư viện `AUTOTEST_*`, ẩn địa danh `AUTOTEST_*`.
- `npm test` tự xóa `allure-results`, `test-results`, `playwright-report` cũ trước khi chạy (tránh lẫn kết quả hai lần chạy trong báo cáo Allure).

## Chỗ giao diện khác testcase (đã ghi `lệch-testcase` vào báo cáo)
| TC | Testcase mong đợi | Giao diện thực tế |
|---|---|---|
| TC_CN02_02/18/24/30 | ô Mã Trường chính khi đăng nhập | không có ô này |
| TC_CN02_26 | báo tối đa 50 ký tự | không giới hạn, chỉ báo “Tên đăng nhập hoặc mật khẩu không chính xác.” |
| TC_PL01_16 | cột Thuê bao, Tài khoản, Phân hiệu | chỉ có STT, Mã số, Tên, Cấp học, Tỉnh/TP, Trạng thái, Ngày tạo, Thao tác |
| TC_PL01_32 | Xã/Phường bắt buộc | cho lưu khi bỏ trống Xã/Phường |
| TC_PL08_18 | Loại bắt buộc nhập | mặc định chọn sẵn “Xã” |
| TC_PL08_23 | cột Số đơn vị đang dùng | chưa có cột |
| TC_PL11_* | Danh mục nguồn là màn hình Quản trị nền tảng, chỉ SUPER_ADMIN | nằm ở Cơ cấu trường học, TENANT_ADMIN thao tác được |
| TC_CC10_14..20 | “Loại sổ” (Ký hiệu loại sổ, Số đã cấp) ở Danh mục thư viện | giao diện có tab Chức năng, Khung phân loại, Nhà xuất bản, Tác giả; chưa thấy loại sổ |
| Phân hiệu (TC03_17/19/21/23) | Cấp học, Loại trường, Tỉnh/TP, Xã/Phường bắt buộc | các ô này không có dấu * trên giao diện |

## Xử lý sự cố
- `npm install` lỗi “không có package.json”: đang đứng sai thư mục – `package.json` nằm cùng cấp với thư mục `src`.
- Mọi test skipped: chưa có `.env` hoặc thiếu `BASE_URL`.
- Lỗi 'storageState ... không tồn tại': bước `setup` đăng nhập thất bại – kiểm tra tài khoản/mật khẩu trong `.env`, hoặc chạy lại `npx playwright test --project=setup`.
"# qltnddt-playwright" 
