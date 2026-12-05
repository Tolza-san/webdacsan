import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { fail, run } from "./lib";

/**
 * Lấy mã OTP đăng nhập mới nhất trên **preview** (preview không gửi email thật, mã nằm ở hộp thư dev
 * trong DB preview): `pnpm otp:preview [email]`.
 * Đọc kết nối từ `.env.preview.local` (không commit). Chỉ đọc, không đổi gì. Từ chối DB production.
 */

const FILE_ENV = path.join(process.cwd(), ".env.preview.local");
const HIEU_LUC_PHUT = 10; // khớp expiresIn của emailOTP trong src/lib/auth.ts

function docEnv(file: string): Record<string, string> {
  if (!fs.existsSync(file)) fail(`Không có ${path.basename(file)}. Tạo file này với DATABASE_URL và DATABASE_AUTH_TOKEN của DB preview.`);
  const ra: Record<string, string> = {};
  for (const dong of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = dong.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) ra[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return ra;
}

void run(async () => {
  const email = process.argv[2]?.trim().toLowerCase();
  const env = docEnv(FILE_ENV);
  const url = env.DATABASE_URL;
  if (!url || !env.DATABASE_AUTH_TOKEN) fail("Thiếu DATABASE_URL hoặc DATABASE_AUTH_TOKEN trong .env.preview.local.");
  // Production gửi email thật và không lưu mã; chặn luôn cho chắc (giống chốt chặn migrate).
  if (/-prod/i.test(url!)) fail("DATABASE_URL trỏ vào DB production: lệnh này chỉ dành cho preview.");

  const db = createClient({ url: url!, authToken: env.DATABASE_AUTH_TOKEN });
  const kq = await db.execute({
    sql: `select nguoi_nhan, tao_luc, noi_dung_text from log_thong_bao
          where su_kien = 'otp' ${email ? "and lower(nguoi_nhan) = ?" : ""}
          order by id desc limit 1`,
    args: email ? [email] : [],
  });
  const dong = kq.rows[0];
  if (!dong) fail(email ? `Chưa có mã nào gửi tới ${email}.` : "Chưa có mã OTP nào trên preview.");

  const ma = String(dong!.noi_dung_text ?? "").match(/\b\d{6}\b/)?.[0];
  if (!ma) fail("Thư mới nhất không lưu mã (preview đang gửi email thật? xem hộp thư email).");
  const taoLuc = new Date(Number(dong!.tao_luc) * 1000);
  const conGiay = Math.round((taoLuc.getTime() + HIEU_LUC_PHUT * 60_000 - Date.now()) / 1000);

  console.log(`Email : ${dong!.nguoi_nhan}`);
  console.log(`Mã    : ${ma}`);
  console.log(`Tạo   : ${taoLuc.toLocaleTimeString("vi-VN")}`);
  console.log(
    conGiay > 0
      ? `Còn   : ${Math.floor(conGiay / 60)} phút ${conGiay % 60} giây (nhập sai 5 lần thì mã bị huỷ)`
      : "Còn   : ĐÃ HẾT HẠN, bấm \"Gửi lại mã\" rồi chạy lại lệnh này",
  );
});
