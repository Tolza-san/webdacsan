import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { taiBangChuyenHuong, timChuyenHuong } from "@/lib/seo-slug/slug-cu";

/**
 * Chạy trước khi render (Node runtime):
 * 1. `/dev/*` trả 404 ở production (lớp chặn thứ nhất, mục 15.1; route dev còn tự kiểm tra lại).
 * 2. Slug cũ của Đặc sản, Hộp quà, Danh mục, Địa danh chuyển hướng 301 sang slug mới (mục 11.1).
 *    Bảng chuyển hướng giữ trong bộ nhớ, làm mới sau mỗi 60 giây: đổi slug trong admin thì
 *    tối đa 1 phút sau slug cũ mới bắt đầu chuyển hướng.
 */

// Ngoài production làm mới nhanh hơn để test được (Playwright).
const THOI_GIAN_LAM_MOI = process.env.APP_ENV === "production" ? 60_000 : 5_000;
let bang: { map: Map<string, string>; luc: number } | null = null;
let dangTai: Promise<Map<string, string>> | null = null;

async function layBang(): Promise<Map<string, string>> {
  if (bang && Date.now() - bang.luc < THOI_GIAN_LAM_MOI) return bang.map;
  dangTai ??= taiBangChuyenHuong(getDb())
    .then((map) => {
      bang = { map, luc: Date.now() };
      return map;
    })
    .catch((e) => {
      console.error(JSON.stringify({ su_kien: "slug_cu_loi", loi: String(e) }));
      return bang?.map ?? new Map<string, string>();
    })
    .finally(() => {
      dangTai = null;
    });
  return dangTai;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/dev")) {
    if (process.env.APP_ENV === "production") return new NextResponse("Not Found", { status: 404 });
    return NextResponse.next();
  }
  const dich = timChuyenHuong(await layBang(), pathname);
  if (dich) return NextResponse.redirect(new URL(dich + search, request.url), 301);
  return NextResponse.next();
}

export const config = {
  matcher: ["/dev/:path*", "/dac-san/:slug", "/hop-qua/:slug", "/danh-muc/:slug", "/dia-danh/:slug"],
};
