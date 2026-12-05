"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { HuyHieuGio } from "./so-gio";

const TAB = [
  { href: "/", chu: "Trang chủ", icon: "⌂", khop: (p: string) => p === "/" },
  { href: "/hop-qua", chu: "Hộp quà", icon: "🎁", khop: (p: string) => p.startsWith("/hop-qua") },
  { href: "/dia-danh", chu: "Địa danh", icon: "◎", khop: (p: string) => p.startsWith("/dia-danh") },
  { href: "/gio-hang", chu: "Giỏ", icon: "🛍", khop: (p: string) => p.startsWith("/gio-hang") },
  { href: "/tai-khoan", chu: "Tài khoản", icon: "◯", khop: (p: string) => p.startsWith("/tai-khoan") },
];

/** Điện thoại (M2): 5 tab cố định ở đáy. Ẩn ở trang thanh toán (bước 4). */
export function ThanhTab() {
  return <KhungThanhTab duongDan={usePathname()} />;
}

/** Bản không đọc URL: làm fallback của <Suspense> trên route động (chưa biết đường dẫn lúc prerender). */
export function KhungThanhTab({ duongDan }: { duongDan: string }) {
  if (duongDan.startsWith("/thanh-toan")) return null;
  return (
    <nav
      aria-label="Điều hướng"
      className="fixed inset-x-0 bottom-0 z-30 flex bg-son-mai pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      {TAB.map((t) => {
        const dangChon = t.khop(duongDan);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={dangChon ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center py-1.5 text-[11px]",
              dangChon ? "text-gold" : "text-[#f1e3c6]/70",
            )}
          >
            <span className="relative text-lg leading-6">
              <span aria-hidden>{t.icon}</span>
              {t.href === "/gio-hang" && <HuyHieuGio />}
            </span>
            {t.chu}
          </Link>
        );
      })}
    </nav>
  );
}
