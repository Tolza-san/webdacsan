"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

/**
 * Link "Đăng nhập" / "Tài khoản" trên header máy tính. Header nằm trong khung tĩnh (cache),
 * nên đọc phiên ở trình duyệt thay vì đọc cookie trên server. Cả hai đều tới /tai-khoan.
 */
export function LinkTaiKhoan() {
  const { data } = authClient.useSession();
  return (
    <Link href="/tai-khoan" className="hover:underline">
      {data ? "Tài khoản" : "Đăng nhập"}
    </Link>
  );
}
