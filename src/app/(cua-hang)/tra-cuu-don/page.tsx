import type { Metadata } from "next";
import { FormTraCuu } from "@/components/cua-hang/form-tra-cuu";

export const metadata: Metadata = { title: "Tra cứu đơn hàng", robots: { index: false } };

export default function TrangTraCuu() {
  return (
    <div className="mx-auto max-w-md px-4 py-12 md:py-20">
      <h1 className="font-heading text-3xl md:text-4xl">Tra cứu đơn hàng</h1>
      <p className="mt-2 text-sm text-stone-600">Nhập Mã đơn trong email xác nhận và số điện thoại bạn đã dùng khi đặt.</p>
      <FormTraCuu />
    </div>
  );
}
