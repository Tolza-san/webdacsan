"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

/** Menu admin (mục 12). Các mục của bước sau sẽ được thêm dần. */
export const MUC_MENU = [
  { href: "/admin", chu: "Tổng quan", dung: (p: string) => p === "/admin" },
  { href: "/admin/don-hang", chu: "Đơn hàng", dung: (p: string) => p.startsWith("/admin/don-hang") },
  { href: "/admin/giao-dich", chu: "Giao dịch", dung: (p: string) => p.startsWith("/admin/giao-dich") },
  { href: "/admin/dac-san", chu: "Đặc sản", dung: (p: string) => p.startsWith("/admin/dac-san") },
  { href: "/admin/hop-qua", chu: "Hộp quà", dung: (p: string) => p.startsWith("/admin/hop-qua") },
  { href: "/admin/ton-kho", chu: "Tồn kho", dung: (p: string) => p.startsWith("/admin/ton-kho") },
  { href: "/admin/danh-muc", chu: "Danh mục", dung: (p: string) => p.startsWith("/admin/danh-muc") },
  { href: "/admin/dia-danh", chu: "Địa danh", dung: (p: string) => p.startsWith("/admin/dia-danh") },
  { href: "/admin/ma-giam-gia", chu: "Mã giảm giá", dung: (p: string) => p.startsWith("/admin/ma-giam-gia") },
  { href: "/admin/khach-hang", chu: "Khách hàng", dung: (p: string) => p.startsWith("/admin/khach-hang") },
  { href: "/admin/hoi-thoai", chu: "Hội thoại", dung: (p: string) => p.startsWith("/admin/hoi-thoai") },
  { href: "/admin/chinh-sach", chu: "Chính sách", dung: (p: string) => p.startsWith("/admin/chinh-sach") },
  { href: "/admin/cai-dat", chu: "Cài đặt", dung: (p: string) => p.startsWith("/admin/cai-dat") },
];

export function MenuAdmin() {
  const p = usePathname();
  const router = useRouter();
  return (
    <nav aria-label="Quản trị" className="flex gap-1 overflow-x-auto px-2 pb-2 text-sm md:flex-col md:pb-4">
      {MUC_MENU.map((m) => (
        <Link
          key={m.href}
          href={m.href}
          aria-current={m.dung(p) ? "page" : undefined}
          className={cn("shrink-0 rounded-md px-3 py-2 hover:bg-muted", m.dung(p) && "bg-muted font-medium")}
        >
          {m.chu}
        </Link>
      ))}
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
          router.push("/admin/dang-nhap");
          router.refresh();
        }}
        className="shrink-0 rounded-md px-3 py-2 text-left text-muted-foreground hover:bg-muted md:mt-4"
      >
        Đăng xuất
      </button>
    </nav>
  );
}
