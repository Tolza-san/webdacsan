import { DaiThongBao } from "@/components/cua-hang/dai-thong-bao";
import { Footer } from "@/components/cua-hang/footer";
import { Header } from "@/components/cua-hang/header";
import { HoiThoai } from "@/components/cua-hang/hoi-thoai";
import { NganKeoGio } from "@/components/cua-hang/ngan-keo-gio";
import { KhungThanhTab, ThanhTab } from "@/components/cua-hang/thanh-tab";
import { Suspense } from "react";
import { slugDanhMucHien } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";

/** Khung các trang bán hàng (phong cách "Quà biếu sang", mục 11). Admin có khung riêng. */
export default async function CuaHangLayout({ children }: LayoutProps<"/">) {
  const [cauHinh, dm] = await Promise.all([layCauHinh(), layDanhMucHang()]);
  const danhMucDau = slugDanhMucHien(dm)[0];
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream text-navy">
      {/* Bỏ qua các link header bằng bàn phím (WCAG 2.4.1). */}
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-cream focus:px-4 focus:py-3 focus:text-navy"
      >
        Bỏ qua tới nội dung
      </a>
      {!cauHinh.nhanDon && <DaiThongBao chu={cauHinh.thongBaoTatNhanDon} />}
      <div className="contents print:hidden">
        <Header tenCuaHang={cauHinh.tenCuaHang} linkMuaLe={danhMucDau ? `/danh-muc/${danhMucDau}` : "/"} batChat={cauHinh.batChat} />
      </div>
      <main id="noi-dung" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <div className="contents print:hidden">
        <Footer cauHinh={cauHinh} />
      </div>
      <Suspense fallback={<KhungThanhTab duongDan="" />}>
        <ThanhTab />
      </Suspense>
      <NganKeoGio nguongMienPhi={cauHinh.nguongMienPhi} />
      {cauHinh.batChat && <HoiThoai lienKet={{ zalo: cauHinh.lienHeZalo, facebook: cauHinh.lienHeFacebook }} />}
    </div>
  );
}
