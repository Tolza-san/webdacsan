import type { Metadata } from "next";
import { Suspense } from "react";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { FormDangNhapKhach } from "@/components/cua-hang/tai-khoan/form-dang-nhap";
import { getEnv, googleBat } from "@/lib/env";

export const metadata: Metadata = { title: "Đăng nhập" };

/** Đăng nhập Tài khoản khách (mục 8). Không bao giờ bắt buộc khi đặt hàng. */
export default function TrangDangNhapKhach() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 md:py-20">
      <NhanNho>Tài khoản</NhanNho>
      <h1 className="mt-2 font-heading text-3xl md:text-4xl">Đăng nhập</h1>
      <p className="mt-2 text-sm text-stone-600">
        Nhận mã 6 số qua email, không cần mật khẩu. Đăng nhập cũng là đăng ký.
      </p>
      <p className="mt-1 text-sm text-stone-600">Với tài khoản, bạn xem được mọi đơn đã đặt bằng email này và lưu sổ địa chỉ.</p>
      {/* useSearchParams (đọc ?tiep=) cần ranh giới Suspense. */}
      <Suspense fallback={<div className="mt-8 h-32" />}>
        <FormDangNhapKhach coGoogle={googleBat(getEnv())} />
      </Suspense>
    </div>
  );
}
