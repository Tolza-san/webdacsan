import { z } from "zod";

/**
 * Biến môi trường, kiểm tra bằng Zod (mục 16 của đặc tả).
 * Chỉ khai báo biến mà code đang dùng; các bước sau thêm biến của mình vào đây
 * và vào `.env.example`.
 */

export const APP_ENVS = ["local", "preview", "production"] as const;
export type AppEnv = (typeof APP_ENVS)[number];

// Chuỗi rỗng trong file .env được coi là thiếu biến.
const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

const envSchema = z
  .object({
    APP_ENV: z.enum(APP_ENVS, { error: "APP_ENV phải là local, preview hoặc production" }),
    DATABASE_URL: z.string({ error: "Thiếu DATABASE_URL" }).min(1, "Thiếu DATABASE_URL"),
    DATABASE_AUTH_TOKEN: optionalString,
    /** URL gốc của web, dùng cho link tuyệt đối trong email. Mặc định là máy local. */
    APP_URL: z.preprocess((v) => (v === "" ? undefined : v), z.url().default("http://localhost:3000")),
    // Email (Resend). Chỉ bắt buộc ở production; thiếu thì email chỉ lưu vào hộp thư dev.
    RESEND_API_KEY: optionalString,
    EMAIL_FROM: optionalString,
    // Telegram (tùy chọn ở mọi môi trường).
    TELEGRAM_BOT_TOKEN: optionalString,
    TELEGRAM_CHAT_ID: optionalString,
    /** "1": ngoài production vẫn gửi thật (tới địa chỉ/nhóm test). */
    DEV_SEND_REAL: optionalString,
    /** Khoá ký phiên đăng nhập. Bắt buộc ở production (≥ 32 ký tự); local dùng khoá dev cố định. */
    BETTER_AUTH_SECRET: optionalString,
    /** Đăng nhập Google (tùy chọn): thiếu một trong hai thì chỉ có OTP (mục 8). */
    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,
    /** Vercel Blob (ảnh admin tải lên). Tùy chọn: thiếu thì ảnh lưu vào public/uploads (chỉ hợp với local). */
    BLOB_READ_WRITE_TOKEN: optionalString,
    /** Vercel Blob kiểu mới (nối store vào project): xác thực bằng OIDC của Vercel, thay cho token. */
    BLOB_STORE_ID: optionalString,
    /** Khoá xác thực webhook SePay (header `Authorization: Apikey <khoá>`). */
    SEPAY_WEBHOOK_KEY: optionalString,
    /** Khoá cho tác vụ định kỳ (Vercel Cron gửi `Authorization: Bearer <khoá>`). */
    CRON_SECRET: optionalString,
    /** "bat": bật giới hạn tần suất ngoài production (để test tay). Production luôn bật. */
    GIOI_HAN_TAN_SUAT: optionalString,
    /** Sentry (tùy chọn): báo lỗi server. Thiếu thì tắt. Lỗi trình duyệt dùng NEXT_PUBLIC_SENTRY_DSN. */
    SENTRY_DSN: optionalString,
  })
  .superRefine((env, ctx) => {
    const isFile = env.DATABASE_URL.startsWith("file:");
    if (!isFile && !env.DATABASE_AUTH_TOKEN) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_AUTH_TOKEN"],
        message: "DATABASE_AUTH_TOKEN là bắt buộc khi dùng Turso",
      });
    }
    if (env.APP_ENV === "production" && isFile) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "Môi trường production không được dùng file SQLite",
      });
    }
    if (env.APP_ENV === "production") {
      if (new URL(env.APP_URL).hostname === "localhost") {
        ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "APP_URL là bắt buộc ở production (không được là localhost)" });
      }
      if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
        ctx.addIssue({ code: "custom", path: ["BETTER_AUTH_SECRET"], message: "BETTER_AUTH_SECRET (≥ 32 ký tự) là bắt buộc ở production" });
      }
      // Vercel không ghi được vào public/uploads, nên production phải có Blob để tải ảnh.
      if (!env.BLOB_READ_WRITE_TOKEN && !env.BLOB_STORE_ID) {
        ctx.addIssue({ code: "custom", path: ["BLOB_STORE_ID"], message: "Vercel Blob là bắt buộc ở production (BLOB_STORE_ID hoặc BLOB_READ_WRITE_TOKEN)" });
      }
      for (const key of ["RESEND_API_KEY", "EMAIL_FROM", "SEPAY_WEBHOOK_KEY", "CRON_SECRET"] as const) {
        if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: `${key} là bắt buộc ở production` });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

type BienVercel = Partial<Record<"VERCEL_ENV" | "VERCEL_URL" | "VERCEL_BRANCH_URL" | "VERCEL_PROJECT_PRODUCTION_URL", string | undefined>>;

/**
 * URL gốc suy ra từ biến hệ thống của Vercel khi không đặt APP_URL:
 * production dùng tên miền production của dự án; preview dùng URL cố định theo nhánh
 * (không đổi giữa các lần push), không có thì URL của từng deployment.
 */
function urlTuVercel(raw: BienVercel): string | undefined {
  const host = raw.VERCEL_ENV === "production" ? raw.VERCEL_PROJECT_PRODUCTION_URL : raw.VERCEL_BRANCH_URL || raw.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}

/**
 * Các origin được phép gọi API đăng nhập (Better Auth `trustedOrigins`): APP_URL và các URL
 * Vercel của chính deployment này, để mở preview bằng URL nào cũng đăng nhập được.
 */
export function cacNguonTinCay(appUrl: string, raw: BienVercel & Record<string, string | undefined>): string[] {
  const ds = [appUrl, raw.VERCEL_BRANCH_URL, raw.VERCEL_URL]
    .filter((x): x is string => !!x)
    .map((x) => (x.startsWith("http") ? x : `https://${x}`));
  return [...new Set(ds)];
}

export function parseEnv(raw: Record<string, string | undefined>): Env {
  const appUrl = raw.APP_URL || urlTuVercel(raw);
  const result = envSchema.safeParse({ ...raw, APP_URL: appUrl });
  if (!result.success) {
    throw new Error(`Biến môi trường không hợp lệ:\n${z.prettifyError(result.error)}`);
  }
  // Bỏ các khoá không có giá trị để kết quả gọn và dễ so sánh.
  return Object.fromEntries(
    Object.entries(result.data).filter(([, value]) => value !== undefined),
  ) as Env;
}

let cached: Env | undefined;

/** Đọc và kiểm tra `process.env` một lần, báo lỗi ngay nếu thiếu hoặc sai. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}

/** Có gửi thông báo thật không: production luôn gửi; nơi khác chỉ khi DEV_SEND_REAL=1. */
export function guiThat(env: Pick<Env, "APP_ENV" | "DEV_SEND_REAL">): boolean {
  return env.APP_ENV === "production" || env.DEV_SEND_REAL === "1";
}

/** Có bật đăng nhập Google không. */
export function googleBat(env: Pick<Env, "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET">): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

/** Công cụ dev (`/dev/*`, giả lập, seed) chỉ bật ngoài production (mục 15.1). */
export function devToolsEnabled(env: Pick<Env, "APP_ENV">): boolean {
  return env.APP_ENV !== "production";
}
