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
| `pnpm db:seed` | thêm dữ liệu mẫu (không chạy ở production) |
| `pnpm db:reset` | xoá sạch → migrate → seed (không chạy ở production) |
| `pnpm db:studio` | xem DB bằng Drizzle Studio |
| `pnpm data:dia-gioi` | tải lại danh mục 34 tỉnh / phường-xã từ NSO vào `src/data/dia-gioi.json` (commit tệp này) |

Các lệnh `db:*` in ra DB đích trước khi chạy, và từ chối nếu `APP_ENV` lệch với DB. Ví dụ: preview mà trỏ vào DB có đoạn `-prod` trong tên.

## Môi trường

`APP_ENV` = `local` | `preview` | `production`. Biến môi trường được kiểm tra bằng Zod khi khởi động (`src/lib/env.ts`). Danh sách đầy đủ ở mục 16 của đặc tả.
