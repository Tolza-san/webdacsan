import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Anh } from "@/components/cua-hang/anh";
import { DuongDan } from "@/components/cua-hang/duong-dan";
import { BoAnh } from "@/components/cua-hang/bo-anh";
import { KhuMua, KhuMuaTheoUrl, type KhuMuaProps } from "@/components/cua-hang/khu-mua";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { LuoiDacSan } from "@/components/cua-hang/the-dac-san";
import { chiTietDacSan, slugDacSan, TEN_MIEN } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { phiShipThapNhat } from "@/lib/phi-ship-hien-thi";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { catMoTa, openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb, jsonLdDacSan, laAnhRaster } from "@/lib/seo/json-ld";

export async function generateStaticParams() {
  const slugs = slugDacSan(await layDanhMucHang());
  // Cache Components cần ít nhất 1 tham số; DB rỗng thì dùng tham số giữ chỗ (trang trả 404).
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export async function generateMetadata({ params }: PageProps<"/dac-san/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ct = chiTietDacSan(await layDanhMucHang(), slug);
  if (!ct) return {};
  const duongDan = `/dac-san/${ct.slug}`;
  const anhChinh = ct.anh[0];
  return {
    title: ct.seoTitle ?? ct.ten,
    description: ct.seoDesc ?? catMoTa(ct.cauChuyen),
    alternates: { canonical: duongDan },
    // Ảnh OG = ảnh chính khi là ảnh raster; ảnh SVG (ảnh mẫu) thì dùng thẻ ./opengraph-image.
    openGraph: openGraphTrang(duongDan, anhChinh && laAnhRaster(anhChinh.url) ? anhChinh : null),
    // Đặc sản Ẩn vẫn mở được nhưng không lập chỉ mục (mục 11.1).
    robots: ct.dangBan ? undefined : { index: false },
  };
}

export default function TrangDacSan({ params }: PageProps<"/dac-san/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto min-h-svh khung-cua-hang" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/dac-san/[slug]">, "params">) {
  const { slug } = await params;
  const [dm, cauHinh] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const ct = chiTietDacSan(dm, slug);
  if (!ct) notFound();

  const [anhChinh, ...anhPhu] = ct.anh;
  const goc = getEnv().APP_URL;
  const duongDan = [
    { ten: ct.danhMuc.ten, duongDan: `/danh-muc/${ct.danhMuc.slug}` },
    { ten: ct.ten, duongDan: `/dac-san/${ct.slug}` },
  ];
  const jsonLd = [jsonLdDacSan({ goc, tenCuaHang: cauHinh.tenCuaHang, dacSan: ct }), jsonLdBreadcrumb(goc, duongDan)];
  const props: KhuMuaProps = {
    dacSan: {
      slug: ct.slug,
      ten: ct.ten,
      cauChuyen: ct.cauChuyen,
      nhan: ct.nhan,
      diaDanh: { slug: ct.diaDanh.slug, ten: ct.diaDanh.ten, tenMien: TEN_MIEN[ct.diaDanh.mien] },
      hopQuaChua: ct.hopQuaChua.map(({ slug, ten }) => ({ slug, ten })),
      quyCach: ct.quyCach.map(({ slug, ten, khoiLuongTinh, giaBan, giaGoc, tonKho }) => ({
        slug,
        ten,
        khoiLuongTinh,
        giaBan,
        giaGoc,
        tonKho,
      })),
    },
    nhanDon: cauHinh.nhanDon,
    nguongSapHet: cauHinh.nguongSapHet,
    phiShipTu: phiShipThapNhat(cauHinh.bangPhiShip),
    nguongMienPhi: cauHinh.nguongMienPhi,
  };

  return (
    <div className="mx-auto khung-cua-hang md:px-4 md:py-10">
      <JsonLd data={jsonLd} />
      <DuongDan muc={duongDan} className="mb-6" />
      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr] md:gap-12">
        <BoAnh anh={ct.anh} className="md:hidden" />
        <div className="hidden space-y-3 md:block">
          {anhChinh && (
            <Anh src={anhChinh.url} alt={anhChinh.alt} co="lon" uuTien className="aspect-[4/5]" />
          )}
          {anhPhu.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {anhPhu.map((a) => (
                <Anh key={a.url} src={a.url} alt={a.alt} className="aspect-square" />
              ))}
            </div>
          )}
        </div>

        {ct.dangBan ? (
          <Suspense fallback={<KhuMua key={ct.slug} {...props} />}>
            <KhuMuaTheoUrl key={ct.slug} {...props} />
          </Suspense>
        ) : (
          <div className="px-4 md:px-0">
            <NhanNho>{ct.diaDanh.ten}</NhanNho>
            <h1 className="mt-2 font-heading text-2xl md:text-4xl">{ct.ten}</h1>
            <p className="mt-4 inline-block bg-cream-deep px-4 py-2 text-sm">Tạm ngừng bán</p>
            <p className="mt-6 text-sm leading-relaxed">{ct.cauChuyen}</p>
          </div>
        )}
      </div>

      {ct.dangBan && ct.hopQuaChua.length > 0 && (
        <section className="mt-8 px-4 md:hidden">
          <h2 className="font-heading text-lg">Có trong hộp quà</h2>
          {ct.hopQuaChua.map((h) => (
            <Link key={h.slug} href={`/hop-qua/${h.slug}`} className="mt-2 flex items-center gap-3 bg-cream-deep p-2">
              <Anh src={h.anh.url} alt="" co="nho" className="size-12 shrink-0" />
              <span className="flex-1 text-sm">{h.ten}</span>
              <span className="text-sm">{dinhDangTien(h.gia)}</span>
            </Link>
          ))}
        </section>
      )}

      {ct.cungDiaDanh.length > 0 && (
        <section className="mt-16 px-4 md:px-0">
          <h2 className="mb-6 font-heading text-2xl md:text-3xl">Cũng từ {ct.diaDanh.ten}</h2>
          <LuoiDacSan dacSan={ct.cungDiaDanh} />
        </section>
      )}
    </div>
  );
}
