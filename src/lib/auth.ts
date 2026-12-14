import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db";
import { account, cauHinhCuaHang, logThongBao, session, user, verification } from "@/db/schema";
import { cacNguonTinCay, getEnv, googleBat, guiThat } from "@/lib/env";
import { dinhDangCho, gioiHanBat, LUAT, thuLuot } from "@/lib/gioi-han/tan-suat";
import { vuotGioiHanEmail } from "@/lib/gioi-han/email";
import { ipTinCay } from "@/lib/tai-khoan/duong-dan";
import { emailOtp } from "@/lib/thong-bao/email/otp";
import { tuyChonSinhOtp } from "@/lib/otp-dev";
import { guiEmailResend } from "@/lib/thong-bao/kenh";

/**
 * Đăng nhập (mục 8): OTP qua email, phiên nhớ 30 ngày, vai trò khach | admin.
 * Google chỉ bật khi có GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET.
 */

const KHOA_DEV = "khoa-dev-chi-dung-o-may-local-khong-dung-o-production";

/** Khoá bí mật của ứng dụng (ký phiên; mã hoá khoá TOTP của xác minh 2 bước). */
export function khoaBiMat(): string {
  return getEnv().BETTER_AUTH_SECRET ?? KHOA_DEV;
}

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
  const vuot = that && gioiHanBat(env) && (await vuotGioiHanEmail(db, email, new Date()));
  // Hộp thư dev: lưu cả mã (ngoài production). Khi gửi thật không lưu nội dung (có mã).
  const [log] = await db
    .insert(logThongBao)
    .values({
      suKien: "otp",
      kenh: "email",
      nguoiNhan: email,
      trangThai: vuot ? "loi" : "da_luu",
      loi: vuot ? "Vượt giới hạn email mỗi giờ" : null,
      tieuDe: that ? "Mã đăng nhập" : thu.tieuDe,
      noiDung: that ? "(không lưu nội dung khi gửi thật)" : thu.html,
      noiDungText: that ? null : thu.text,
    })
    .returning({ id: logThongBao.id });
  if (vuot) return;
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

/** Mã lỗi riêng để form hiện đúng thông báo (429 mặc định của Better Auth là tiếng Anh). */
export const MA_LOI_GIOI_HAN_OTP = "GIOI_HAN_OTP";

/**
 * Giới hạn gửi OTP (mục 8): mỗi email 3 mã/15 phút và 1 mã/60 giây, mỗi IP 10 mã/giờ.
 * Chỉ bật ở production (hoặc GIOI_HAN_TAN_SUAT=bat). Chặn trước khi Better Auth tạo mã.
 */
const chanGuiOtpQuaNhieu = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/email-otp/send-verification-otp") return;
  const env = getEnv();
  if (!gioiHanBat(env)) return;
  const email = String((ctx.body as { email?: unknown } | undefined)?.email ?? "").trim().toLowerCase();
  if (!email) return;
  const ip = ctx.headers ? ipTinCay(ctx.headers) : null;
  const kq = await thuLuot(
    getDb(),
    [
      { khoa: `otp-email:${email}`, luat: LUAT.otpEmail },
      { khoa: `otp-email-60s:${email}`, luat: LUAT.otpEmailGuiLai },
      ...(ip ? [{ khoa: `otp-ip:${ip}`, luat: LUAT.otpIp }] : []),
    ],
    new Date(),
  );
  if (!kq.ok) {
    throw new APIError("TOO_MANY_REQUESTS", {
      code: MA_LOI_GIOI_HAN_OTP,
      message: `Bạn đã yêu cầu nhiều mã. Vui lòng chờ ${dinhDangCho(kq.thuLaiSauGiay)} rồi thử lại.`,
      thuLaiSauGiay: kq.thuLaiSauGiay,
    });
  }
});

function taoAuth() {
  const env = getEnv();
  return betterAuth({
    baseURL: env.APP_URL,
    trustedOrigins: cacNguonTinCay(env.APP_URL, process.env),
    secret: khoaBiMat(),
    database: drizzleAdapter(getDb(), { provider: "sqlite", schema: { user, session, account, verification } }),
    hooks: { before: chanGuiOtpQuaNhieu },
    // Giới hạn tần suất mặc định của better-auth (production: 100 request/10 giây mỗi IP cho từng đường dẫn,
    // bộ đếm chỉ đặt lại sau 10 giây không có request). Header gọi /get-session mỗi lần tải trang, nên nhiều
    // khách chung IP (CGNAT, văn phòng) tải trang liên tục sẽ nhận 429 và header kẹt ở "Đăng nhập".
    // /get-session chỉ đọc phiên của chính cookie gửi lên: bỏ giới hạn ở đây, các đường dẫn khác giữ nguyên.
    rateLimit: { customRules: { "/get-session": false } },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      // Admin đã nhập mã xác minh 2 bước cho phiên này chưa (lib/hai-buoc).
      additionalFields: { xacMinh2BuocLuc: { type: "date", required: false, input: false } },
    },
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
