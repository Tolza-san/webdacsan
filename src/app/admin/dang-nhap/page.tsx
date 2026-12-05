import type { Metadata } from "next";
import { Suspense } from "react";
import { FormDangNhap } from "@/components/admin/form-dang-nhap";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function TrangDangNhap() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Suspense>
        <FormDangNhap />
      </Suspense>
    </div>
  );
}
