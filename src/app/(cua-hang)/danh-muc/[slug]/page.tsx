import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BangTieuDe } from "@/components/cua-hang/bang-tieu-de";
import { LuoiDacSan } from "@/components/cua-hang/the-dac-san";
import { slugDanhMucHien, trangDanhMuc } from "@/lib/danh-muc-hang/xem";
import { layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb } from "@/lib/seo/json-ld";

export async function generateStaticParams() {
  const slugs = slugDanhMucHien(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export async function generateMetadata({ params }: PageProps<"/danh-muc/[slug]">): Promise<Metadata> {
  const t = trangDanhMuc(await layDanhMucHang(), (await params).slug);
  if (!t) return {};
  const duongDan = `/danh-muc/${t.danhMuc.slug}`;
  return {
    title: t.danhMuc.seoTitle ?? t.danhMuc.ten,
    description: t.danhMuc.seoDesc ?? `${t.danhMuc.ten}: đặc sản ba miền, gói làm quà.`,
    alternates: { canonical: duongDan },
    openGraph: openGraphTrang(duongDan),
  };
}

export default function TrangDanhMuc({ params }: PageProps<"/danh-muc/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/danh-muc/[slug]">, "params">) {
  const t = trangDanhMuc(await layDanhMucHang(), (await params).slug);
  if (!t) notFound();
  return (
    <>
      <JsonLd data={jsonLdBreadcrumb(getEnv().APP_URL, [{ ten: t.danhMuc.ten, duongDan: `/danh-muc/${t.danhMuc.slug}` }])} />
      <BangTieuDe nhan="Mua lẻ" tieuDe={t.danhMuc.ten} cacDanhMuc={t.cacDanhMuc} danhMucDangChon={t.danhMuc.slug} />
      <div className="mx-auto mt-4 khung-cua-hang px-4 md:mt-10">
        <LuoiDacSan dacSan={t.dacSan} />
      </div>
    </>
  );
}
