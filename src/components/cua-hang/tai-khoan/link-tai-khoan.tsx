"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

/**
 * Link "Đăng nhập" / "Tài khoản" trên header máy tính. Header nằm trong khung tĩnh (cache),
 * nên đọc phiên ở trình duyệt thay vì đọc cookie trên server. Cả hai đều tới /tai-khoan.
 */
export function LinkTaiKhoan() {
  const { data } = authClient.useSession();
  return (
    <Link href="/tai-khoan" className="flex items-center gap-1.5 hover:text-gold">
      <UserRound aria-hidden className="size-[18px]" strokeWidth={1.75} />
      {/* Màn hẹp chỉ còn icon (chữ vẫn cho trình đọc màn hình) để không đè tên cửa hàng ở giữa. */}
      <span className="max-xl:sr-only">{data ? "Tài khoản" : "Đăng nhập"}</span>
    </Link>
  );
}
