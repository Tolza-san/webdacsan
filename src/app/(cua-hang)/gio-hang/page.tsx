import type { Metadata } from "next";
import { NoiDungGio } from "@/components/cua-hang/noi-dung-gio";
import { layCauHinh } from "@/lib/doc-du-lieu";

export const metadata: Metadata = { title: "Giỏ quà", robots: { index: false } };

/** Giỏ hàng: trang riêng (điện thoại M2, tab Giỏ); trên máy tính giỏ chủ yếu là ngăn kéo. */
export default async function TrangGioHang() {
  const { nguongMienPhi } = await layCauHinh();
  return (
    <div className="mx-auto max-w-2xl px-4 pt-5 pb-32 md:py-12">
      <h1 className="mb-4 font-heading text-3xl">Giỏ quà</h1>
      <NoiDungGio nguongMienPhi={nguongMienPhi} nutThanhToanDinh />
    </div>
  );
}
