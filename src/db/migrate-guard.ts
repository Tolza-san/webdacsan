import type { Env } from "@/lib/env";

/**
 * Chốt chặn trước khi migrate, seed hoặc reset (mục 16 của đặc tả).
 *
 * Quy ước đặt tên DB Turso: DB production có từ "prod" là một đoạn riêng trong tên
 * (ví dụ `webdacsan-prod-<org>`); DB preview thì không. Như vậy cấu hình nhầm theo
 * cả hai chiều đều bị chặn.
 */

type Target = Pick<Env, "APP_ENV" | "DATABASE_URL">;
export type TargetCheck = { ok: true; target: string } | { ok: false; reason: string };

export function describeDatabase(url: string): string {
  if (url.startsWith("file:")) return `file SQLite ${url.slice("file:".length)}`;
  try {
    return `Turso ${new URL(url).hostname}`;
  } catch {
    return url;
  }
}

function isProductionDatabase(url: string): boolean {
  if (url.startsWith("file:")) return false;
  let firstLabel: string;
  try {
    firstLabel = new URL(url).hostname.split(".")[0] ?? "";
  } catch {
    return false;
  }
  return firstLabel.split("-").includes("prod");
}

export function checkDatabaseTarget({ APP_ENV, DATABASE_URL }: Target): TargetCheck {
  const target = describeDatabase(DATABASE_URL);
  const isProd = isProductionDatabase(DATABASE_URL);

  if (APP_ENV !== "production" && isProd) {
    return {
      ok: false,
      reason: `APP_ENV=${APP_ENV} nhưng DATABASE_URL trỏ vào DB production (${target}).`,
    };
  }
  if (APP_ENV === "production" && !isProd) {
    return {
      ok: false,
      reason: `APP_ENV=production nhưng ${target} không mang tên DB production (cần đoạn "-prod" trong tên).`,
    };
  }
  return { ok: true, target };
}
