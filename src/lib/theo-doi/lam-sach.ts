/**
 * Làm sạch dữ liệu trước khi gửi lên Sentry (mục 16): URL trang đơn chứa token bí mật
 * (`/don-hang/<token>`, ảnh QR `/api/qr/<token>.png`) — ai có token là xem được đơn và địa chỉ.
 * Không gửi cookie, header, IP (sendDefaultPii: false) và thay token bằng [token].
 */

const MAU_TOKEN = /(\/(?:don-hang|api\/qr)\/)[^/?#\s"']+/g;

export function anToken(s: string): string {
  return s.replace(MAU_TOKEN, "$1[token]");
}

type SuKienToiThieu = {
  request?: { url?: string; headers?: unknown; cookies?: unknown; query_string?: unknown; data?: unknown };
  transaction?: string;
  message?: string;
  breadcrumbs?: { message?: string; data?: Record<string, unknown> }[];
  exception?: { values?: { value?: string }[] };
};

export function lamSachSuKien<T extends SuKienToiThieu>(e: T): T {
  if (e.request) {
    if (e.request.url) e.request.url = anToken(e.request.url);
    delete e.request.headers;
    delete e.request.cookies;
    delete e.request.query_string;
    delete e.request.data;
  }
  if (e.transaction) e.transaction = anToken(e.transaction);
  if (e.message) e.message = anToken(e.message);
  for (const ex of e.exception?.values ?? []) if (ex.value) ex.value = anToken(ex.value);
  for (const b of e.breadcrumbs ?? []) {
    if (b.message) b.message = anToken(b.message);
    for (const k of ["url", "from", "to"]) if (typeof b.data?.[k] === "string") b.data[k] = anToken(b.data[k] as string);
  }
  return e;
}
