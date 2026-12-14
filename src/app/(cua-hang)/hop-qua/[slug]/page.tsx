import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Anh } from "@/components/cua-hang/anh";
import { DuongDan } from "@/components/cua-hang/duong-dan";
import { ChiTietGiaHop, NutMuaHopQua, ThanhPhanHop } from "@/components/cua-hang/khoi-hop-qua";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { chiTietHopQua, slugHopQua } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { catMoTa, openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb, jsonLdHopQua, laAnhRaster } from "@/lib/seo/json-ld";

export async function generateStaticParams() {
  const slugs = slugHopQua(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export async function generateMetadata({ params }: PageProps<"/hop-qua/[slug]">): Promise<Metadata> {
  const hop = chiTietHopQua(await layDanhMucHang(), (await params).slug);
  if (!hop) return {};
  const duongDan = `/hop-qua/${hop.slug}`;
  return {
    title: hop.seoTitle ?? hop.ten,
    description: hop.seoDesc ?? catMoTa(hop.moTa),
    alternates: { canonical: duongDan },
    // Ảnh OG = ảnh chính khi là ảnh raster; ảnh SVG (ảnh mẫu) thì dùng thẻ ./opengraph-image.
    openGraph: openGraphTrang(duongDan, laAnhRaster(hop.anh.url) ? hop.anh : null),
    robots: hop.dangBan ? undefined : { index: false },
  };
}

export default function TrangChiTietHopQua({ params }: PageProps<"/hop-qua/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/hop-qua/[slug]">, "params">) {
  const [dm, cauHinh] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const hop = chiTietHopQua(dm, (await params).slug);
  if (!hop) notFound();
  const goc = getEnv().APP_URL;
  const duongDan = [
    { ten: "Hộp quà", duongDan: "/hop-qua" },
    { ten: hop.ten, duongDan: `/hop-qua/${hop.slug}` },
  ];
  const jsonLd = [jsonLdHopQua({ goc, tenCuaHang: cauHinh.tenCuaHang, hop }), jsonLdBreadcrumb(goc, duongDan)];

  return (
    // Điện thoại: ảnh cao theo màn hình (vuông khi đủ chỗ, thấp tới 12rem ở máy thấp) và mô tả cắt 2 dòng,
    // để nút mua nằm trong màn hình đầu kể cả iPhone 14 có dải "Cửa hàng sắp mở bán". Chọn từ bản thô
    // (nhánh prototype/hop-qua-nut-mua, phương án A).
    <div className="mx-auto grid khung-cua-hang gap-4 [--cao-anh:clamp(12rem,calc(100svh-26rem),100vw)] md:grid-cols-2 md:gap-10 md:px-4 md:py-10">
      <JsonLd data={jsonLd} />
      <DuongDan muc={duongDan} className="md:col-span-2 md:-mb-4" />
      <Anh src={hop.anh.url} alt={hop.anh.alt} co="lon" uuTien className="h-(--cao-anh) md:h-auto md:aspect-[4/5]" />
      <div className="px-4 md:px-0">
        <NhanNho>Hộp quà</NhanNho>
        <h1 className="mt-2 font-heading text-2xl md:text-4xl">{hop.ten}</h1>
        {/* Bản cắt 2 dòng chỉ để nhìn; trình đọc màn hình đọc bản đầy đủ ở mục "Giới thiệu" bên dưới. */}
        <p aria-hidden="true" className="mt-2 line-clamp-2 text-sm text-stone-600 md:hidden">
          {hop.moTa}
        </p>
        <p className="mt-2 hidden text-base text-stone-600 md:block">{hop.moTa}</p>
        <div className="mt-4">
          <ChiTietGiaHop hop={hop} nguongSapHet={cauHinh.nguongSapHet} />
        </div>
        <NutMuaHopQua hop={hop} nhanDon={cauHinh.nhanDon} className="mt-4 w-full rounded-full md:w-auto md:rounded-none" />
        <h2 className="mt-8 font-heading text-lg md:text-2xl">Trong hộp có</h2>
        <div className="mt-3">
          <ThanhPhanHop hop={hop} />
        </div>
        <section className="md:hidden">
          <h2 className="mt-8 font-heading text-lg">Giới thiệu</h2>
          <p className="mt-2 text-sm text-stone-600">{hop.moTa}</p>
        </section>
      </div>
    </div>
  );
}
