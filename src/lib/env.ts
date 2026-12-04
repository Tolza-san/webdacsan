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
  });

export type Env = z.infer<typeof envSchema>;

export function parseEnv(raw: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(raw);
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

/** Công cụ dev (`/dev/*`, giả lập, seed) chỉ bật ngoài production (mục 15.1). */
export function devToolsEnabled(env: Pick<Env, "APP_ENV">): boolean {
  return env.APP_ENV !== "production";
}
