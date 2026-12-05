# Đặc Sản Quê Nhà

Web bán đặc sản Việt Nam khô/đóng gói của một cửa hàng duy nhất. Dự án cá nhân để học, làm sát thực tế.

- Đặc tả: [docs/dac-ta-mvp.md](docs/dac-ta-mvp.md). Thứ tự code ở mục 18.
- Thuật ngữ: [GLOSSARY.md](GLOSSARY.md). Đặt tên trong code theo đúng thuật ngữ này.

## Chạy trên máy

Cần Node 24 và pnpm.

```bash
pnpm install
cp .env.example .env.local   # mặc định dùng file SQLite local.db
pnpm db:reset                # tạo bảng + dữ liệu mẫu
pnpm dev                     # http://localhost:3000
```

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm dev` | chạy server phát triển |
| `pnpm build` | áp migration vào DB của môi trường hiện tại, rồi build |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | kiểm tra như CI |
| `pnpm db:generate` | sinh migration từ `src/db/schema.ts` (commit thư mục `drizzle/`) |
| `pnpm db:migrate` | áp migration |
| `pnpm db:seed` | thêm dữ liệu mẫu: cấu hình, 20 đặc sản, 4 hộp quà, chính sách v1 (không chạy ở production) |
| `pnpm db:reset` | xoá sạch → migrate → seed (không chạy ở production) |
| `pnpm db:studio` | xem DB bằng Drizzle Studio |
| `pnpm admin:tao <email>` | cấp quyền admin cho một email (chạy được cả ở production để tạo admin đầu tiên) |
| `pnpm data:dia-gioi` | tải lại danh mục 34 tỉnh / phường-xã từ NSO vào `src/data/dia-gioi.json` (commit tệp này) |
| `pnpm data:anh-mau` | sinh lại ảnh giữ chỗ SVG trong `public/anh-mau/` từ dữ liệu mẫu (commit thư mục này) |

Các lệnh `db:*` in ra DB đích trước khi chạy, và từ chối nếu `APP_ENV` lệch với DB. Ví dụ: preview mà trỏ vào DB có đoạn `-prod` trong tên.

## Môi trường

`APP_ENV` = `local` | `preview` | `production`. Biến môi trường được kiểm tra bằng Zod khi khởi động (`src/lib/env.ts`). Danh sách đầy đủ ở mục 16 của đặc tả.

## Dữ liệu mẫu để test

`src/db/seed/du-lieu-mau.ts` cố ý có sẵn các trường hợp biên (danh sách ở đầu tệp): đặc sản Ẩn (`/dac-san/mac-khen-tay-bac`), quy cách hết hàng, đặc sản hết hàng toàn bộ (`/dac-san/mam-tom-chua-hue`), hàng "Chỉ còn N", giá gốc gạch ngang, hộp quà Ẩn (`/hop-qua/hop-qua-da-lat`), hộp quà chỉ còn 2.

Tài khoản mẫu (đăng nhập OTP, ở local mã là `000000`):

- `admin@local.test`: admin.
- `khach@local.test` (`src/db/seed/don-mau.ts`): có 10 đơn ở mọi trạng thái. Gồm:
  - COD chờ xác nhận, VietQR chờ thanh toán, đang chuẩn bị, đang giao;
  - đã giao và đã thanh toán (một đơn thanh toán hôm nay nên Tổng quan có Doanh thu);
  - khách tự huỷ, chờ hoàn tiền, đã hoàn tiền;
  - một đơn VietQR Cần kiểm tra do chuyển thiếu tiền.

  Ngoài ra có một Giao dịch chưa khớp ở `/admin/giao-dich`. Đơn mẫu không trừ tồn kho. Nếu đã có đơn của email này thì seed bỏ qua; muốn tạo lại thì chạy `pnpm db:reset`.
- Đơn VietQR chờ thanh toán và đơn Cần kiểm tra có Hạn thanh toán là 24 giờ kể từ lúc seed. Qua hạn, hệ thống sẽ tự huỷ như đơn thật.

Trang đọc dữ liệu qua `use cache`. Sau khi sửa DB bằng tay (ví dụ `pnpm db:studio`): ở `pnpm dev`, bấm Ctrl+Shift+R (tải lại cứng, bỏ qua cache server); với `pnpm build && pnpm start` thì phải build lại. Từ bước 5, admin sửa sẽ tự làm mới cache.

## Thử luồng đặt đơn COD (bước 4)

1. `pnpm db:reset` rồi `pnpm dev`.
2. Thêm hàng vào giỏ (máy tính: ngăn kéo tự mở; điện thoại: tab Giỏ) → Thanh toán → điền người nhận, chọn tỉnh (phí ship tính ngay), Phường/Xã, tick 2 ô đồng ý → Đặt hàng.
3. Bạn được chuyển tới `/don-hang/<token>`; "In / Lưu PDF" mở bản hợp đồng.
4. Email xác nhận và tin Telegram không gửi thật mà nằm ở **`/dev/hop-thu`** (và in ra console). Đặt `DEV_SEND_REAL=1` + `RESEND_API_KEY`/`EMAIL_FROM` (+ biến Telegram) để gửi thật.
5. `/tra-cuu-don`: nhập Mã đơn + SĐT để mở lại trang đơn.
6. Thử "giá đổi giữa chừng": ở bước Xem lại, sửa `gia_ban` của món trong giỏ bằng `pnpm db:studio`, rồi bấm Đặt hàng → đơn không được tạo, form báo cụ thể giá cũ/mới.
7. Thử tắt Nhận đơn (`nhan_don` = 0 trong `pnpm db:studio`, rồi Ctrl+Shift+R): nút mua thành "Sắp mở bán", `/thanh-toan` bị chặn.

## Trang quản trị (bước 5)

- Đăng nhập: `/admin/dang-nhap`, email `admin@local.test` (có sẵn sau `pnpm db:reset`). Ở **local** mã OTP luôn là `000000`; mã cũng hiện trong `/dev/hop-thu`.
- Ở **preview**, mã OTP không cố định (chỉ local mới là `000000`). Sau khi bấm "Gửi mã", chạy `pnpm otp:preview [email]` trên máy để đọc mã mới nhất từ DB preview (cần file `.env.preview.local` có `DATABASE_URL`/`DATABASE_AUTH_TOKEN` của DB preview; lệnh chỉ đọc, từ chối DB production). Hoặc đặt `DEV_SEND_REAL=1` cùng `RESEND_API_KEY`/`EMAIL_FROM` để nhận mã qua email thật.
- Đơn hàng: `/admin/don-hang` (tab, tìm kiếm, lọc ngày) → chi tiết đơn: chỉ hiện các thao tác hợp lệ (Xác nhận → Giao cho hãng vận chuyển → Đã giao; Huỷ có lý do; Đã hoàn tiền), nhật ký, "Sao chép thông tin giao", sửa người nhận (cảnh báo khi đổi Vùng giao).
- Khách tự huỷ: trên trang đơn, khi đơn còn Chờ xác nhận và chưa thanh toán. Tồn kho được cộng lại; email + Telegram nằm trong `/dev/hop-thu`.

## VietQR + SePay (bước 6)

**Thử ở local (không cần SePay thật):**

1. `pnpm db:reset` (seed có tài khoản ngân hàng giả), đặt `SEPAY_WEBHOOK_KEY` trong `.env.local` (mặc định `khoa-webhook-dev`), `pnpm dev`.
2. Đặt đơn, chọn **Chuyển khoản VietQR** → trang đơn hiện QR (`/api/qr/<token>.png`), hạn thanh toán, nút Chép.
3. Vào admin → chi tiết đơn → thẻ **Giả lập SePay**: "Nhận đủ" → đơn tự sang Đang chuẩn bị + Đã thanh toán; "Nhận thiếu"/"Nhận thừa"/"Gửi lại" để thử Cần kiểm tra và chống trùng. Các nút gọi đúng endpoint webhook thật với khoá hợp lệ.
4. `/dev`: giao dịch không khớp mã đơn nào (→ `/admin/giao-dich` để gán tay), "Chạy ngay" quét đơn quá hạn, "Lùi thời điểm đặt 25 giờ" cho một đơn rồi mở lại trang đơn → đơn tự huỷ, tồn kho được cộng lại.
5. Thông báo (email "Đã nhận thanh toán", Telegram ✅ ⚠️ ❓) nằm trong `/dev/hop-thu`.

**Khi nối SePay thật [P2]:** tạo webhook trỏ tới `https://<tên miền>/api/webhook/sepay`, kiểu xác thực **API Key** = `SEPAY_WEBHOOK_KEY`, bật "Tự động gửi lại khi server trả lỗi". Trong "Cấu trúc mã thanh toán" đặt tiền tố `DS`, hậu tố 6 ký tự, loại "Số và chữ". Quét thử QR bằng nhiều app ngân hàng. Cron `/api/cron/huy-qua-han` chạy hằng ngày (vercel.json) với `CRON_SECRET`.

## Mã giảm giá (bước 7)

- Seed có sẵn: `TET10` (10%, tối đa 50.000đ), `GIAM30K` (30.000đ, đơn từ 300.000đ), `FREESHIP` (miễn phí ship), `HETHAN` (đã hết hạn).
- Trang thanh toán: ô Mã giảm giá ở cột tóm tắt (máy tính) hoặc bước 2 (điện thoại). Lỗi nêu lý do cụ thể; khi áp mã làm đơn mất miễn phí ship, form báo rõ phí ship mới.
- Thử "mất miễn phí ship": giỏ khoảng 520.000đ + mã `GIAM30K` → tiền hàng sau giảm dưới 500.000đ.
- Lượt dùng tăng khi đặt (trong cùng transaction, không vượt tổng lượt), hoàn lại khi đơn bị huỷ.
- Admin: `/admin/ma-giam-gia` (tạo, sửa, Bật/Tắt, xem lượt đã dùng; mã đã dùng thì không xoá được).

## Tài khoản khách (bước 8)

- `/tai-khoan` → chưa đăng nhập thì sang `/tai-khoan/dang-nhap` (OTP qua email; ở local mã là `000000`, mã cũng nằm trong `/dev/hop-thu`). Đăng nhập cũng là đăng ký.
- Lần đầu đăng nhập: trang đồng ý (điều khoản + bảo mật bắt buộc, khuyến mãi tùy chọn) → ghi Bản ghi đồng ý.
- Đơn hàng: mọi đơn có cùng email, kể cả đơn đặt trước khi có tài khoản. Sổ địa chỉ (một mặc định), Hồ sơ (họ tên, SĐT), Xoá tài khoản (xác nhận bằng mã; đơn cũ giữ lại, tách khỏi tài khoản).
- Thanh toán khi đã đăng nhập: email khoá theo tài khoản, tên/SĐT tự điền, chọn địa chỉ từ sổ hoặc nhập mới kèm "Lưu vào sổ địa chỉ".
- Google: đặt `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` (redirect URI `<APP_URL>/api/auth/callback/google`); thiếu thì chỉ có OTP.

## SEO và thương hiệu (bước 9)

- `sitemap.xml` tự sinh (chỉ món đang bán, Danh mục/Địa danh đang hiện, trang chính sách); `robots.txt` chặn giỏ, thanh toán, đơn, tài khoản, admin, dev, API — và chặn toàn bộ khi `APP_ENV` không phải production.
- Slug cũ chuyển hướng **301** sang slug mới, xử lý trong `src/proxy.ts` trước khi render (bảng chuyển hướng làm mới mỗi 60 giây ở production, 5 giây ở nơi khác). Thử: đổi slug một Đặc sản trong admin, chờ vài giây, mở slug cũ.
- JSON-LD (Product/Offer, BreadcrumbList, Organization, WebSite), ảnh OG sinh bằng `next/og`, favicon chữ "Đ".

## Tổng quan, Khách hàng và triển khai (bước 10)

- `/admin` (Tổng quan): Việc cần xử lý (bấm vào ra danh sách đã lọc), Doanh thu hôm nay / 7 ngày / 30 ngày (đơn Đã thanh toán, theo ngày thanh toán, giờ VN), Quy cách sắp hết hàng (tồn kho ≤ ngưỡng trong Cài đặt).
- `/admin/khach-hang`: khách gom theo email từ đơn và tài khoản; tìm theo email, tên, SĐT; "Xem các đơn" mở danh sách đơn đã lọc.
- Triển khai lên Vercel + Turso: xem [docs/trien-khai.md](docs/trien-khai.md). Trên Vercel không cần đặt `APP_URL`: preview tự dùng URL theo nhánh, production dùng tên miền production của dự án.

## Chống lạm dụng (bước 11, đợt A)

Giới hạn tần suất **chỉ bật ở production**. Muốn thử ở local, thêm `GIOI_HAN_TAN_SUAT=bat` vào `.env.local` rồi khởi động lại `pnpm dev`:

| Hành động | Giới hạn |
|---|---|
| Gửi OTP | mỗi email 3 mã/15 phút và 1 mã/60 giây; mỗi IP 10 mã/giờ |
| Đặt đơn | mỗi SĐT tối đa 3 đơn Chờ xác nhận và 2 đơn VietQR chưa trả; mỗi IP 5 đơn/giờ |
| Tra cứu đơn | mỗi SĐT 5 lần, mỗi IP 10 lần trong 15 phút |
| Email gửi thật | mỗi địa chỉ 10 email/giờ |

Thử nhanh: ở `/tai-khoan/dang-nhap` gửi mã, bấm "Đổi email" rồi gửi lại ngay → báo phải chờ; nút "Gửi lại mã" luôn đếm ngược 60 giây. Đặt 4 đơn COD cùng một SĐT → đơn thứ 4 bị chặn ở bước Xem lại. Lượt đếm nằm ở bảng `luot_tan_suat` (xoá bảng này trong `pnpm db:studio` để thử lại).

## Khoá trước khi mở bán, xác minh 2 bước (bước 11, đợt B)

- **Nhận đơn**: không bật được khi thiếu thông tin pháp lý (Cài đặt → Cửa hàng); ở production còn cần link "Đã thông báo Bộ Công Thương". DB production do `pnpm admin:tao` tạo cấu hình với Nhận đơn tắt. Sửa thông tin ĐKKD sau khi đã có link thông báo thì hiện nhắc sửa thông báo trong 20 ngày làm việc.
- **Xác minh 2 bước (TOTP)**: production bắt buộc với admin; local/preview tùy chọn. Thử ở local: Cài đặt → Bảo mật → Bắt đầu cài đặt → quét QR bằng app xác thực (hoặc nhập khoá thủ công) → nhập mã → lưu 10 mã dự phòng. Đăng xuất rồi đăng nhập lại: sau mã `000000` sẽ tới `/admin/xac-minh`. Tắt lại ở Cài đặt → Bảo mật (cần mã hiện tại).
- **Quản trị viên**: Cài đặt → Quản trị viên để thêm/gỡ theo email.

## Dữ liệu cá nhân (bước 11, đợt C)

- **Chính sách** (`/admin/chinh-sach`): soạn Markdown, xem trước, "Xuất bản" tạo phiên bản mới có hiệu lực ngay, không sửa được nữa. Xuất bản Điều khoản hoặc Bảo mật thì khách có tài khoản bị hỏi đồng ý lại ở lần mở `/tai-khoan` kế tiếp.
- **Ẩn danh hoá** (Khách hàng → "Ẩn danh hoá", gõ lại email): xoá tài khoản + Sổ địa chỉ; đơn đã kết thúc thay tên/SĐT/email/địa chỉ bằng "Đã ẩn danh"; đơn chưa kết thúc hiện nhãn "Chờ ẩn danh" và được ẩn danh bởi cron `/api/cron/an-danh-hoa` khi kết thúc. Cron này cũng tự ẩn danh đơn kết thúc quá 2 năm.
  - Thử cron ở local: `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/an-danh-hoa`.
- **Khuyến mãi**: khách bật/tắt ở `/tai-khoan/ho-so`; mỗi lần đổi ghi một Bản ghi đồng ý.

## Tồn kho và email phụ (bước 11, đợt D)

- **Tồn kho** (`/admin/ton-kho`): điều chỉnh có lý do (nhập hàng, kiểm kê, hỏng/mất) và xem Nhật ký tồn kho; đặt/huỷ/khôi phục đơn cũng ghi nhật ký. Form Đặc sản không còn sửa tồn kho của Quy cách đã có (bấm "Điều chỉnh" để sang trang Tồn kho).
- **Email phụ**: chuyển đơn sang Đã giao hoặc ghi nhận Đã hoàn tiền → email cho khách (xem ở `/dev/hop-thu`). Email tổng kết cuối ngày cho admin gửi cùng cron `/api/cron/huy-qua-han`; thử ở local: `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/huy-qua-han` rồi xem hộp thư dev (gọi lại không gửi thêm).

## Vận hành (bước 11, đợt E)

- **Sao lưu**: `pnpm db:sao-luu file.sql` xuất DB ra SQL (chỉ đọc). GitHub Actions sao lưu production hằng ngày, mã hoá trước khi lưu artifact. Khôi phục: `docs/trien-khai.md` mục 6.
- **Triển khai production**: merge vào `main` → GitHub Actions migrate DB production → gọi Deploy Hook của Vercel (Vercel không tự deploy `main`). Cần đặt secrets: `docs/trien-khai.md` mục 6.
- **Sentry** (tùy chọn): đặt `SENTRY_DSN` và `NEXT_PUBLIC_SENTRY_DSN`; xem `docs/trien-khai.md` mục 7.
