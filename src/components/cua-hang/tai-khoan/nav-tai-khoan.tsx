"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const MUC = [
  { href: "/tai-khoan", chu: "Đơn hàng" },
  { href: "/tai-khoan/so-dia-chi", chu: "Sổ địa chỉ" },
  { href: "/tai-khoan/ho-so", chu: "Hồ sơ" },
] as const;

/** Điều hướng khu Tài khoản khách: Đơn hàng · Sổ địa chỉ · Hồ sơ · Đăng xuất · Xoá tài khoản. */
export function NavTaiKhoan() {
  const duongDan = usePathname();
  const lop = (dangChon: boolean) =>
    cn("block border-l-2 py-2 pl-3 md:py-1.5", dangChon ? "border-gold font-medium text-navy" : "border-transparent text-stone-700 hover:text-navy");
  return (
    <nav aria-label="Tài khoản" className="text-sm">
      <ul className="flex flex-wrap gap-x-4 md:block md:space-y-1">
        {MUC.map((m) => (
          <li key={m.href}>
            <Link href={m.href} aria-current={duongDan === m.href ? "page" : undefined} className={lop(duongDan === m.href)}>
              {m.chu}
            </Link>
          </li>
        ))}
        <li>
          <NutDangXuat className={lop(false)} />
        </li>
        <li>
          <Link
            href="/tai-khoan/xoa"
            aria-current={duongDan === "/tai-khoan/xoa" ? "page" : undefined}
            className={cn(lop(duongDan === "/tai-khoan/xoa"), "text-red-800 hover:text-red-900")}
          >
            Xoá tài khoản
          </Link>
        </li>
      </ul>
    </nav>
  );
}

function NutDangXuat({ className }: { className?: string }) {
  const router = useRouter();
  const [dang, setDang] = useState(false);
  return (
    <button
      type="button"
      disabled={dang}
      onClick={async () => {
        setDang(true);
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
      className={cn(className, "text-left")}
    >
      {dang ? "Đang đăng xuất…" : "Đăng xuất"}
    </button>
  );
}
