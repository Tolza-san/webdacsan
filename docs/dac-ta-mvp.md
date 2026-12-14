# Đặc tả MVP: web bán đặc sản Việt Nam

Đây là bản đặc tả bàn giao, đủ để bắt tay vào code. Nó gom các quyết định đã chốt qua bản đồ lập kế hoạch, chốt ngày 2026-12-03 và 2026-12-04. Thuật ngữ in đậm theo [GLOSSARY.md](../GLOSSARY.md); khi code, đặt tên theo đúng thuật ngữ đó.

## 0. Cách đọc

- **[P1]**: làm ngay, cần cho luồng mua hàng và luồng quản trị.
- **[P2]**: phát triển sau. Gồm các phần chỉ cần khi vận hành thật **và mọi phần cản trở việc test**. Mục 17 gom các việc phải xong trước khi vận hành.
- Mục nào không ghi nhãn thì hiểu là [P1].
- Bối cảnh: đây là dự án cá nhân để học, nhưng làm sát thực tế. Đặc tả mô tả một cửa hàng thật, và mọi tích hợp ngoài đều phải test được ở chế độ phát triển (mục 15).
- Bản mẫu giao diện nằm ở các nhánh git riêng, không gộp vào nhánh chính:
  - `prototype/giao-dien`: file `.scratch/web-dac-san/prototype/giao-dien-prototype.html`, mở với `?variant=C`.
  - `prototype/dien-thoai`: file `.scratch/web-dac-san/prototype/dien-thoai-prototype.html`, mở với `?variant=M2`.
- Nguồn gốc của từng quyết định là các ticket trong `.scratch/web-dac-san/issues/` (chỉ có trên máy đã lập kế hoạch). Đặc tả này đã chép đủ nội dung cần dùng.

## 1. Phạm vi

**Trong MVP**: một **Cửa hàng** duy nhất bán **Đặc sản** khô/đóng gói (dưới 100 sản phẩm), giao trong nước. Giao diện chỉ tiếng Việt, tiền chỉ VND. Thanh toán bằng **COD** và **Chuyển khoản VietQR** (tự xác nhận qua webhook SePay). **Phí ship** tính theo bảng cố định; admin tự tạo vận đơn ở ngoài web. Khách đặt hàng không cần đăng nhập; **Tài khoản khách** là tùy chọn. Trang admin nằm ở `/admin`. Email cho khách, Telegram cho admin.

**Ngoài MVP**:

- Sàn nhiều người bán.
- Giao quốc tế, đa ngôn ngữ.
- Hàng tươi hoặc đông lạnh.
- Zalo.
- Quy trình đổi trả trên web; đối soát tiền COD với hãng vận chuyển.
- Mã giảm giá giới hạn theo Đặc sản hoặc Danh mục; mã riêng từng khách; mã tự áp.
- Điểm thưởng, danh sách yêu thích, giỏ hàng đồng bộ giữa thiết bị, đổi email tài khoản, OTP qua SMS.
- Blog.
- Gửi email khuyến mãi (chỉ thu thập sự đồng ý).
- Soạn nội dung thật của các trang chính sách (việc chuẩn bị ra mắt của chủ shop).
- Phân quyền admin chi tiết; thao tác hàng loạt trên đơn.
- Tích hợp API của hãng vận chuyển (sau MVP ưu tiên GHN, rồi GHTK).
- VNPay, MoMo.

## 2. Stack và khung

Stack đã chốt: TypeScript, Next.js (App Router), Tailwind CSS + shadcn/ui, SQLite + Drizzle ORM (Turso khi deploy), Zod, Better Auth, Vitest + Playwright, GitHub, Vercel, Resend + React Email, Vercel Blob.

Các khối chức năng, gợi ý mỗi khối là một module có giao diện rõ ràng:

| Khối | Trách nhiệm |
|---|---|
| Danh mục hàng | Miền, Địa danh, Danh mục, Đặc sản, Quy cách, Hộp quà, ảnh, slug |
| Tính tiền | giá và số hộp còn bán của Hộp quà, phí ship, mã giảm giá, tổng đơn (thuần, không truy cập DB) |
| Đơn hàng | tạo đơn, máy trạng thái, tồn kho, nhật ký, huỷ quá hạn |
| Thanh toán | sinh VietQR, webhook SePay, đối soát, giao dịch chưa khớp (bọc sau một interface provider) |
| Địa chỉ | dữ liệu 2 cấp tĩnh, ánh xạ tỉnh → Miền, Vùng giao |
| Tài khoản | Better Auth (OTP email, Google), vai trò, Sổ địa chỉ |
| Thông báo | `notify(event, order)`: email + Telegram + log, hộp thư dev |
| Tuân thủ | Phiên bản chính sách, Bản ghi đồng ý, Ẩn danh hoá, Nhận đơn |
| Admin | các màn ở mục 12 |
| Công cụ dev | `/dev/*`, giả lập, seed (chỉ ngoài production) |

Quy ước dữ liệu:

- Tiền là **số nguyên VND**.
- Cân nặng lưu bằng **gram, số nguyên** (giao diện có thể hiện kg).
- Thời gian lưu UTC, hiển thị theo giờ Việt Nam.
- SĐT được chuẩn hoá về dạng `0xxxxxxxxx` (10 số).

## 3. Mô hình dữ liệu

Danh sách dưới đây ở mức khái niệm. Tên bảng và cột do lúc code đặt; nên đặt theo thuật ngữ trong glossary.

### 3.1 Danh mục hàng

- **Miền**: enum cố định `bac | trung | nam`.
- **Địa danh**:
  - `slug`, `ten` (theo cách gọi quen, ví dụ Phú Quốc), `mien`, `moTaNgan`.
  - `gioiThieu` (Markdown cơ bản, vài đoạn), `anhBia` (16:9), `thuTu` (kéo thả).
  - `seoTitle?`, `seoDesc?`.
  - Không có trạng thái Ẩn. Địa danh tự không hiện ra ngoài khi không còn Đặc sản đang bán.
- **Danh mục**: một cấp. `slug`, `ten`, `thuTu`, `seoTitle?`, `seoDesc?`. Không có trạng thái Ẩn (quy tắc giống Địa danh).
- **Đặc sản**:
  - `slug`, `ten`, `diaDanhId` (đúng 1), `danhMucId` (đúng 1), `cauChuyen`.
  - `trangThai` (`dang_ban | an`), `thuTu` (trong Danh mục), `seoTitle?`, `seoDesc?`.
  - **Thông tin nhãn** (NĐ 37/2026), dùng chung cho mọi Quy cách:
    - Bắt buộc: tên hàng hoá, thành phần, xuất xứ, đơn vị chịu trách nhiệm (tên + địa chỉ), hạn sử dụng dạng mô tả ("12 tháng kể từ ngày sản xuất"), hướng dẫn sử dụng, hướng dẫn bảo quản.
    - Tùy chọn: cảnh báo, thông tin dinh dưỡng, số tự công bố.
  - **Ảnh**: danh sách có thứ tự, ảnh đầu là ảnh đại diện, ít nhất 1 ảnh, nên có ảnh nhãn thật. Mỗi ảnh có `url`, `alt` (tự sinh từ tên, admin sửa được), `thuTu`.
- **Quy cách** (thuộc một Đặc sản; mỗi Đặc sản có ít nhất 1):
  - `ten` (admin gõ, ví dụ "Hũ 500g"), `slug` (dùng cho `?quy-cach=`), `khoiLuongTinh` (chữ, ví dụ "500g").
  - `giaBan`, `giaGoc?` (hiện giá gạch ngang), `canNangGram` (cả bao bì), `tonKho` (số nguyên ≥ 0).
  - `anh?` (1 ảnh riêng), `trangThai` (`dang_ban | an`), `thuTu`.
- **Hộp quà**:
  - `slug`, `ten`, `moTa`, ảnh (giống Đặc sản), `phanTramGiam`, `canNangVoGram`.
  - `trangThai`, `noiBat` (mỗi lúc chỉ một hộp: chọn hộp mới thì hộp cũ tự bỏ), `seoTitle?`, `seoDesc?`.
  - **Thành phần**: danh sách (`quyCachId`, `soLuong`).
  - Không có Địa danh hay Danh mục, không có nhiều quy cách, không có tồn kho riêng.
- **Slug cũ**: (`loai`, `slugCu`, `doiTuongId`). Khi slug đổi, slug cũ được lưu lại để chuyển hướng 301.

Quy tắc chung:

- Đặc sản không chuyển sang Đang bán được nếu thiếu trường bắt buộc: nhãn, ít nhất 1 ảnh, ít nhất 1 Quy cách đủ trường bắt buộc. Form hiện danh sách trường còn thiếu.
- Đặc sản, Quy cách, Hộp quà đã từng có trong đơn thì **chỉ ẩn được, không xoá được**.
- Danh mục hoặc Địa danh còn Đặc sản (kể cả Đặc sản đang Ẩn) thì không xoá được.

### 3.2 Đơn hàng và thanh toán

- **Đơn hàng**:
  - Định danh: `maDon` (mục 5.1), `token` (bí mật, dùng cho link `/don-hang/<token>` và `/api/qr/<token>.png`), `userId?`.
  - Người đặt: `hoTen`, `sdt`, `email`.
  - Địa chỉ: `tinhMa`, `tinhTen`, `xaMa`, `xaTen`, `diaChiChiTiet`; `ghiChu?`.
  - `phuongThuc` (`cod | vietqr`), `trangThaiDon`, `trangThaiThanhToan`, `canKiemTra` (cờ).
  - Tiền: `tienHang`, `maGiamGia?` (bản sao: mã, loại, giá trị), `tienGiam`, `phiShip`, `vungGiao`, `canNangTinhPhiGram`, `tongTien`.
  - Thanh toán: `taiKhoanNhan` (bản sao: mã BIN ngân hàng, tên ngân hàng, số tài khoản, tên chủ tài khoản), `hanThanhToan?` (VietQR), `ngayThanhToan?`.
  - Giao hàng: `hangVanChuyen?`, `maVanDon?`.
  - Hoàn tiền: `soTienHoan?`, `ghiChuHoan?`.
  - `taoLuc`, `capNhatLuc`.
- **Dòng đơn** (bản sao tại lúc đặt):
  - `loai` (`quy_cach | hop_qua`), `quyCachId?` hoặc `hopQuaId?` (chỉ để tham chiếu; có thể đã bị ẩn).
  - `ten`, `tenQuyCach?`, `donGia`, `soLuong` (1–20), `canNangGram`.
  - `thanhPhan?`: với Hộp quà, là JSON danh sách {Đặc sản, Quy cách, `quyCachId`, số lượng}, dùng để cộng lại tồn kho khi huỷ.
- **Nhật ký đơn**: `donId`, thời điểm, `nguoiLam` (`admin:<id> | khach | he_thong`), loại thay đổi, từ → đến, lý do.
- **Giao dịch chuyển khoản**:
  - `idGiaoDich` (UNIQUE, theo SePay), số tiền, nội dung, thời điểm, dữ liệu thô.
  - `donId?`, kết quả đối soát (`tu_xac_nhan | can_kiem_tra | chua_khop | trung`).
- **Mã giảm giá**:
  - `ma` (chữ in hoa + số, so sánh không phân biệt hoa thường), `loai` (`phan_tram | so_tien | mien_ship`), `giaTri`, `mucTran?`.
  - `donToiThieu?`, `batDau?`, `ketThuc?`, `tongLuotToiDa?`, `moiSdtMotLan`, `trangThai` (`bat | tat`).
  - `daDung` (đếm số đơn chưa huỷ đang dùng mã).

### 3.3 Người dùng, tuân thủ, cấu hình

- **Người dùng** (Better Auth): email (đã xác minh), `vaiTro` (`khach | admin`), `hoTen?`, `sdt?`, `nhanKhuyenMai`. Phiên đăng nhập nhớ 30 ngày.
- **Sổ địa chỉ**: `userId`, người nhận, SĐT, địa chỉ (giống đơn), `macDinh`.
- **Phiên bản chính sách**: `trang` (8 trang ở mục 10.3), `soPhienBan`, `ngayHieuLuc`, `noiDung` (Markdown). Phiên bản đã xuất bản không sửa được.
- **Bản ghi đồng ý**:
  - `loai` (`dieu_khoan_doi_tra | du_lieu_ca_nhan | khuyen_mai`), `phienBanChinhSachId`, `dongY` (true; rút lại thì là bản ghi mới với false).
  - `donId?` / `userId?`, `email`, `sdt`, thời điểm, IP, user-agent.
- **Cấu hình cửa hàng** (một bản ghi duy nhất):
  - Thương hiệu: tên cửa hàng, khẩu hiệu.
  - Pháp lý: tên chủ thể, địa chỉ, người đại diện, số ĐKKD (ngày cấp, nơi cấp), MST, SĐT, email, link + ảnh biểu tượng "Đã thông báo".
  - Nhận đơn: `nhanDon` (bool), lời thông báo khi tắt.
  - Thanh toán: tài khoản nhận tiền (ngân hàng/BIN, số tài khoản, tên), `hanThanhToanGio` (mặc định 24).
  - Phí ship: tỉnh gửi hàng, bảng giá 3×2, cân nặng đóng gói, ngưỡng miễn phí (hoặc tắt), giới hạn cân nặng.
  - Tồn kho: ngưỡng sắp hết (mặc định 5).
  - Khoá webhook SePay để trong biến môi trường, không lưu ở đây.
- **Log thông báo**: sự kiện, kênh, người nhận, đơn, trạng thái gửi, nội dung (ở dev, đây chính là **hộp thư dev**). Dùng để không gửi trùng khi thử lại.
- **Nhật ký tồn kho**: Quy cách, thời điểm, người làm, số cũ → số mới, lý do (`nhap_hang | kiem_ke | hong | don_hang | huy_don`), đơn liên quan, ghi chú. Mọi thay đổi tồn kho đều ghi nhật ký. Admin điều chỉnh ở trang **Tồn kho** (`/admin/ton-kho`): nhập hàng (cộng), hỏng/mất (trừ), kiểm kê (đặt đúng số đếm). Form Đặc sản chỉ nhập tồn kho ban đầu cho Quy cách mới; không ghi đè tồn kho của Quy cách đã có (tránh mất phần đã trừ của đơn đặt trong lúc sửa).

## 4. Quy tắc tính tiền

Các quy tắc ở mục này viết thành **hàm thuần** và test trước bằng Vitest (TDD).

### 4.1 Hộp quà

- **Giá mua lẻ** = Σ(giá bán hiện tại của Quy cách × số lượng). Không dùng giá gốc.
- **Giá hộp** = ⌊giá mua lẻ × (1 − phanTramGiam/100) / 1.000⌋ × 1.000.
- **Số hộp còn bán được** = min over thành phần ⌊tồn kho ÷ số lượng⌋. Thành phần bị Ẩn (hoặc Đặc sản của nó bị Ẩn) tính là tồn kho 0.
- **Cân nặng** = Σ(cân nặng Quy cách × số lượng) + cân nặng vỏ hộp.
- **Nhãn** của Hộp quà là nhãn của từng thành phần, có liên kết tới Đặc sản.

### 4.2 Phí ship

Đầu vào: tỉnh nhận, các dòng giỏ, tiền hàng sau giảm, Mã giảm giá (nếu có), cấu hình.

1. **Vùng giao**: tỉnh nhận trùng tỉnh gửi thì là `noi_tinh`. Cùng Miền (theo bảng 34 tỉnh → Miền cố định trong code, cách chia thông dụng, không ngoại lệ) thì là `noi_mien`. Còn lại là `lien_mien`. Không phân biệt phường và xã.
2. **Cân nặng đơn** = Σ(cân nặng dòng × số lượng) + cân nặng đóng gói (mặc định 200g). Vượt giới hạn (mặc định 20kg) thì **không cho đặt** ("vui lòng liên hệ shop").
3. **Phí theo bảng** = giá nền (≤ 1kg) + ⌈(cân nặng − 1kg) / 0,5kg⌉ × giá mỗi 0,5kg (phần cộng thêm bằng 0 nếu ≤ 1kg).

   | Vùng giao | ≤ 1kg | Mỗi 0,5kg thêm |
   |---|---|---|
   | Nội tỉnh | 20.000đ | 3.000đ |
   | Nội miền | 30.000đ | 4.000đ |
   | Liên miền | 35.000đ | 5.000đ |

   Đây là mức khởi tạo, admin sửa được. Cấu trúc bảng cố định trong code.
4. **Phí ship = 0** nếu (tiền hàng − tiền giảm) ≥ ngưỡng miễn phí (mặc định 500.000đ), hoặc nếu dùng mã `mien_ship`.
5. COD không thu phụ phí.

Ví dụ: từ TP.HCM gửi Hà Nội (liên miền), đơn 1,32kg, tiền hàng 300.000đ → 35.000 + ⌈0,32/0,5⌉ × 5.000 = **40.000đ**.

### 4.3 Mã giảm giá

Mã hợp lệ khi:

- đang Bật;
- trong thời gian hiệu lực (nếu có);
- tiền hàng ≥ đơn tối thiểu (nếu có);
- `daDung < tongLuotToiDa` (nếu có);
- nếu `moiSdtMotLan`: SĐT (đã chuẩn hoá) chưa có đơn nào chưa huỷ dùng mã này.

Tính tiền giảm:

- `phan_tram`: ⌊tiền hàng × giá trị% / 1.000⌋ × 1.000, không vượt mức trần (nếu có).
- `so_tien`: giá trị.
- Cả hai đều không vượt quá tiền hàng.
- `mien_ship`: tiền giảm = 0, phí ship = 0.

Quy tắc khác:

- Mã áp lên toàn bộ tiền hàng, kể cả Hộp quà và Quy cách đang có giá gốc.
- Mỗi đơn tối đa 1 mã.
- Lỗi phải nêu lý do cụ thể: không tồn tại (kể cả mã đang Tắt), chưa đến thời gian áp dụng, hết hạn, chưa đạt đơn tối thiểu, hết lượt, SĐT này đã dùng.

### 4.4 Tổng đơn

**Tổng đơn = tiền hàng − tiền giảm + phí ship.** Giá đã gồm thuế. Sau khi đặt, tổng đơn **không bao giờ đổi**, kể cả khi admin sửa địa chỉ sang tỉnh khác.

## 5. Đơn hàng

### 5.1 Mã đơn và token

- **Mã đơn** = `DS` + 6 ký tự ngẫu nhiên từ `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (đã bỏ 0/O, 1/I), UNIQUE, không tuần tự. Mã đơn cũng là nội dung chuyển khoản VietQR.
- **Token**: chuỗi ngẫu nhiên đủ dài, không đoán được.

### 5.2 Đặt đơn

1. Kiểm tra **Nhận đơn**. Nếu tắt thì chặn ở server.
2. **Quét đơn quá hạn** (mục 5.4).
3. Server **tính lại toàn bộ** từ giỏ hàng (giỏ nằm ở trình duyệt): giá, tồn kho, trạng thái Đang bán/Ẩn, số hộp còn bán được, phí ship, mã giảm giá. Nếu có gì khác với những gì khách đã thấy ở bước Xem lại thì **không tạo đơn**: đưa khách về bước Xem lại kèm thông báo cụ thể.
4. Kiểm tra 2 ô đồng ý bắt buộc đã được tick.
5. Trong **một transaction**:
   - tạo Đơn hàng và Dòng đơn (bản sao), cùng bản sao tài khoản nhận tiền;
   - trừ tồn kho (Hộp quà thì trừ vào từng thành phần);
   - tăng lượt dùng mã;
   - ghi Bản ghi đồng ý (kèm `phienBanChinhSachId` hiện hành);
   - ghi nhật ký đơn.
6. Gắn `userId` nếu khách đang đăng nhập.
7. Sau khi commit, gọi `notify('don_moi')` trong `after()`.
8. Chuyển khách tới `/don-hang/<token>`.

Chống đơn ảo:

- [P1] Mỗi dòng tối đa 20 sản phẩm.
- Mỗi SĐT tối đa 2 đơn VietQR chưa thanh toán và 3 đơn Chờ xác nhận cùng lúc; mỗi IP tối đa 5 đơn/giờ. Bị chặn thì khách ở lại bước Xem lại, thấy lý do.
- Các giới hạn tần suất (mục này, OTP ở mục 8, tra cứu ở mục 5.5, số email mỗi giờ ở mục 9.2) **chỉ bật ở production**; ngoài production bật bằng `GIOI_HAN_TAN_SUAT=bat` để thử. Lượt đếm lưu ở bảng `luot_tan_suat` (cửa sổ trượt), dọn bởi cron hằng ngày.

### 5.3 Máy trạng thái

**Trạng thái đơn**: `cho_xac_nhan → dang_chuan_bi → dang_giao → da_giao`, và nhánh `da_huy`.
**Trạng thái thanh toán**: `chua_thanh_toan → da_thanh_toan`, và nhánh `da_hoan_tien`.

Mọi đơn mới đều bắt đầu ở `cho_xac_nhan / chua_thanh_toan`. Đơn VietQR có thêm `hanThanhToan = taoLuc + hanThanhToanGio`.

| # | Chuyển | Ai | Điều kiện | Tác dụng kèm theo |
|---|---|---|---|---|
| 1 | `cho_xac_nhan → dang_chuan_bi` | admin | COD | nhật ký |
| 2 | nhận tiền: `chua_thanh_toan → da_thanh_toan`, `cho_xac_nhan → dang_chuan_bi` | hệ thống (webhook khớp) hoặc admin (xác nhận tay) | VietQR, đơn đang chờ thanh toán | `ngayThanhToan`; email "đã nhận thanh toán"; Telegram "đã nhận tiền" (khi tự xác nhận) |
| 3 | `dang_chuan_bi → dang_giao` | admin | bắt buộc chọn hãng (GHN, GHTK, Viettel Post, J&T, Khác) + Mã vận đơn | email "đang giao" |
| 4 | `dang_giao → da_giao` | admin | | COD: `chua_thanh_toan → da_thanh_toan`, `ngayThanhToan = bây giờ` |
| 5 | `→ da_huy` | khách | đơn `cho_xac_nhan` và `chua_thanh_toan` (COD chưa xác nhận, hoặc VietQR chưa trả) | cộng lại tồn kho, hoàn lượt mã; email "đã huỷ"; Telegram "khách tự huỷ" |
| 6 | `→ da_huy` | hệ thống | VietQR `chua_thanh_toan` và đã quá `hanThanhToan` | lý do "quá hạn thanh toán"; cộng lại tồn kho, hoàn lượt mã; email "đã huỷ" (có nút Đặt lại); không báo Telegram |
| 7 | `→ da_huy` | admin | mọi trạng thái trước `da_giao`; bắt buộc có lý do | ô "Cộng lại tồn kho" mặc định bật (bỏ chọn khi hàng hoàn về bị hỏng); hoàn lượt mã; email "đã huỷ"; nếu `da_thanh_toan` thì đơn vào mục **Chờ hoàn tiền** |
| 8 | `da_thanh_toan → da_hoan_tien` | admin | đơn `da_huy`, hoặc đơn `da_giao` (đổi trả ngoài web) | lưu số tiền hoàn + ghi chú |
| 9 | `da_huy → dang_chuan_bi` (khôi phục), thanh toán thành `da_thanh_toan` | admin | VietQR bị huỷ nhưng tiền đã về (đơn Cần kiểm tra) | trừ lại tồn kho (tối đa xuống 0, thiếu thì cảnh báo "thiếu N sản phẩm") và lượt mã; gỡ cờ Cần kiểm tra |

Quy tắc kèm theo:

- "Giao không thành công / bom hàng" không có trạng thái riêng: admin huỷ (dòng 7) với lý do "Giao không thành công".
- **Sửa đơn**: trước `dang_giao`, admin chỉ sửa được thông tin người nhận và ghi chú, không sửa hàng, số lượng hay giá. Nếu đổi sang tỉnh khác thì giữ nguyên phí ship đã lưu, nhưng cảnh báo "phí theo bảng hiện tại là Xđ, đơn đang lưu Yđ".
- Mọi thay đổi đều ghi **nhật ký đơn**.
- Admin chỉ thấy những nút thao tác hợp lệ với trạng thái hiện tại.
- **Doanh thu** = tổng `tongTien` của các đơn `da_thanh_toan`, tính theo `ngayThanhToan`. Đơn `da_hoan_tien` không được tính.

### 5.4 Tự huỷ quá Hạn thanh toán

Vercel Cron trên gói Hobby chỉ chạy được 1 lần/ngày, nên dùng cách **"quét trước khi dùng"**: ngay trước khi đặt đơn, mở trang đơn, xử lý webhook, hay admin mở danh sách đơn, hệ thống chạy một hàm huỷ mọi đơn VietQR `chua_thanh_toan` đã quá hạn (dòng 6 ở mục 5.3). Hàm này phải idempotent và nhẹ.

Lưới an toàn: `/api/cron/huy-qua-han` chạy hằng ngày bằng Vercel Cron, yêu cầu `CRON_SECRET`.

### 5.5 Trang đơn và tra cứu

Tra cứu đơn (`/tra-cuu-don`, Mã đơn + SĐT) giới hạn mỗi SĐT 5 lần và mỗi IP 10 lần trong 15 phút.

Trang `/don-hang/<token>` (khách được chuyển tới ngay sau khi đặt; link cũng có trong email) gồm:

- Mã đơn, hai trạng thái.
- Với VietQR chưa trả:
  - QR to, hạn thanh toán, câu "quá hạn đơn sẽ tự huỷ".
  - Nút **Lưu ảnh QR**, hướng dẫn "lưu ảnh rồi chọn quét từ ảnh trong app ngân hàng".
  - Các dòng Số tiền / Nội dung / Số tài khoản, mỗi dòng có nút **Chép**.
  - [P2] Nút "Mở app ngân hàng" (deeplink `dl.vietqr.io` của Casso; khi bật phải thêm Casso vào chính sách bảo mật).
- Với COD: lời nhắn "shop sẽ gọi xác nhận".
- Danh sách hàng, Mã vận đơn và link tra cứu của hãng (khi đang giao).
- Nút **Huỷ đơn** (chỉ khi được phép, dòng 5 ở mục 5.3).
- Lời mời "Lưu đơn vào tài khoản: nhận mã qua email".
- Nút **In / Lưu PDF**: mở bản in có đủ nội dung hợp đồng như email xác nhận (mục 9.2).

Trang `/tra-cuu-don`: nhập Mã đơn + SĐT, khớp thì chuyển tới trang đơn.

## 6. Thanh toán

### 6.1 Sinh VietQR

- Tạo chuỗi VietQR (chuẩn EMVCo/NAPAS) từ **bản sao tài khoản nhận tiền trên đơn** (BIN, số tài khoản), số tiền = tổng đơn, nội dung = Mã đơn. Dùng thư viện hay tự viết thì quyết khi code; phải thử quét bằng vài app ngân hàng.
- Ảnh QR được sinh ở server tại `/api/qr/<token>.png`. Trang đơn và email đều dùng ảnh này; không dùng data URI vì Gmail chặn.
- Đổi tài khoản nhận tiền trong cấu hình không làm hỏng QR của các đơn đang chờ, vì QR dùng bản sao trên đơn.

### 6.2 Webhook SePay

Endpoint là Route Handler chạy Node runtime, xác thực bằng header `Authorization: Apikey <SEPAY_WEBHOOK_KEY>`.

1. Xác thực. Sai thì trả 401.
2. Kiểm tra `idGiaoDich` đã có chưa. Đã có thì ghi nhận "trùng", trả 200 và không làm gì thêm (SePay gửi lại tối đa 7 lần trong khoảng 33 phút).
3. Quét đơn quá hạn (mục 5.4).
4. Tách Mã đơn từ nội dung chuyển khoản (regex `DS[A-Z0-9]{6}`, không phân biệt hoa thường) và tìm đơn.
5. Đối soát:
   - Không tìm thấy đơn → kết quả `chua_khop`, vào danh sách **Giao dịch chưa khớp**; Telegram ❓.
   - Đơn VietQR `chua_thanh_toan`, chưa huỷ, số tiền ≥ tổng đơn → `tu_xac_nhan`, áp dòng 2 ở mục 5.3; Telegram ✅.
   - Còn lại (thiếu tiền, đơn đã huỷ, đơn đã trả, đơn COD…) → `can_kiem_tra`: bật cờ **Cần kiểm tra** trên đơn; Telegram ⚠️.
6. Lưu giao dịch, trả 200.

Admin xử lý trong trang chi tiết đơn:

- Xác nhận đã nhận tiền (luôn có nút xác nhận tay).
- Khôi phục đơn đã huỷ: đơn quay lại `dang_chuan_bi / da_thanh_toan`, trừ lại tồn kho và lượt mã. Nếu tồn kho hiện tại không đủ thì vẫn cho khôi phục, tồn kho trừ xuống tối đa 0, và hiện cảnh báo "thiếu N sản phẩm" để admin tự liên hệ khách (giao thiếu hoặc hoàn tiền). Nhật ký đơn ghi lại lần khôi phục.
- Hoặc đánh dấu sẽ hoàn tiền ngoài web.
- Xong thì gỡ cờ "Đã xử lý".

Trong màn Giao dịch chưa khớp, admin gán tay giao dịch vào một đơn.

Gói FREE của SePay cho 50 giao dịch/tháng, đủ cho giai đoạn học. Toàn bộ logic thanh toán được bọc sau một interface provider, để sau này đổi sang PayOS hoặc thêm cổng khác.

## 7. Địa chỉ và vận chuyển

- Dữ liệu địa giới **2 cấp** (34 tỉnh, khoảng 3.321 phường/xã theo QĐ 19/2025, danh mục NSO), đóng gói JSON trong repo; nên sinh từ nguồn NSO. Nếu chép từ gói `vietnam-provinces` thì phải xem giấy phép GPL. Không gọi API địa chỉ lúc chạy.
- Form địa chỉ: Tỉnh/Thành (ô chọn) → Phường/Xã (combobox có tìm kiếm, chỉ mở sau khi chọn tỉnh) → số nhà, tên đường. Không có quận/huyện. Đơn lưu cả **mã và tên**.
- Bảng **34 tỉnh → Miền** cố định trong code.
- Admin tạo vận đơn trên app của hãng. Nút **"Sao chép thông tin giao"** chép tên, SĐT, địa chỉ đầy đủ, số tiền COD cần thu và cân nặng.
- Link tra cứu của từng hãng được dựng từ Mã vận đơn. Với hãng "Khác" thì chỉ hiện mã.

## 8. Tài khoản và đăng nhập

- **Better Auth**, không dùng mật khẩu:
  - **OTP 6 số qua email**: đăng nhập cũng là đăng ký.
  - **Google**: chỉ hiện khi có biến `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`.
- OTP:
  - [P1] Hiệu lực 10 phút; nhập sai 5 lần thì mã bị huỷ. Gửi OTP không `await`, chạy trong `after()`.
  - Mỗi email 3 mã/15 phút và 1 mã/60 giây, mỗi IP 10 mã/giờ (hook `before` của Better Auth); nút "Gửi lại mã" đếm ngược 60 giây.
- **Lần đăng nhập đầu tiên** hiện 2 ô, không tick sẵn: đồng ý điều khoản + bảo mật (bắt buộc), nhận khuyến mãi (tùy chọn). Kết quả ghi thành Bản ghi đồng ý. Khi Điều khoản hoặc Chính sách bảo mật có phiên bản mới, khách được hỏi lại (chỉ ô bắt buộc) ở lần mở trang tài khoản kế tiếp.
- **Tài khoản khách**:
  - Xem lịch sử đơn: mọi đơn có `email` trùng với email đã xác minh, kể cả đơn đặt trước khi có tài khoản. Không gộp theo SĐT.
  - Sổ địa chỉ: nhiều địa chỉ, một mặc định.
  - Hồ sơ: họ tên, SĐT; bật/tắt nhận khuyến mãi (mỗi lần đổi ghi một Bản ghi đồng ý, đồng ý hoặc rút lại).
  - Không đổi được email.
- **Thanh toán khi đã đăng nhập**: email của đơn khoá theo email tài khoản. Tên và SĐT tự điền, vẫn sửa được. Địa chỉ chọn từ sổ hoặc nhập mới, kèm ô "Lưu vào sổ địa chỉ" mặc định bật.
- **Xoá tài khoản**: khách tự xoá, xác nhận bằng OTP. Tài khoản và Sổ địa chỉ bị xoá hẳn; đơn cũ được giữ nhưng tách khỏi tài khoản.
- Nút "Đăng nhập" ở header (máy tính) hoặc tab Tài khoản (điện thoại). Trang thanh toán có dòng "Đã có tài khoản? Đăng nhập để tự điền". Không bao giờ bắt buộc đăng nhập.
- **Admin**:
  - Cùng hệ thống, vai trò `admin`, đăng nhập bằng OTP. Admin đầu tiên được tạo bằng seed hoặc script; không có trang đăng ký admin.
  - Một vai trò duy nhất, có thể có nhiều tài khoản admin.
  - **Xác minh 2 bước** bằng app TOTP (RFC 6238): sau OTP qua email, nhập mã 6 số ở `/admin/xac-minh`. Production **bắt buộc** (chưa bật thì bị đưa tới `/admin/bat-xac-minh`); local/preview tùy chọn, bật/tắt ở Cài đặt → Bảo mật. Khoá TOTP mã hoá AES-256-GCM; 10 mã dự phòng dùng một lần (lưu bản băm); không nhận lại mã đã dùng; nhập mã tối đa 5 lần/15 phút. Mất điện thoại và hết mã dự phòng: admin khác gỡ rồi thêm lại, hoặc chạy lại `pnpm admin:tao <email>`.
  - Thêm hoặc gỡ admin ở Cài đặt → Quản trị viên. Không tự gỡ mình, không gỡ admin cuối cùng; gỡ thì người đó bị đăng xuất ngay.

## 9. Thông báo

### 9.1 Sự kiện

| Sự kiện | Email cho khách | Telegram cho admin |
|---|---|---|
| Đơn mới | Xác nhận đặt hàng (COD hoặc VietQR) | `🛒 Đơn mới DS… · COD · 570.000đ · Nguyễn An` |
| Nhận tiền (tự xác nhận) | Đã nhận thanh toán | `✅ Đã nhận tiền DS… · 570.000đ (tự xác nhận)` |
| Nhận tiền (admin xác nhận tay) | Đã nhận thanh toán | không |
| Cần kiểm tra | không | `⚠️ Cần kiểm tra DS… · nhận 550.000đ / cần 570.000đ` |
| Giao dịch chưa khớp | không | `❓ Giao dịch chưa khớp · nhận 270.000đ · nội dung "…"` |
| Đang giao | Đang giao (hãng, Mã vận đơn, link tra cứu) | không |
| Khách tự huỷ | Đã huỷ | `↩️ Khách tự huỷ DS… · 570.000đ` |
| Huỷ do quá hạn / admin huỷ | Đã huỷ (kèm lý do) | không |
| Đã giao | Đã giao / cảm ơn | không |
| Đã hoàn tiền | Đã hoàn tiền (số tiền admin ghi nhận) | không |
| Đăng nhập | OTP | không |

- Mọi tin Telegram có nút **"Mở trong admin"** và **chỉ gồm Mã đơn, tên người đặt, số tiền**. Không có địa chỉ hay SĐT.
- Không gửi email cho admin, trừ **email tổng kết cuối ngày**: gửi mọi admin, tóm tắt ngày hôm trước (giờ Việt Nam) gồm số đơn mới, doanh thu, việc cần xử lý, hàng sắp hết; không có dữ liệu cá nhân của khách. Chạy cùng cron `/api/cron/huy-qua-han` (3 giờ sáng); mỗi admin tối đa một bản mỗi ngày.
- Module `notify(event, order)` được gọi trong `after()`, sau khi ghi DB thành công, bọc try/catch (lỗi gửi thông báo không làm hỏng nghiệp vụ). Có log để không gửi trùng.
- [P2] File PDF đính kèm email xác nhận.

### 9.2 Email

- **Giới hạn**: mỗi địa chỉ nhận tối đa 10 email gửi thật mỗi giờ (đếm từ log thông báo); vượt thì bỏ qua và log ghi "Vượt giới hạn email mỗi giờ".
- **Người gửi**: `<tên cửa hàng> <don-hang@mail.<domain>>`, trả lời thì về email của shop. Tên và tên miền lấy từ cấu hình.
- **Tiêu đề** mở đầu bằng `[Mã đơn]`:
  - "Đã nhận đơn hàng của bạn" (COD)
  - "Vui lòng chuyển khoản trước <giờ> ngày <ngày>" (VietQR)
  - "Đã nhận thanh toán, đơn đang được chuẩn bị"
  - "Đơn hàng đang trên đường tới bạn"
  - "Đơn hàng đã bị huỷ"
  - "Đơn hàng đã giao thành công, cảm ơn bạn"
  - "Đã hoàn tiền cho đơn hàng của bạn"
  - Tổng kết cho admin: "[Tổng kết dd/mm/yyyy] N đơn mới · Xđ"
  - OTP: "Mã đăng nhập <tên cửa hàng>: <mã>"
- **Hình thức**: một cột 600px, nền kem, tên cửa hàng dạng chữ (font có chân, có font dự phòng), đường kẻ màu đồng, nút màu xanh than. Không có ảnh sản phẩm; ảnh duy nhất là QR. Có kèm bản văn bản thuần.
- **Giọng văn**: gọi khách là "bạn", cửa hàng xưng "chúng tôi"; câu ngắn, không dùng emoji. Áp dụng cho cả chữ trên web.
- **Email xác nhận đặt hàng** (bản hợp đồng theo Luật BVQLNTD, Điều 37–38):
  1. Lời cảm ơn, Mã đơn, nút "Xem đơn hàng".
  2. Với VietQR: QR, số tiền, nội dung, số tài khoản, hạn thanh toán, "quá hạn đơn sẽ tự huỷ".
  3. Các dòng hàng (Hộp quà kèm thành phần), tiền hàng, mã và tiền giảm, phí ship (kèm Vùng giao), tổng, "giá đã gồm thuế".
  4. Người nhận, SĐT, địa chỉ, ghi chú, hình thức thanh toán.
  5. Người bán: tên chủ thể, địa chỉ, MST, SĐT, email.
  6. Tóm tắt giao hàng, đổi trả, quyền huỷ, kèm link tới **đúng Phiên bản chính sách** khách đã đồng ý; kênh khiếu nại.
- **Các email còn lại**:
  - Đã nhận thanh toán: số tiền đã nhận, nút xem đơn.
  - Đang giao: hãng, Mã vận đơn, link tra cứu, "bạn được kiểm hàng khi nhận".
  - Đã huỷ: lý do. Nếu đã trả tiền: "chúng tôi sẽ hoàn tiền, vui lòng trả lời email này kèm số tài khoản nhận". Nếu huỷ do quá hạn: nút "Đặt lại".
  - OTP: mã to, hiệu lực 10 phút, "không chia sẻ mã cho ai, kể cả nhân viên cửa hàng", **không có link**.

## 10. Pháp lý và dữ liệu cá nhân

Khung pháp lý đang áp dụng: Luật TMĐT 122/2025 + NĐ 248/2026; Luật BVDLCN 91/2025 + NĐ 356/2025; NĐ 37/2026 (ghi nhãn); NĐ 15/2018 (ATTP); Luật BVQLNTD 2023.

### 10.1 Nhận đơn

- [P1] Công tắc **Nhận đơn**: seed dev bật; DB production (tạo bởi `pnpm admin:tao`) **tắt**. Khi tắt:
  - web vẫn xem được, đầu trang có dải thông báo (lời do admin sửa, mặc định "Cửa hàng sắp mở bán");
  - nút mua thành "Sắp mở bán" và bấm không được;
  - server chặn `/thanh-toan` và việc tạo đơn.
- Không bật được khi thiếu trường pháp lý bắt buộc (tên chủ thể, địa chỉ, người đại diện, số/ngày/nơi cấp ĐKKD, MST, SĐT, email). Ở production còn phải có link "Đã thông báo Bộ Công Thương" (chỉ có sau khi website được xác nhận).
- Khi website đã thông báo mà admin sửa thông tin ĐKKD, màn hình nhắc sửa thông báo với Bộ Công Thương trong 20 ngày làm việc. Tên miền nằm ở biến `APP_URL`, không sửa trong admin: khi đổi tên miền phải tự nhớ sửa thông báo.

### 10.2 Đồng ý

- Bước **Xem lại** của trang thanh toán có 3 ô, **không tick sẵn**:
  - [bắt buộc] "Tôi đồng ý với Điều khoản giao dịch chung và Chính sách đổi trả";
  - [bắt buộc] "Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân để giao đơn này, theo Chính sách bảo mật" (ghi rõ có chia sẻ cho bên thứ ba ở mục 10.4);
  - [tùy chọn] nhận email khuyến mãi.
- Mỗi ô được tick tạo một **Bản ghi đồng ý**. Rút lại đồng ý tạo bản ghi mới, không xoá bản ghi cũ.

### 10.3 Trang chính sách

8 trang, link ở footer:

| Trang | URL | Khung bắt buộc |
|---|---|---|
| Giới thiệu & liên hệ | `/gioi-thieu` | danh tính, địa chỉ, liên hệ |
| Điều khoản giao dịch chung | `/chinh-sach/dieu-khoan` | quyền và nghĩa vụ các bên, quy trình đặt hàng |
| Bảo mật dữ liệu cá nhân | `/chinh-sach/bao-mat` | mục đích và phạm vi thu thập, cách dùng, thời hạn lưu (mục 10.5), bên được tiếp cận (mục 10.4), biện pháp bảo mật, cách xem/sửa/xoá (email; hạn theo NĐ 356: phản hồi trong 2 ngày làm việc, xem/sửa trong 10 ngày, xoá trong 20 ngày), kênh khiếu nại |
| Vận chuyển | `/chinh-sach/van-chuyen` | phí (bảng ở mục 4.2), thời gian, đơn vị, kiểm hàng |
| Thanh toán | `/chinh-sach/thanh-toan` | COD, VietQR, hạn thanh toán, hoàn tiền |
| Đổi trả & hoàn tiền | `/chinh-sach/doi-tra` | điều kiện, thời hạn, quy trình, phương thức, ai chịu phí |
| Giải quyết khiếu nại | `/chinh-sach/khieu-nai` | kênh trực tuyến, các bước, thời hạn phản hồi và giải quyết |
| Tra cứu đơn hàng | `/tra-cuu-don` | (chức năng, không phải văn bản) |

- [P1] Mỗi trang có ít nhất một Phiên bản chính sách (tạo bằng seed hoặc script). Trang công khai hiện phiên bản hiện hành kèm "Cập nhật ngày…".
- Admin soạn ở **Chính sách** (`/admin/chinh-sach`) bằng Markdown có xem trước; bấm "Xuất bản" tạo phiên bản mới, **có hiệu lực ngay** (không hẹn ngày), không sửa hay xoá được nữa. [P2] Trang theo phiên bản cho "Giới thiệu".
- Nội dung thật do chủ shop soạn trước khi vận hành.

### 10.4 Bên thứ ba

Chính sách bảo mật liệt kê các bên nhận dữ liệu của khách:

- Vercel (hosting) và Turso (cơ sở dữ liệu).
- Resend (email).
- Telegram (chỉ Mã đơn, tên, số tiền).
- SePay (đối soát chuyển khoản).
- Hãng vận chuyển (tên, SĐT, địa chỉ).
- [P2] Casso, nếu bật nút mở app ngân hàng.

### 10.5 Xoá dữ liệu và thời hạn lưu

- **Ẩn danh hoá** (khi khách yêu cầu xoá, qua email; admin làm trong màn Khách hàng, xác nhận bằng cách gõ lại email):
  - xoá hẳn tài khoản và Sổ địa chỉ;
  - trên các đơn đã kết thúc (`da_giao`, `da_huy`): thay tên, SĐT, email, địa chỉ chi tiết bằng "Đã ẩn danh"; giữ Mã đơn, hàng, tiền, ngày, tỉnh nhận, nhật ký;
  - đơn chưa kết thúc thì chờ kết thúc rồi mới ẩn danh (đơn Đã huỷ mà đã thanh toán, chưa hoàn tiền cũng tính là chưa kết thúc);
  - email và SĐT trong Bản ghi đồng ý cũng được ẩn danh.
- Thông tin liên hệ trên đơn **tự Ẩn danh hoá 2 năm sau khi đơn kết thúc** (thời điểm kết thúc lấy theo lần cập nhật cuối của đơn) (`/api/cron/an-danh-hoa`, hằng ngày). Dữ liệu tiền và hàng giữ lâu dài. Thời hạn lưu chứng từ kế toán bắt buộc với hộ kinh doanh chưa được kiểm chứng; hỏi người làm thuế trước khi vận hành.
- **Cookie**: chỉ cookie kỹ thuật, không có banner cookie. Không dùng pixel quảng cáo hay Google Analytics. Nếu cần thống kê truy cập thì dùng công cụ không cookie (ví dụ Vercel Web Analytics) và ghi vào chính sách.

### 10.6 Trang sản phẩm và footer

- Trang Đặc sản công khai **toàn bộ nội dung nhãn** (NĐ 37/2026, Điều 41 khoản 5) cùng khối lượng tịnh của Quy cách đang chọn.
- **Footer** của mọi trang: tên chủ thể, địa chỉ, người đại diện, số ĐKKD (ngày cấp, nơi cấp), MST, SĐT, email, biểu tượng "Đã thông báo Bộ Công Thương", 8 link ở mục 10.3. Tất cả đọc từ Cấu hình cửa hàng.

## 11. Giao diện bán hàng

Phong cách **"Quà biếu sang"**: xanh than, vàng đồng, nền kem, tiêu đề Playfair Display, nội dung Be Vietnam Pro, góc vuông, nhiều khoảng trắng, nhãn nhỏ viết hoa giãn chữ màu đồng (mục 14). Trên máy tính theo biến thể **C**; trên điện thoại (dưới khoảng 768px) theo biến thể **M2**.

### 11.1 Route

| Trang | URL | Lập chỉ mục |
|---|---|---|
| Trang chủ | `/` | có |
| Đặc sản | `/dac-san/<slug>` (Quy cách: `?quy-cach=<slug>`, canonical bỏ tham số) | có |
| Danh mục | `/danh-muc/<slug>` | có |
| Địa danh | `/dia-danh/<slug>` | có |
| Tổng hợp Địa danh | `/dia-danh` | có |
| Hộp quà | `/hop-qua`, `/hop-qua/<slug>` | có |
| Chính sách | mục 10.3 | có |
| Giỏ hàng | `/gio-hang` (máy tính: mở ngăn kéo; điện thoại: trang riêng) | không |
| Tìm kiếm | `/tim-kiem?q=<từ khoá>`: Đặc sản (tên, Quy cách, Địa danh) và Hộp quà đang hiện; không phân biệt dấu, hoa thường | không (`noindex`, vẫn theo link) |
| Thanh toán, đơn, tra cứu, tài khoản, admin, dev | `/thanh-toan`, `/don-hang/<token>`, `/tra-cuu-don`, `/tai-khoan`, `/admin`, `/dev` | không (`noindex` + chặn trong robots.txt) |

Slug cũ chuyển hướng 301 sang slug mới. Đặc sản hoặc Hộp quà bị Ẩn vẫn mở được: hiện "Tạm ngừng bán", không có nút mua, gợi ý món cùng Địa danh, gắn `noindex`, bỏ khỏi sitemap.

### 11.2 Từng trang

| Trang | Máy tính (C) | Điện thoại (M2) |
|---|---|---|
| Khung | Header dính nền đỏ sơn mài: trái là tên cửa hàng, rồi Hộp quà (màu đồng), Mua lẻ, Địa danh; giữa là ô tìm kiếm giãn hết chỗ trống; phải là Tra cứu đơn, Đăng nhập, Giỏ (nút tròn vàng đồng, số đếm đè góc, nảy khi thêm vào giỏ). Mỗi mục có icon nét; màn hẹp thì Tra cứu đơn và Đăng nhập chỉ còn icon để ô tìm kiếm đủ rộng. Footer 3 cột | Header mảnh (tên cửa hàng + nút kính lúp mở trang Tìm kiếm). **5 tab cố định ở đáy**: Trang chủ · Hộp quà · Địa danh · Giỏ (số lượng; tab sáng vàng khi giỏ có hàng, số nảy khi thêm vào giỏ) · Tài khoản. Footer có mục mở rộng "Chính sách & hỗ trợ", chừa khoảng trống cho thanh tab |
| Trang chủ | Dải lợi ích mảnh: Ship từ … · Miễn phí ship từ … (bỏ vế này khi tắt miễn phí) · Kiểm hàng khi nhận, số tiền lấy từ Cấu hình. Tiêu đề "Hộp quà biếu" + "Mọi hộp quà", rồi mọi Hộp quà chung một dải trượt: hộp **Nổi bật** (không có thì lấy hộp mới nhất) đứng đầu, gắn nhãn "Nổi bật"; thẻ rộng 1/2,5 khung nên luôn ló nửa thẻ sau; nút ‹ › trượt gần một khung, ẩn khi tới mép. Mỗi thẻ có tên, mô tả, giá, giá "mua lẻ" gạch ngang, ảnh vuông. Tiêu đề Danh mục đầu phải ló vào màn hình đầu ở 1440×900 để khách biết còn nội dung. Mỗi Danh mục một băng cuộn ngang thẻ ảnh dọc + "Xem tất cả"; sau 2 băng đầu chen khối **"Đặc sản theo Địa danh"** + "Mọi địa danh": 3 cột Bắc/Trung/Nam, mỗi miền ảnh bìa Địa danh đầu và link từng Địa danh có món đang bán (kèm số món) | Dải lợi ích (3 cột chữ nhỏ), nhãn "Quà biếu…", các Hộp quà dạng thẻ lớn vuốt ngang (hộp Nổi bật đứng đầu), hàng chip Danh mục, lưới 2 cột "Gợi ý cho bạn" 6 món, khối "Đặc sản theo Địa danh" (mỗi miền một thẻ, vuốt ngang), "Thêm gợi ý" (các món còn lại), cuối trang nút "Khám phá theo Địa danh" và "Mọi hộp quà" |
| Danh mục / Địa danh | Băng tiêu đề nền kem, nút chuyển Danh mục, lưới 4 cột. Trang Địa danh thêm ảnh bìa 16:9 và đoạn giới thiệu | Tiêu đề, chip Danh mục, lưới 2 cột (Địa danh thêm ảnh bìa và giới thiệu) |
| `/dia-danh` | 3 cột Bắc / Trung / Nam, mỗi Địa danh có mô tả ngắn và ảnh nhỏ các món | Nút chọn **Bắc \| Trung \| Nam**, thẻ Địa danh |
| Đặc sản | Trái: ảnh lớn 4:5 + ảnh phụ (có ảnh nhãn). Phải: **cột mua dính** (Địa danh · Miền, tên, giá/giá gốc, ô chọn Quy cách (hết hàng thì vô hiệu), tồn kho "Còn hàng / Chỉ còn N / Hết hàng", số lượng, THÊM VÀO GIỎ, dòng "Ship từ 20.000đ · Miễn phí từ 500.000đ · Có trong <Hộp quà>"). Mục mở rộng: Câu chuyện (mở sẵn), Thông tin nhãn, Giao hàng & đổi trả | Ảnh 4:3 vuốt ngang xem mọi ảnh, chạm để xem cả tấm; tên, giá; mỗi **Quy cách một dòng kèm giá**; số lượng + nút "Thêm vào giỏ" ngay trong trang, **cuộn qua nút thì hiện thanh mua dính đáy** (Quy cách, giá, nút; không hiện khi hết hàng, Tạm ngừng bán hoặc tắt Nhận đơn); 3 dòng luôn hiện: Xuất xứ · Hạn sử dụng · Kiểm hàng khi nhận; mục mở rộng: Câu chuyện (mở sẵn) · Nhãn · Giao hàng; khối "Có trong hộp quà" |
| Hộp quà | Băng tiêu đề xanh than; mỗi hộp là khối ảnh + nội dung đổi bên xen kẽ: thành phần (ảnh nhỏ, số lượng, Quy cách, link), giá, mua lẻ, "tiết kiệm Xđ", tồn kho | Danh sách thẻ ngang; trang chi tiết: ảnh, giá, nút, "Trong hộp có" |
| Giỏ hàng | **Ngăn kéo trượt từ phải**, tự mở khi thêm hàng: các dòng, số lượng, thanh "Mua thêm Xđ để được miễn phí ship", tạm tính, THANH TOÁN | **Trang riêng** (tab Giỏ); thanh dính phía trên thanh tab gồm tạm tính và nút Thanh toán |
| Thanh toán | Trái: 4 mục mở lần lượt (1. Người nhận → 2. Địa chỉ giao → 3. Thanh toán → 4. Xem lại & đặt hàng; mục đã xong có ✓). Phải: cột tóm tắt dính (các dòng, **ô Mã giảm giá**, thanh miễn phí ship, tiền hàng / giảm / phí ship (Vùng giao, cân nặng) / tổng) | **3 bước toàn màn hình** (Người nhận → Địa chỉ + thanh toán + **ô Mã giảm giá** + tổng → Xem lại), thanh tiến độ, ẩn thanh tab, ✕ quay về giỏ, nút "Tiếp" dính đáy chỉ bấm được khi bước hợp lệ |
| Đơn vừa đặt | Như mục 5.5 (cùng bố cục, thêm khoảng trống hai bên) | Như mục 5.5 |

Các quy tắc ở trang thanh toán:

- Ô Phường/Xã chỉ mở sau khi chọn tỉnh.
- Phí ship được tính ngay khi chọn tỉnh.
- Khi áp mã làm đơn mất miễn phí ship, báo rõ cho khách.
- Bước Xem lại có các ô đồng ý ở mục 10.2 và nút "Đặt hàng · <tổng>".
- Khi đã đăng nhập, form tự điền (mục 8).

## 12. Trang admin

Giao diện: theme shadcn/ui mặc định (không theo phong cách C), menu bên trái, thiết kế cho máy tính trước. Các màn **xử lý đơn** (xác nhận COD, nhập Mã vận đơn, xác nhận chuyển khoản) phải dùng được trên điện thoại.

| Nhóm | Màn hình | Ưu tiên |
|---|---|---|
| Tổng quan | **Việc cần xử lý** (đơn COD Chờ xác nhận, Đang chuẩn bị, Cần kiểm tra, Giao dịch chưa khớp, Chờ hoàn tiền; bấm vào thì tới danh sách đã lọc), **cảnh báo sắp hết hàng** (Quy cách đang bán có tồn kho ≤ ngưỡng), **Doanh thu** hôm nay / 7 ngày / 30 ngày | P1 |
| | Biểu đồ doanh thu theo ngày, 10 món bán chạy trong 30 ngày | P2 |
| Đơn hàng | Tab: Chờ xác nhận · Đang chuẩn bị · Đang giao · Cần kiểm tra · Chờ hoàn tiền · Tất cả. Cột: Mã đơn, thời điểm, khách, tỉnh, tổng, hình thức thanh toán, hai trạng thái, cờ. Tìm theo Mã đơn, SĐT, tên, email; lọc theo khoảng ngày | P1 |
| | Chi tiết: đủ thông tin, nút thao tác hợp lệ, nhật ký, giao dịch đã gắn, "Sao chép thông tin giao", sửa người nhận (có cảnh báo khi đổi Vùng giao) | P1 |
| | In phiếu đóng gói | P2 |
| | Giao dịch chưa khớp (gán tay vào đơn) | P1 |
| Sản phẩm | **Form Đặc sản** một trang: thông tin chung, nhãn, ảnh (kéo thả thứ tự, khung cắt 4:5, nén ở trình duyệt, cạnh dài ≤ 2.000px), bảng Quy cách sửa ngay trong trang, SEO, công tắc Đang bán/Ẩn (thiếu trường thì hiện danh sách còn thiếu) | P1 |
| | **Form Hộp quà**: chọn thành phần bằng ô tìm Quy cách; xem trực tiếp giá tính được, giá mua lẻ, số hộp còn bán được; ô "Nổi bật trên trang chủ" | P1 |
| | Danh mục, Địa danh (kéo thả thứ tự; Địa danh có ảnh bìa và giới thiệu) | P1 |
| | Nhật ký tồn kho | P2 |
| Khuyến mãi | Mã giảm giá: tạo, sửa, Bật/Tắt, xem số lượt đã dùng; mã đã dùng thì không xoá được | P1 |
| Khách hàng | Danh sách gom theo email (từ đơn + tài khoản): tên và SĐT gần nhất, có tài khoản không, số đơn, tổng chi tiêu, có đồng ý khuyến mãi không; xem các đơn | P1 |
| | Nút Ẩn danh hoá | P2 |
| Nội dung | Trang chính sách và Giới thiệu (soạn, xuất bản phiên bản) | P2 |
| Cài đặt | Cấu hình cửa hàng (thương hiệu, pháp lý, Nhận đơn) · Phí ship · Thanh toán (tài khoản nhận tiền, Hạn thanh toán) | P1 |
| | Quản lý admin | P2 |

Thứ tự hiển thị: Danh mục và Địa danh theo `thuTu`. Trong một Danh mục, Đặc sản theo `thuTu`, rồi tới mới nhất.

## 13. SEO

- **Metadata**: tiêu đề `<Tên> | <Tên cửa hàng>`; mô tả lấy từ Câu chuyện hoặc giới thiệu của Địa danh, cắt khoảng 160 ký tự; ảnh OG là ảnh đại diện. Có thể ghi đè bằng hai trường SEO.
- **JSON-LD**:
  - Đặc sản: `Product` + `Offer` (1 Quy cách) hoặc `AggregateOffer` (giá thấp nhất và cao nhất); `availability` theo tồn kho; `priceCurrency: VND`; `countryOfOrigin`; `sku` theo Quy cách.
  - Hộp quà: `Product`.
  - Mọi trang: `BreadcrumbList`. Trang chủ: `Organization` + `WebSite`.
  - Không có đánh giá sao.
- **Sitemap** tự sinh: Đặc sản và Hộp quà đang bán, Danh mục, Địa danh, trang chính sách, trang chủ. `robots.txt` chặn các route ở mục 11.1.
- **Ảnh**:
  - Lưu ở Vercel Blob; ở local khi thiếu token thì lưu vào `public/uploads`.
  - `next/image` chỉ dùng **vài `sizes`/`quality` cố định**.
  - Giới hạn Hobby: Blob có 1 GB, 2.000 lượt upload/list, 10 GB băng thông, vượt thì **bị khoá 30 ngày**. Tối ưu ảnh có 5.000 lượt biến đổi/tháng.

## 14. Thương hiệu

- Tên tạm **"Đặc Sản Quê Nhà"**, khẩu hiệu **"Quà quê ba miền, gói trọn trong từng hộp quà"**. Cả hai nằm trong Cấu hình cửa hàng, không viết cứng ở đâu cả. [P2] Chọn tên thật và kiểm tra trùng thương hiệu.
- **Logo** là tên viết bằng Playfair Display. **Favicon** là chữ "Đ" màu vàng đồng trên ô đỏ sơn mài. **Ảnh OG mặc định** tạo bằng `next/og`. Cả ba sinh từ cấu hình. [P2] Logo thật.
- **Design token** (trang bán hàng): `son-mai #5c1a1b` (khung trang: header, footer, thanh tab; favicon, ảnh OG), `navy #14213d` (chữ tiêu đề, nút chính), `gold #d4a84b`, `bronze #b0893a`, `cream #fffdf8`, `cream-deep #f6efe1`. Font qua `next/font` (Playfair Display, Be Vietnam Pro, có bộ ký tự tiếng Việt).
- **Ảnh mẫu** [P1]: một script sinh ảnh giữ chỗ (4:5 cho sản phẩm, 16:9 cho ảnh bìa Địa danh: nền pastel, emoji ở giữa, không chữ), commit vào repo. Được thay bằng ảnh Unsplash hoặc Pexels, ghi nguồn trong `CREDITS.md`. **Không** lấy ảnh của người bán khác.
- **Hướng dẫn chụp ảnh thật** [P2]: tỉ lệ 4:5, cạnh dài ≥ 1.600px, nền trơn sáng hoặc kem, ánh sáng tự nhiên, ít nhất 3 ảnh (chính diện, cận chất liệu, nhãn thật đọc rõ chữ); ảnh riêng của Quy cách chụp đúng bao bì; ảnh bìa Địa danh 16:9, tự chụp hoặc có giấy phép.

## 15. Chế độ phát triển và kiểm thử

### 15.1 Môi trường

| `APP_ENV` | DB | Công cụ dev |
|---|---|---|
| `local` | file SQLite `local.db` | có |
| `preview` (Vercel, mỗi nhánh hoặc PR) | một DB Turso dùng chung cho mọi preview | có |
| `production` | DB Turso riêng | không |

- Không dựa vào `NODE_ENV`.
- Ở production, `/dev/*` trả 404, kiểm tra ở cả middleware lẫn từng route.
- Mọi công cụ dev đều yêu cầu đăng nhập admin.
- Bật Vercel Authentication cho preview (có trên Hobby).
- [P2] Mỗi PR một DB riêng (nhánh Turso).

### 15.2 Công cụ

- **Seed**: `pnpm db:seed`; `pnpm db:reset` (xoá sạch → migrate → seed).
  - Sản phẩm: 11 Đặc sản, 3 Hộp quà, 9 Địa danh, 4 Danh mục, lấy từ dữ liệu bản mẫu. Có sẵn các trường hợp biên: Quy cách hết hàng, sắp hết, có giá gốc.
  - Cấu hình: thông tin pháp lý giả, tài khoản ngân hàng giả, bảng phí ship, Nhận đơn bật, chính sách v1 nội dung mẫu.
  - Mã giảm giá: `TET10` (10%, tối đa 50k), `GIAM30K`, `FREESHIP`, `HETHAN`.
  - Tài khoản: `admin@local.test`; `khach@local.test` có đơn ở mọi trạng thái, gồm một đơn Cần kiểm tra và một Giao dịch chưa khớp.
  - Seed ở preview dùng ảnh tĩnh trong repo, **không upload lên Blob**.
- **Hộp thư dev** `/dev/hop-thu`: email (hiện HTML) và tin Telegram (văn bản) không gửi thật mà lưu vào log. Ở local còn in ra console. Đặt `DEV_SEND_REAL=1` để gửi thật tới địa chỉ và nhóm test.
- **OTP**: mã hiện trong hộp thư dev. Chỉ **local** nhận thêm mã cố định `000000`.
- **Giả lập SePay**: trong chi tiết đơn có các nút nhận đủ / thiếu / thừa / gửi lại giao dịch đã nhận; trang `/dev` có nút "giao dịch không khớp mã đơn nào". Các nút gọi **chính endpoint webhook** với khoá hợp lệ. Test Playwright dùng chung hàm này. [P2] Thử webhook thật qua đường hầm (ngrok…).
- **Tác vụ định kỳ**: trang `/dev` có nút "Chạy ngay" cho từng tác vụ, và nút "Lùi thời điểm đặt 25 giờ" cho một đơn.
- **Thiếu cấu hình tùy chọn**: không có biến Google thì chỉ có OTP; không có token Blob thì ảnh lưu vào `public/uploads`; không có biến Telegram thì chỉ ghi log.

### 15.3 Kiểm thử

- **Vitest**, viết theo TDD:
  - Logic thuần: mọi quy tắc ở mục 4, máy trạng thái (mục 5.3, gồm cả các bước không hợp lệ), đối soát webhook (khớp, thiếu, thừa, trùng, đơn đã huỷ), sinh slug, sinh Mã đơn, Vùng giao.
  - Integration (SQLite trong bộ nhớ): đặt đơn trừ tồn kho (kể cả thành phần Hộp quà); huỷ đơn hoàn tồn kho và hoàn lượt mã; server tính lại khi giá thay đổi; quét đơn quá hạn; Ẩn danh hoá.
- **Playwright**:
  1. COD → admin xác nhận → nhập Mã vận đơn → Đã giao → Đã thanh toán.
  2. VietQR → giả lập nhận đủ tiền → đơn tự sang Đang chuẩn bị.
  3. VietQR quá hạn → chạy tác vụ → Đã huỷ, tồn kho được cộng lại.
  4. Áp mã làm đơn mất miễn phí ship.
  5. Khách tự huỷ.
  6. Nhận đơn tắt thì không đặt được.
  7. Đăng nhập OTP qua hộp thư dev → đơn cũ hiện trong tài khoản.
  8. Giá đổi giữa chừng → về bước Xem lại.

  Luồng 1 và 2 chạy thêm ở kích thước màn hình điện thoại.
- **CI** (GitHub Actions, khi push hoặc mở PR): lint, kiểm tra kiểu, Vitest, Playwright (SQLite, có seed).

## 16. Vận hành và triển khai

- **Nhánh**: `main` là production; mỗi việc làm trên nhánh riêng và mở PR; Vercel tự tạo preview; CI phải xanh mới merge; bật bảo vệ nhánh `main` trên GitHub.
- **Migration**:
  - `drizzle-kit generate`, commit thư mục SQL; không dùng `push` trên preview hay production.
  - Áp migration trong bước build Vercel (`pnpm db:migrate && next build`), với `DATABASE_URL` tách theo môi trường.
  - Script migrate in ra tên DB đích và **từ chối chạy** nếu `APP_ENV=preview` mà URL trỏ vào DB production.
  - Production: GitHub Actions migrate trước rồi gọi deploy hook (Vercel không tự deploy `main`; build production bỏ qua migrate). Migration phải tương thích ngược.
- **Biến môi trường**: `.env.local` (không commit) + `.env.example` (có commit, kèm chú thích). Trên Vercel tách biến cho Preview và Production. Kiểm tra bằng Zod khi khởi động, thiếu biến bắt buộc thì báo lỗi ngay. Biến tùy chọn được phép thiếu và tính năng tương ứng tự tắt.

  | Nhóm | Biến |
  |---|---|
  | Chung | `APP_ENV` |
  | Cơ sở dữ liệu | `DATABASE_URL`, `DATABASE_AUTH_TOKEN` |
  | Đăng nhập | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, tùy chọn `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
  | Email | `RESEND_API_KEY`, `EMAIL_FROM` |
  | Telegram (tùy chọn) | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` |
  | Thanh toán | `SEPAY_WEBHOOK_KEY` |
  | Tác vụ định kỳ | `CRON_SECRET` |
  | Ảnh (tùy chọn) | `BLOB_READ_WRITE_TOKEN` |
  | Theo dõi lỗi (tùy chọn) | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` |
  | Dev (tùy chọn) | `DEV_SEND_REAL`, `GIOI_HAN_TAN_SUAT` |

- **Cron** (Vercel, 1 lần/ngày): `/api/cron/huy-qua-han` (kèm dọn lượt giới hạn tần suất cũ), `/api/cron/an-danh-hoa`. Cả hai yêu cầu `CRON_SECRET`.
- **Log**: log của Vercel (log runtime chỉ giữ 1 giờ trên Hobby) + log JSON có cấu trúc ở webhook, tạo đơn, tác vụ định kỳ, gửi thông báo. Sentry (tùy chọn, bật bằng `SENTRY_DSN`; không gửi dữ liệu cá nhân, token trong URL được che). [P2] Cảnh báo khi webhook lỗi liên tục.
- **Sao lưu**: dựa vào khả năng khôi phục về thời điểm bất kỳ trong 24 giờ của Turso Free (tạo ra DB mới; không khôi phục được DB đã xoá). Bản sao hằng ngày bằng GitHub Actions: xuất SQL, nén, mã hoá AES-256 (repo public), artifact giữ 30 ngày (`docs/trien-khai.md` mục 6).
- **Tên miền**: chưa mua; dùng `*.vercel.app`. Khi có tên miền: tên miền gốc làm chính, `www` chuyển hướng 301 về tên miền gốc.
- **Telegram**: tạo bot bằng @BotFather, thêm vào nhóm "Đơn hàng", lấy `chat_id` qua `getUpdates`. Gửi bằng `sendMessage`, `parse_mode: HTML`, escape dữ liệu người dùng nhập; gặp lỗi 429 thì chờ theo `retry_after`. Không log URL vì có token. Dùng nhóm riêng cho dev/preview.
- **Resend**: gửi từ subdomain `mail.<domain>`, vùng Tokyo, có SPF, DKIM và DMARC `p=none` (cần tên miền thật).

## 17. Việc phải làm trước khi vận hành thật [P2]

1. Nâng Vercel lên gói **Pro** (điều khoản Hobby chỉ cho dùng cá nhân, phi thương mại).
2. Mua tên miền; xác minh tên miền với Resend (thiếu thì chỉ gửi được tới email của chủ tài khoản); cấu hình SPF, DKIM, DMARC.
3. Đăng ký hộ kinh doanh; nộp thông báo website trên online.gov.vn; được xác nhận rồi mới mở Nhận đơn; gắn biểu tượng "Đã thông báo".
4. Soạn nội dung thật cho 8 trang chính sách, xuất bản phiên bản.
5. Bật các mục từng chuyển sang P2 vì cản trở test:
   - ✅ giới hạn tần suất OTP;
   - ✅ chống đơn ảo theo SĐT/IP (kể cả giới hạn số đơn Chờ xác nhận mỗi SĐT, để không ai giữ hết tồn kho bằng đơn COD giả);
   - ✅ giới hạn tần suất tra cứu đơn (theo IP và SĐT) và số email gửi tới một địa chỉ mỗi giờ (10 email/giờ);
   - ✅ Nhận đơn mặc định tắt và chặn bật khi thiếu thông tin pháp lý;
   - ✅ 2FA cho admin.
6. Tài khoản ngân hàng thật + tài khoản SePay thật (cân nhắc gói trả phí nếu vượt 50 giao dịch/tháng); thử quét QR bằng nhiều app.
7. ✅ Sao lưu hằng ngày, ✅ Sentry (cần tạo tài khoản và đặt DSN); cân nhắc gói Turso trả phí (theo dõi việc Supabase mua lại Turso, thông báo 02/10/2026).
8. Ảnh sản phẩm thật, tên và logo thật.
9. Hỏi người làm thuế về thời hạn lưu chứng từ; lưu hồ sơ tự công bố của nhà sản xuất (hoặc tự công bố nếu shop tự đóng gói); tránh thực phẩm bảo vệ sức khoẻ và quảng cáo công dụng chữa bệnh.
10. Các mục [P2] còn lại: ✅ Ẩn danh hoá + tự ẩn danh sau 2 năm, ✅ soạn chính sách trong admin, ✅ hỏi lại đồng ý khi chính sách đổi, ✅ nhật ký tồn kho, ✅ các email phụ (trừ PDF đính kèm).

## 18. Thứ tự gợi ý để code

Mỗi bước là một hoặc vài PR, có test đi kèm.

1. **Khung**: Next.js + TypeScript, Tailwind + shadcn với design token, `next/font`, Drizzle + SQLite, `APP_ENV` + biến môi trường kiểm tra bằng Zod, CI (lint, kiểm tra kiểu, Vitest), khung seed.
2. **Tính tiền (TDD)**: các hàm thuần ở mục 4, bảng tỉnh → Miền, dữ liệu địa chỉ 2 cấp.
3. **Danh mục hàng (chỉ đọc)**: schema mục 3.1, seed sản phẩm + ảnh giữ chỗ, các trang bán hàng ở mục 11 (máy tính C + điện thoại M2), trang chính sách đọc từ phiên bản v1.
4. **Giỏ hàng + đặt đơn COD**: giỏ ở trình duyệt, trang thanh toán, tính lại ở server, Bản ghi đồng ý, transaction tạo đơn, trang đơn, hộp thư dev + email xác nhận (React Email), "In / Lưu PDF", Nhận đơn.
5. **Admin cơ bản**: Better Auth (OTP, vai trò admin, seed admin), danh sách và chi tiết đơn với máy trạng thái (COD), huỷ, nhật ký, sửa người nhận, sao chép thông tin giao, CRUD sản phẩm, Cấu hình cửa hàng, Phí ship. Playwright luồng 1, 5, 6.
6. **VietQR + SePay**: sinh QR + `/api/qr`, webhook + đối soát + Giao dịch chưa khớp, giả lập, quét quá hạn + cron, Telegram. Playwright luồng 2, 3.
7. **Mã giảm giá**: kiểm tra + áp mã ở trang thanh toán, admin. Playwright luồng 4, 8.
8. **Tài khoản khách**: đăng nhập OTP/Google cho khách, đồng ý ở lần đầu, lịch sử đơn, Sổ địa chỉ, tự điền, xoá tài khoản. Playwright luồng 7.
9. **SEO và thương hiệu**: metadata, JSON-LD, sitemap/robots, chuyển hướng slug cũ, ảnh OG, favicon, trang Ẩn "Tạm ngừng bán".
10. **Hoàn thiện admin**: Tổng quan, Khách hàng, cảnh báo sắp hết hàng; deploy preview + production trên Vercel/Turso; Playwright trong CI.
11. **P2**: theo mục 17.

## 19. Còn mở hoặc chưa kiểm chứng

- Thư viện sinh chuỗi VietQR và cách sinh ảnh QR ở server: chọn khi code, phải thử với app ngân hàng thật.
- Danh sách fair use của Vercel (trang render bằng JS); giới hạn của "Schedules" (tính năng thay Cron) trên Hobby; điều khoản dùng thương mại và giới hạn branching của Turso Free.
- Thời hạn lưu chứng từ kế toán của hộ kinh doanh.
- Giới hạn tần suất của deeplink VietQR (tài liệu ghi 5/phút, điều khoản ghi 10/phút); chưa thử trên điện thoại.
- Danh sách mã BIN ngân hàng trong Cài đặt → Thanh toán (`src/lib/quan-tri/ngan-hang.ts`): đối chiếu lại với danh sách của NAPAS/VietQR.
- Mẫu link tra cứu vận đơn của Viettel Post và J&T (`src/lib/don-hang/may-trang-thai.ts`): kiểm chứng trên trang của hãng.
- Danh sách IP gửi webhook của SePay (developer.sepay.vn/vi/dia-chi-ip) nếu muốn chặn theo IP; hiện chỉ xác thực bằng API Key.
