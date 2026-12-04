import { DaiThongBao } from "@/components/cua-hang/dai-thong-bao";
import { Footer } from "@/components/cua-hang/footer";
import { Header } from "@/components/cua-hang/header";
import { ThanhTab } from "@/components/cua-hang/thanh-tab";
import { slugDanhMucHien } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";

/** Khung các trang bán hàng (phong cách "Quà biếu sang", mục 11). Admin có khung riêng. */
export default async function CuaHangLayout({ children }: LayoutProps<"/">) {
  const [cauHinh, dm] = await Promise.all([layCauHinh(), layDanhMucHang()]);
  const danhMucDau = slugDanhMucHien(dm)[0];
  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream text-navy">
      {!cauHinh.nhanDon && <DaiThongBao chu={cauHinh.thongBaoTatNhanDon} />}
      <Header tenCuaHang={cauHinh.tenCuaHang} linkMuaLe={danhMucDau ? `/danh-muc/${danhMucDau}` : "/"} />
      <main className="flex-1">{children}</main>
      <Footer cauHinh={cauHinh} />
      <ThanhTab />
    </div>
  );
}
