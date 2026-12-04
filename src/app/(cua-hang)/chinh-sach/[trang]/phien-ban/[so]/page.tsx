import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/cua-hang/markdown";
import { getDb } from "@/db";
import { phienBanChinhSach } from "@/db/schema";
import { TRANG_CHINH_SACH, trangTheoDuongDan } from "@/lib/chinh-sach";
import { dinhDangNgay } from "@/lib/dinh-dang";
import { TAG } from "@/lib/doc-du-lieu";

export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return TRANG_CHINH_SACH.filter((t) => t.duongDan.startsWith("/chinh-sach/")).map((t) => ({
    trang: t.duongDan.slice("/chinh-sach/".length),
    so: "1",
  }));
}

/** Một phiên bản cụ thể (link trong email dẫn tới đúng bản khách đã đồng ý). Phiên bản đã xuất bản không đổi. */
async function layPhienBan(trang: string, so: number) {
  "use cache";
  cacheLife("max");
  cacheTag(TAG.chinhSach);
  const [ban] = await getDb()
    .select()
    .from(phienBanChinhSach)
    .where(and(eq(phienBanChinhSach.trang, trang as never), eq(phienBanChinhSach.soPhienBan, so)));
  return ban ?? null;
}

export default function TrangPhienBan({ params }: PageProps<"/chinh-sach/[trang]/phien-ban/[so]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/chinh-sach/[trang]/phien-ban/[so]">, "params">) {
  const { trang, so } = await params;
  const t = trangTheoDuongDan(`/chinh-sach/${trang}`);
  const soPb = Number(so);
  // Giới hạn số phiên bản để URL lạ không tạo vô số mục cache.
  if (!t || !Number.isInteger(soPb) || soPb < 1 || soPb > 1_000) notFound();
  const ban = await layPhienBan(t.trang, soPb);
  if (!ban) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 md:py-16">
      <h1 className="font-heading text-3xl md:text-5xl">{t.tieuDe}</h1>
      <p className="mt-3 text-sm text-stone-600">
        Phiên bản {ban.soPhienBan} · Hiệu lực từ ngày {dinhDangNgay(ban.ngayHieuLuc)}
      </p>
      <div className="mt-8">
        <Markdown>{ban.noiDung}</Markdown>
      </div>
    </article>
  );
}
