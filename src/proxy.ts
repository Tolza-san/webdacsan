import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { taiBangChuyenHuong, timChuyenHuong } from "@/lib/seo-slug/slug-cu";
import { dungTapDuongDan, khongCoTrang, type TapDuongDan } from "@/lib/seo-slug/ton-tai";

/**
 * Chạy trước khi render (Node runtime):
 * 1. `/dev/*` trả 404 ở production (lớp chặn thứ nhất, mục 15.1; route dev còn tự kiểm tra lại).
 * 2. Slug cũ của Đặc sản, Hộp quà, Danh mục, Địa danh chuyển hướng 301 sang slug mới (mục 11.1).
 * 3. Slug không có trang: rewrite về trang "Không tìm thấy" của cửa hàng với mã 404 thật. Với Cache
 *    Components, `notFound()` trong trang chạy sau khi khung trang (mã 200) đã gửi, nên phải chặn ở đây.
 *
 * Dữ liệu giữ trong bộ nhớ, làm mới sau mỗi 60 giây: đổi slug trong admin thì tối đa 1 phút sau slug
 * cũ mới bắt đầu chuyển hướng. Gặp slug lạ thì tải lại ngay (tối đa 1 lần mỗi 2 giây) trước khi trả 404,
 * để món admin vừa tạo không bị 404 trong lúc chờ làm mới.
 */

// Ngoài production làm mới nhanh hơn để test được (Playwright).
const THOI_GIAN_LAM_MOI = process.env.APP_ENV === "production" ? 60_000 : 5_000;
const KHOANG_TAI_LAI_KHI_LA = 2_000;

type DuLieu = { chuyenHuong: Map<string, string>; tonTai: TapDuongDan | null; luc: number };
let duLieu: DuLieu | null = null;
let dangTai: Promise<DuLieu | null> | null = null;

async function taiDuLieu(): Promise<DuLieu | null> {
  dangTai ??= (async () => {
    const db = getDb();
    const [chuyenHuong, dm] = await Promise.all([taiBangChuyenHuong(db), taiDanhMucHang(db)]);
    duLieu = { chuyenHuong, tonTai: dungTapDuongDan(dm), luc: Date.now() };
    return duLieu;
  })()
    .catch((e) => {
      console.error(JSON.stringify({ su_kien: "proxy_slug_loi", loi: String(e) }));
      return duLieu;
    })
    .finally(() => {
      dangTai = null;
    });
  return dangTai;
}

async function layDuLieu(): Promise<DuLieu | null> {
  if (duLieu && Date.now() - duLieu.luc < THOI_GIAN_LAM_MOI) return duLieu;
  return taiDuLieu();
}

/** Có chắc là không có trang không. Không tải được dữ liệu thì để trang tự quyết (không chặn nhầm). */
async function chacKhongCoTrang(duongDan: string, d: DuLieu): Promise<boolean> {
  if (!d.tonTai || !khongCoTrang(d.tonTai, duongDan)) return false;
  if (Date.now() - d.luc < KHOANG_TAI_LAI_KHI_LA) return true;
  const moi = await taiDuLieu();
  return !!moi?.tonTai && khongCoTrang(moi.tonTai, duongDan);
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/dev")) {
    if (process.env.APP_ENV === "production") return new NextResponse("Not Found", { status: 404 });
    return NextResponse.next();
  }
  const d = await layDuLieu();
  if (!d) return NextResponse.next();
  const dich = timChuyenHuong(d.chuyenHuong, pathname);
  if (dich) return NextResponse.redirect(new URL(dich + search, request.url), 301);
  if (await chacKhongCoTrang(pathname, d)) return NextResponse.rewrite(new URL("/khong-tim-thay", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/dev/:path*", "/dac-san/:slug", "/hop-qua/:slug", "/danh-muc/:slug", "/dia-danh/:slug"],
};
