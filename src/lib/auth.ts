import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db";
import { account, cauHinhCuaHang, logThongBao, session, user, verification } from "@/db/schema";
import { cacNguonTinCay, getEnv, googleBat, guiThat } from "@/lib/env";
import { emailOtp } from "@/lib/thong-bao/email/otp";
import { tuyChonSinhOtp } from "@/lib/otp-dev";
import { guiEmailResend } from "@/lib/thong-bao/kenh";

/**
 * Đăng nhập (mục 8): OTP qua email, phiên nhớ 30 ngày, vai trò khach | admin.
 * Google chỉ bật khi có GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET.
 */

const KHOA_DEV = "khoa-dev-chi-dung-o-may-local-khong-dung-o-production";

async function guiOtp(email: string, otp: string) {
  const env = getEnv();
  const db = getDb();
  const [ch] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
  const thu = await emailOtp(
    {
      ten: ch?.tenCuaHang ?? "Cửa hàng",
      khauHieu: ch?.khauHieu ?? "",
      phapLy: {
        tenChuThe: ch?.phapLyTenChuThe ?? "",
        diaChi: ch?.phapLyDiaChi ?? "",
        mst: ch?.phapLyMst ?? "",
        sdt: ch?.phapLySdt ?? "",
        email: ch?.phapLyEmail ?? "",
      },
    },
    otp,
  );
  const that = guiThat(env) && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
  // Hộp thư dev: lưu cả mã (ngoài production). Khi gửi thật không lưu nội dung (có mã).
  const [log] = await db
    .insert(logThongBao)
    .values({
      suKien: "otp",
      kenh: "email",
      nguoiNhan: email,
      trangThai: "da_luu",
      tieuDe: that ? "Mã đăng nhập" : thu.tieuDe,
      noiDung: that ? "(không lưu nội dung khi gửi thật)" : thu.html,
      noiDungText: that ? null : thu.text,
    })
    .returning({ id: logThongBao.id });
  if (!that) {
    if (env.APP_ENV === "local") console.info(`[hộp thư dev] OTP → ${email}: ${otp}`);
    return;
  }
  try {
    await guiEmailResend(env, { den: email, ...thu });
    await db.update(logThongBao).set({ trangThai: "da_gui" }).where(eq(logThongBao.id, log.id));
  } catch (e) {
    await db.update(logThongBao).set({ trangThai: "loi", loi: String(e).slice(0, 200) }).where(eq(logThongBao.id, log.id));
  }
}

function taoAuth() {
  const env = getEnv();
  return betterAuth({
    baseURL: env.APP_URL,
    trustedOrigins: cacNguonTinCay(env.APP_URL, process.env),
    secret: env.BETTER_AUTH_SECRET ?? KHOA_DEV,
    database: drizzleAdapter(getDb(), { provider: "sqlite", schema: { user, session, account, verification } }),
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    user: {
      additionalFields: {
        vaiTro: { type: "string", defaultValue: "khach", input: false },
        hoTen: { type: "string", required: false, input: false },
        sdt: { type: "string", required: false, input: false },
        nhanKhuyenMai: { type: "boolean", defaultValue: false, input: false },
      },
    },
    ...(googleBat(env)
      ? { socialProviders: { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! } } }
      : {}),
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        // Chỉ ở local: mã luôn là 000000 để test nhanh (mã vẫn hiện trong hộp thư dev).
        ...tuyChonSinhOtp(env.APP_ENV),
        // Gửi sau khi phản hồi (không lộ qua thời gian phản hồi). Dùng after() để Vercel chờ việc gửi
        // xong rồi mới dừng hàm; `void promise` thì hàm có thể bị dừng trước khi thư được lưu/gửi.
        sendVerificationOTP: async ({ email, otp }) => {
          after(() => guiOtp(email, otp).catch((e) => console.error(JSON.stringify({ su_kien: "otp_loi", loi: String(e) }))));
        },
      }),
      nextCookies(), // phải đứng cuối
    ],
  });
}

let banAuth: ReturnType<typeof taoAuth> | undefined;
export function getAuth() {
  banAuth ??= taoAuth();
  return banAuth;
}
