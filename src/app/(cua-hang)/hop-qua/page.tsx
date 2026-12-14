import type { Metadata } from "next";
import Link from "next/link";
import { Anh } from "@/components/cua-hang/anh";
import { GiaHopQua } from "@/components/cua-hang/gia-hop-qua";
import { ChiTietGiaHop, NutMuaHopQua, ThanhPhanHop } from "@/components/cua-hang/khoi-hop-qua";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { danhSachHopQua } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb } from "@/lib/seo/json-ld";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Hộp quà",
  description: "Hộp quà gom đặc sản nhiều vùng, tiết kiệm hơn mua lẻ.",
  alternates: { canonical: "/hop-qua" },
  openGraph: openGraphTrang("/hop-qua"),
};

export default async function TrangHopQua() {
  const [dm, cauHinh] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const hops = danhSachHopQua(dm);

  return (
    <>
      <JsonLd data={jsonLdBreadcrumb(getEnv().APP_URL, [{ ten: "Hộp quà", duongDan: "/hop-qua" }])} />
      <div className="px-4 pt-5 md:bg-son-mai md:py-16 md:text-center md:text-[#f1e3c6]">
        <NhanNho className="hidden md:block md:text-gold">Quà biếu</NhanNho>
        <h1 className="font-heading text-3xl md:mt-2 md:text-5xl">Hộp quà</h1>
        <p className="text-sm text-stone-600 md:hidden">Tiết kiệm hơn mua lẻ.</p>
      </div>

      {hops.length === 0 && <p className="px-4 py-16 text-center text-stone-600">Chưa có hộp quà nào.</p>}

      {/* Máy tính (C): khối ảnh + nội dung đổi bên xen kẽ. */}
      <div className="hidden md:block">
        {hops.map((h, i) => (
          <section key={h.slug} className="mx-auto mt-14 grid khung-cua-hang grid-cols-2 items-center gap-10 px-4">
            <Link href={`/hop-qua/${h.slug}`} aria-hidden tabIndex={-1} className={cn(i % 2 === 1 && "order-2")}>
              <Anh src={h.anh.url} alt="" co="lon" className="aspect-[4/3]" />
            </Link>
            <div>
              <h2 className="font-heading text-4xl">
                <Link href={`/hop-qua/${h.slug}`} className="hover:underline">
                  {h.ten}
                </Link>
              </h2>
              <p className="mt-2 text-stone-600">{h.moTa}</p>
              <div className="mt-5">
                <ThanhPhanHop hop={h} />
              </div>
              <div className="mt-6 flex items-center gap-5">
                <ChiTietGiaHop hop={h} nguongSapHet={cauHinh.nguongSapHet} />
                <NutMuaHopQua hop={h} nhanDon={cauHinh.nhanDon} className="ml-auto" />
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Điện thoại (M2): thẻ ngang. */}
      <div className="mt-4 space-y-4 px-4 md:hidden">
        {hops.map((h) => (
          <Link key={h.slug} href={`/hop-qua/${h.slug}`} className="flex gap-3 bg-cream-deep">
            <Anh src={h.anh.url} alt="" co="nho" className="h-32 w-28 shrink-0" />
            <div className="py-3 pr-3">
              <h2 className="font-heading text-lg leading-snug">{h.ten}</h2>
              <p className="mt-1 text-xs text-stone-600">{h.thanhPhan.length} món</p>
              <div className="mt-2">
                <GiaHopQua hop={h} />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
