import { Gift, MapPin, PackageSearch, Search, ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { OTimKiem } from "./o-tim-kiem";
import { NutGioHeader } from "./so-gio";
import { LinkTaiKhoan } from "./tai-khoan/link-tai-khoan";
import { NutHoiThoaiHeader } from "./hoi-thoai";

const icon = "size-[18px] shrink-0";

/**
 * Máy tính (C): header dính nền đỏ sơn mài; trái tên cửa hàng · Hộp quà (đồng) · Mua lẻ · Địa danh,
 * giữa ô tìm kiếm giãn hết chỗ trống, phải Tra cứu đơn · Đăng nhập (hoặc Tài khoản) · Giỏ.
 * Icon cạnh Hộp quà/Mua lẻ/Địa danh hiện từ lg; dưới xl Tra cứu đơn/Tài khoản chỉ còn icon.
 * Điện thoại (M2): header mảnh nền đỏ sơn mài, tên cửa hàng (vàng đồng) + nút tìm kiếm.
 */
export function Header({ tenCuaHang, linkMuaLe, batChat }: { tenCuaHang: string; linkMuaLe: string; batChat: boolean }) {
  return (
    <>
      <header className="sticky top-0 z-30 hidden bg-son-mai text-[#f1e3c6] md:block">
        <div className="mx-auto flex h-14 khung-cua-hang items-center gap-6 px-4 text-sm lg:gap-8">
          <Link href="/" className="shrink-0 font-heading text-xl tracking-wide whitespace-nowrap">
            {tenCuaHang}
          </Link>
          <nav aria-label="Danh mục chính" className="flex shrink-0 gap-5 lg:gap-6">
            <Link href="/hop-qua" className="flex items-center gap-1.5 text-gold hover:underline">
              <Gift aria-hidden className={`${icon} max-lg:hidden`} strokeWidth={1.75} />
              Hộp quà
            </Link>
            <Link href={linkMuaLe} className="flex items-center gap-1.5 hover:underline">
              <ShoppingBasket aria-hidden className={`${icon} max-lg:hidden`} strokeWidth={1.75} />
              Mua lẻ
            </Link>
            <Link href="/dia-danh" className="flex items-center gap-1.5 hover:underline">
              <MapPin aria-hidden className={`${icon} max-lg:hidden`} strokeWidth={1.75} />
              Địa danh
            </Link>
          </nav>
          <OTimKiem nen="toi" className="min-w-0 flex-1" />
          <div className="flex shrink-0 items-center gap-4">
            <Link href="/tra-cuu-don" className="flex items-center gap-1.5 hover:text-gold">
              <PackageSearch aria-hidden className={icon} strokeWidth={1.75} />
              <span className="max-xl:sr-only">Tra cứu đơn</span>
            </Link>
            <LinkTaiKhoan />
            <NutGioHeader />
          </div>
        </div>
      </header>

      <header className="sticky top-0 z-30 flex h-12 items-center bg-son-mai pl-4 pr-1.5 md:hidden">
        <Link href="/" className="flex flex-1 items-center self-stretch font-heading text-lg text-gold">
          {tenCuaHang}
        </Link>
        {batChat && <NutHoiThoaiHeader />}
        <Link href="/tim-kiem" aria-label="Tìm kiếm" className="grid size-11 place-items-center text-[#f1e3c6]">
          <Search aria-hidden className="size-5" strokeWidth={1.75} />
        </Link>
      </header>
    </>
  );
}
