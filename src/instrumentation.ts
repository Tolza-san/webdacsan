import type { Instrumentation } from "next";

/**
 * Chạy một lần khi server Next.js khởi động: kiểm tra biến môi trường,
 * thiếu hoặc sai thì dừng ngay (mục 16 của đặc tả). Bật Sentry nếu có SENTRY_DSN.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getEnv } = await import("./lib/env");
    const env = getEnv();
    if (env.SENTRY_DSN) {
      const Sentry = await import("@sentry/nextjs");
      const { lamSachSuKien } = await import("./lib/theo-doi/lam-sach");
      Sentry.init({
        dsn: env.SENTRY_DSN,
        environment: env.APP_ENV,
        // Không gửi IP, cookie, header, body, query: chỉ cần stack lỗi.
        dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
        tracesSampleRate: 0, // chỉ báo lỗi, không đo hiệu năng (gói miễn phí)
        beforeSend: (e) => lamSachSuKien(e),
        beforeSendTransaction: (e) => lamSachSuKien(e),
      });
    }
  }
}

/** Lỗi server (render, route handler, server action) → Sentry, nếu đã bật. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (!process.env.SENTRY_DSN || process.env.NEXT_RUNTIME !== "nodejs") return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(err, { ...request, path: (await import("./lib/theo-doi/lam-sach")).anToken(request.path) }, context);
};
