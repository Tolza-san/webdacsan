import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NoiDungChinhSach } from "@/components/cua-hang/trang-chinh-sach";
import { TRANG_CHINH_SACH, trangTheoDuongDan } from "@/lib/chinh-sach";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb } from "@/lib/seo/json-ld";

const tim = (trang: string) => trangTheoDuongDan(`/chinh-sach/${trang}`);

export function generateStaticParams() {
  return TRANG_CHINH_SACH.filter((t) => t.duongDan.startsWith("/chinh-sach/")).map((t) => ({
    trang: t.duongDan.slice("/chinh-sach/".length),
  }));
}

export async function generateMetadata({ params }: PageProps<"/chinh-sach/[trang]">): Promise<Metadata> {
  const t = tim((await params).trang);
  return t
    ? { title: t.tieuDe, alternates: { canonical: t.duongDan }, openGraph: openGraphTrang(t.duongDan) }
    : {};
}

export default function TrangChinhSachPage({ params }: PageProps<"/chinh-sach/[trang]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/chinh-sach/[trang]">, "params">) {
  const t = tim((await params).trang);
  if (!t) notFound();
  return (
    <>
      <JsonLd data={jsonLdBreadcrumb(getEnv().APP_URL, [{ ten: t.tieuDe, duongDan: t.duongDan }])} />
      <NoiDungChinhSach trang={t.trang} />
    </>
  );
}
