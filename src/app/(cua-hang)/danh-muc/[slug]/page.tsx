import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BangTieuDe } from "@/components/cua-hang/bang-tieu-de";
import { LuoiDacSan } from "@/components/cua-hang/the-dac-san";
import { slugDanhMucHien, trangDanhMuc } from "@/lib/danh-muc-hang/xem";
import { layDanhMucHang } from "@/lib/doc-du-lieu";

export async function generateStaticParams() {
  const slugs = slugDanhMucHien(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export async function generateMetadata({ params }: PageProps<"/danh-muc/[slug]">): Promise<Metadata> {
  const t = trangDanhMuc(await layDanhMucHang(), (await params).slug);
  if (!t) return {};
  return {
    title: t.danhMuc.seoTitle ?? t.danhMuc.ten,
    description: t.danhMuc.seoDesc ?? `${t.danhMuc.ten}: đặc sản ba miền, gói làm quà.`,
  };
}

export default function TrangDanhMuc({ params }: PageProps<"/danh-muc/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/danh-muc/[slug]">, "params">) {
  const t = trangDanhMuc(await layDanhMucHang(), (await params).slug);
  if (!t) notFound();
  return (
    <>
      <BangTieuDe nhan="Mua lẻ" tieuDe={t.danhMuc.ten} cacDanhMuc={t.cacDanhMuc} danhMucDangChon={t.danhMuc.slug} />
      <div className="mx-auto mt-4 max-w-6xl px-4 md:mt-10">
        <LuoiDacSan dacSan={t.dacSan} />
      </div>
    </>
  );
}
