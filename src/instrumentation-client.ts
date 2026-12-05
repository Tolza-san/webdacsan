/**
 * Báo lỗi trình duyệt lên Sentry (chỉ khi có NEXT_PUBLIC_SENTRY_DSN; thiếu thì không tải SDK).
 * Không ghi lại phiên (replay), không đo hiệu năng; token trong URL trang đơn được thay bằng [token].
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  void Promise.all([import("@sentry/nextjs"), import("./lib/theo-doi/lam-sach")]).then(([Sentry, { lamSachSuKien }]) => {
    Sentry.init({
      dsn,
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "local",
      // Không gửi IP, cookie, header, body, query: chỉ cần stack lỗi.
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      tracesSampleRate: 0,
      beforeSend: (e) => lamSachSuKien(e),
    });
  });
}
