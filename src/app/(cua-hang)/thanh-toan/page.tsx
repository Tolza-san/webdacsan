import type { Metadata } from "next";
import Link from "next/link";
import { FormThanhToan } from "@/components/cua-hang/form-thanh-toan";
import { danhSachTinh } from "@/lib/dia-gioi";
import { layCauHinh } from "@/lib/doc-du-lieu";

export const metadata: Metadata = { title: "Thanh toán", robots: { index: false } };

export default async function TrangThanhToan() {
  const cauHinh = await layCauHinh();
  // Nhận đơn tắt: chặn trang thanh toán (server cũng chặn lúc tạo đơn, mục 10.1).
  if (!cauHinh.nhanDon) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-heading text-3xl">{cauHinh.thongBaoTatNhanDon}</h1>
        <p className="mt-4 text-stone-600">Cửa hàng tạm thời chưa nhận đơn. Giỏ hàng của bạn vẫn được giữ.</p>
        <Link href="/" className="mt-8 inline-block underline">
          Về trang chủ
        </Link>
      </div>
    );
  }
  return (
    <FormThanhToan
      danhSachTinh={danhSachTinh()}
      nguongMienPhi={cauHinh.nguongMienPhi}
      coVietQr={/^\d{6}$/.test(cauHinh.nganHangBin) && cauHinh.soTaiKhoan !== ""}
      hanThanhToanGio={cauHinh.hanThanhToanGio}
    />
  );
}
