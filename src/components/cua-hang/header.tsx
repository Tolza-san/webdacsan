import Link from "next/link";
import { NutGioHeader } from "./so-gio";
import { LinkTaiKhoan } from "./tai-khoan/link-tai-khoan";

/**
 * Máy tính (C): header dính nền đỏ sơn mài; trái Hộp quà (đồng) · Mua lẻ · Địa danh,
 * giữa tên cửa hàng, phải Tra cứu đơn · Đăng nhập (hoặc Tài khoản khi đã đăng nhập) · Giỏ.
 * Điện thoại (M2): header mảnh nền đỏ sơn mài, tên cửa hàng (vàng đồng) + tìm kiếm.
 */
export function Header({ tenCuaHang, linkMuaLe }: { tenCuaHang: string; linkMuaLe: string }) {
  return (
    <>
      <header className="sticky top-0 z-30 hidden bg-son-mai text-[#f1e3c6] md:block">
        <div className="relative mx-auto flex h-14 max-w-6xl items-center gap-8 px-4 text-sm">
          <nav aria-label="Danh mục chính" className="flex gap-6">
            <Link href="/hop-qua" className="text-gold hover:underline">
              Hộp quà
            </Link>
            <Link href={linkMuaLe} className="hover:underline">
              Mua lẻ
            </Link>
            <Link href="/dia-danh" className="hover:underline">
              Địa danh
            </Link>
          </nav>
          <Link href="/" className="absolute left-1/2 -translate-x-1/2 font-heading text-xl tracking-wide">
            {tenCuaHang}
          </Link>
          <div className="ml-auto flex gap-5">
            <Link href="/tra-cuu-don" className="hover:underline">
              Tra cứu đơn
            </Link>
            <LinkTaiKhoan />
            <NutGioHeader />
          </div>
        </div>
      </header>

      <header className="sticky top-0 z-30 flex h-12 items-center bg-son-mai px-4 md:hidden">
        <Link href="/" className="flex-1 font-heading text-lg text-gold">
          {tenCuaHang}
        </Link>
        {/* Tìm kiếm: chưa có trong MVP bước 3; giữ chỗ theo bản mẫu M2. */}
        <span aria-hidden className="text-[#f1e3c6]">
          ⌕
        </span>
      </header>
    </>
  );
}
