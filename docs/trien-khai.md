# Triển khai lên Vercel + Turso

Làm theo thứ tự. Mục 15.1 và 16 của [đặc tả](dac-ta-mvp.md) là căn cứ; tài liệu này là các bước bấm cụ thể.

| Môi trường | Nhánh | DB Turso | `APP_ENV` |
|---|---|---|---|
| Preview | mọi nhánh / PR | `webdacsan-preview` (dùng chung) | `preview` |
| Production | `main` | `webdacsan-prod` (tên **phải có đoạn `-prod`**) | `production` |

Script `db:*` và bước build từ chối chạy nếu `APP_ENV` lệch với tên DB (`src/db/migrate-guard.ts`).

## 1. GitHub

1. Tạo repo riêng tư trên GitHub, rồi đẩy code lên:
   ```bash
   git remote add origin git@github.com:<tài-khoản>/webdacsan.git
   git push -u origin main feat/khung-du-an
   ```
2. Mở PR từ nhánh làm việc vào `main`. CI (`.github/workflows/ci.yml`) tự chạy: lint, kiểm tra kiểu, Vitest, build, Playwright.
3. Settings → Branches → thêm quy tắc cho `main`: bắt buộc qua PR, bắt buộc check `kiem-tra` xanh.

## 2. Turso

Cài CLI: xem https://docs.turso.tech/cli/installation (Windows: chạy trong WSL), rồi `turso auth login`.

```bash
turso db create webdacsan-preview --location <vùng gần VN, vd. aws-ap-northeast-1>
turso db create webdacsan-prod    --location <cùng vùng>
turso db show webdacsan-preview --url      # → DATABASE_URL của preview
turso db tokens create webdacsan-preview   # → DATABASE_AUTH_TOKEN của preview
# lặp lại cho webdacsan-prod
```

Tạo dữ liệu mẫu cho DB preview (một lần, chạy từ máy mình):

```bash
APP_ENV=preview DATABASE_URL=libsql://webdacsan-preview-... DATABASE_AUTH_TOKEN=... pnpm db:reset
```

DB production **không seed**. Sau lần deploy production đầu tiên (bảng đã được tạo trong bước build):

```bash
APP_ENV=production DATABASE_URL=libsql://webdacsan-prod-... DATABASE_AUTH_TOKEN=... pnpm admin:tao <email-admin-thật>
```

Lệnh này kiểm tra biến môi trường như production, nên cần đặt đủ các biến bắt buộc của production (bảng ở mục 3), không chỉ ba biến trên. Nó tạo luôn Cấu hình cửa hàng ban đầu với **Nhận đơn tắt**.

Sau đó:

1. Đăng nhập `/admin` (mã qua email). Production bắt buộc **bật xác minh 2 bước**: cài app xác thực (Google Authenticator…), quét mã QR, lưu 10 mã dự phòng.
2. Điền đủ Cài đặt (pháp lý, tài khoản nhận tiền, phí ship).
3. Nhận đơn chỉ bật được khi đủ thông tin pháp lý **và** có link "Đã thông báo Bộ Công Thương" (mục 17 của đặc tả).

Mất điện thoại và hết mã dự phòng: chạy lại lệnh `admin:tao` với email đó để gỡ xác minh 2 bước, rồi đăng nhập và cài lại.

## 3. Vercel

1. New Project → Import repo GitHub. Framework: Next.js. Build command để mặc định (`pnpm build` = áp migration rồi `next build`).
2. Settings → Environment Variables. Tách cột **Preview** và **Production**:

   | Biến | Preview | Production |
   |---|---|---|
   | `APP_ENV` | `preview` | `production` |
   | `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | DB preview | DB prod |
   | `APP_URL` | để trống (tự lấy URL theo nhánh của Vercel) | để trống khi dùng `*.vercel.app`; đặt `https://<tên miền>` khi có tên miền |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32` | khoá **khác** preview |
   | `SEPAY_WEBHOOK_KEY` | chuỗi bất kỳ (nút giả lập dùng) | khoá đặt trong webhook SePay |
   | `CRON_SECRET` | chuỗi bất kỳ | `openssl rand -hex 32` |
   | `RESEND_API_KEY`, `EMAIL_FROM` | để trống (email vào `/dev/hop-thu`) | bắt buộc |
   | `BLOB_READ_WRITE_TOKEN` | tự có khi nối Blob store | tự có khi nối Blob store |
   | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | nhóm test (tùy chọn) | nhóm "Đơn hàng" (tùy chọn) |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | tùy chọn | tùy chọn |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1` | `1` |

   `ENABLE_EXPERIMENTAL_COREPACK=1` để Vercel dùng đúng pnpm trong trường `packageManager` của `package.json`.
3. Storage → Create Blob store → nối vào project (cả Preview và Production).
4. Settings → Deployment Protection → bật **Vercel Authentication** cho Preview (mục 15.1).
5. Cron: `vercel.json` đã khai báo `/api/cron/huy-qua-han` lúc 20:00 UTC (03:00 giờ VN). Vercel tự gửi `Authorization: Bearer $CRON_SECRET`; cron chỉ chạy ở Production.

Thiếu biến bắt buộc thì build hoặc lần chạy đầu báo lỗi ngay, ghi rõ tên biến (`src/lib/env.ts`).

## 4. SePay (khi có tài khoản ngân hàng thật)

Webhook URL: `https://<tên miền>/api/webhook/sepay`, kiểu xác thực "API Key", khoá = `SEPAY_WEBHOOK_KEY` của Production.

## 5. Kiểm tra sau khi deploy

- Preview: mở URL preview (phải đăng nhập Vercel), đăng nhập `admin@local.test` bằng OTP xem ở `/dev/hop-thu`, chạy thử luồng COD và VietQR + nút giả lập SePay.
- Production: `/dev` trả 404; `/robots.txt` cho phép index và có sitemap; `/sitemap.xml` dùng đúng tên miền; ảnh OG (`/opengraph-image`) hiện chữ tiếng Việt đúng font.
- Xem log: Vercel → Logs (log runtime chỉ giữ 1 giờ trên Hobby).

## Lưu ý

- Hobby chỉ cho dùng cá nhân, phi thương mại. Bán thật thì lên Pro (mục 17).
- Khôi phục DB: Turso Free cho khôi phục về thời điểm bất kỳ trong 24 giờ (tạo DB mới).
