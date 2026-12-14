import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Anh } from "@/components/cua-hang/anh";
import { BangTieuDe } from "@/components/cua-hang/bang-tieu-de";
import { Markdown } from "@/components/cua-hang/markdown";
import { LuoiDacSan } from "@/components/cua-hang/the-dac-san";
import { slugDiaDanhHien, TEN_MIEN, trangDiaDanh } from "@/lib/danh-muc-hang/xem";
import { layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { catMoTa, openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb, laAnhRaster } from "@/lib/seo/json-ld";

export async function generateStaticParams() {
  const slugs = slugDiaDanhHien(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export async function generateMetadata({ params }: PageProps<"/dia-danh/[slug]">): Promise<Metadata> {
  const t = trangDiaDanh(await layDanhMucHang(), (await params).slug);
  if (!t) return {};
  const { diaDanh } = t;
  const duongDan = `/dia-danh/${diaDanh.slug}`;
  return {
    title: diaDanh.seoTitle ?? `Đặc sản ${diaDanh.ten}`,
    description: diaDanh.seoDesc ?? catMoTa(diaDanh.gioiThieu),
    alternates: { canonical: duongDan },
    // Ảnh bìa raster làm ảnh OG; ảnh mẫu SVG thì dùng ảnh OG mặc định.
    openGraph: openGraphTrang(
      duongDan,
      laAnhRaster(diaDanh.anhBia) ? { url: diaDanh.anhBia, alt: `Phong cảnh ${diaDanh.ten}` } : undefined,
    ),
  };
}

export default function TrangDiaDanh({ params }: PageProps<"/dia-danh/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/dia-danh/[slug]">, "params">) {
  const t = trangDiaDanh(await layDanhMucHang(), (await params).slug);
  if (!t) notFound();
  const { diaDanh } = t;
  return (
    <>
      <JsonLd
        data={jsonLdBreadcrumb(getEnv().APP_URL, [
          { ten: "Địa danh", duongDan: "/dia-danh" },
          { ten: `Đặc sản ${diaDanh.ten}`, duongDan: `/dia-danh/${diaDanh.slug}` },
        ])}
      />
      <BangTieuDe nhan={TEN_MIEN[diaDanh.mien]} tieuDe={`Đặc sản ${diaDanh.ten}`} cacDanhMuc={t.cacDanhMuc} />
      <section className="mx-auto mt-6 grid khung-cua-hang gap-6 px-4 md:mt-10 md:grid-cols-2 md:gap-10">
        <Anh src={diaDanh.anhBia} alt={`Phong cảnh ${diaDanh.ten}`} co="lon" uuTien className="aspect-video" />
        <Markdown>{diaDanh.gioiThieu}</Markdown>
      </section>
      <div className="mx-auto mt-10 khung-cua-hang px-4">
        <LuoiDacSan dacSan={t.dacSan} />
      </div>
    </>
  );
}
