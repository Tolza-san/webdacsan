"use client";

import { Gift, House, MapPin, ShoppingBag, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { tongSoLuong, useGio } from "@/lib/gio/kho-gio";
import { cn } from "@/lib/utils";
import { HuyHieuGio, SoGioDoc } from "./so-gio";

const TAB = [
  { href: "/", chu: "Trang chủ", icon: House, khop: (p: string) => p === "/" },
  { href: "/hop-qua", chu: "Hộp quà", icon: Gift, khop: (p: string) => p.startsWith("/hop-qua") },
  { href: "/dia-danh", chu: "Địa danh", icon: MapPin, khop: (p: string) => p.startsWith("/dia-danh") },
  { href: "/gio-hang", chu: "Giỏ", icon: ShoppingBag, khop: (p: string) => p.startsWith("/gio-hang") },
  { href: "/tai-khoan", chu: "Tài khoản", icon: UserRound, khop: (p: string) => p.startsWith("/tai-khoan") },
];

/** Điện thoại (M2): 5 tab cố định ở đáy, icon nét (lucide) đồng bộ. Ẩn ở trang thanh toán (bước 4). */
export function ThanhTab() {
  return <KhungThanhTab duongDan={usePathname()} />;
}

/** Bản không đọc URL: làm fallback của <Suspense> trên route động (chưa biết đường dẫn lúc prerender). */
export function KhungThanhTab({ duongDan }: { duongDan: string }) {
  const coHang = tongSoLuong(useGio()) > 0;
  if (duongDan.startsWith("/thanh-toan")) return null;
  return (
    <nav
      aria-label="Điều hướng"
      className="fixed inset-x-0 bottom-0 z-30 flex bg-son-mai pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      {TAB.map((t) => {
        const dangChon = t.khop(duongDan);
        // Tab Giỏ sáng vàng khi giỏ có hàng (không mờ như các tab khác) để khách thấy giỏ đang chờ.
        const noiBat = dangChon || (t.href === "/gio-hang" && coHang);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={dangChon ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center py-1.5 text-xs",
              noiBat ? "text-gold" : "text-[#f1e3c6]/70",
            )}
          >
            <span className="relative flex h-6 items-center">
              <t.icon aria-hidden className="size-5" strokeWidth={dangChon ? 2.25 : 1.75} />
              {t.href === "/gio-hang" && <HuyHieuGio />}
            </span>
            {t.chu}
            {t.href === "/gio-hang" && <SoGioDoc />}
          </Link>
        );
      })}
    </nav>
  );
}
