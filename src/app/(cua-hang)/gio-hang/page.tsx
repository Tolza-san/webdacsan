import type { Metadata } from "next";
import { NoiDungGio } from "@/components/cua-hang/noi-dung-gio";
import { LuoiDacSan } from "@/components/cua-hang/the-dac-san";
import { trangChu } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";

export const metadata: Metadata = { title: "Giỏ quà", robots: { index: false } };

/** Giỏ hàng: trang riêng (điện thoại M2, tab Giỏ); trên máy tính giỏ chủ yếu là ngăn kéo. */
export default async function TrangGioHang() {
  const [{ nguongMienPhi }, dm] = await Promise.all([layCauHinh(), layDanhMucHang()]);
  // Gợi ý mua thêm: 4 món đang bán đầu tiên theo thứ tự của trang chủ.
  const goiY = trangChu(dm).goiY.slice(0, 4);
  return (
    <div className="pb-32 md:pb-12">
      <div className="mx-auto max-w-2xl px-4 pt-5 md:pt-12">
        <h1 className="mb-4 font-heading text-3xl">Giỏ quà</h1>
        <NoiDungGio nguongMienPhi={nguongMienPhi} nutThanhToanDinh />
      </div>
      {goiY.length > 0 && (
        <section aria-labelledby="goi-y-them" className="mx-auto mt-14 khung-cua-hang px-4">
          <h2 id="goi-y-them" className="mb-6 font-heading text-2xl">
            Có thể bạn muốn thêm
          </h2>
          <LuoiDacSan dacSan={goiY} />
        </section>
      )}
    </div>
  );
}
