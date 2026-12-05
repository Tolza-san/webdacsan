import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormDiaDanh } from "@/components/admin/san-pham/form-dia-danh";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Sửa Địa danh" };

export default function TrangSuaDiaDanh({ params }: PageProps<"/admin/dia-danh/[id]">) {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/dia-danh" className="text-muted-foreground hover:underline">
          ← Địa danh
        </Link>
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung params={params} />
      </Suspense>
    </>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/dia-danh/[id]">, "params">) {
  await yeuCauAdmin();
  const { id } = await params;
  const dm = await taiDanhMucHang(getDb());
  const d = dm.diaDanh.find((x) => String(x.id) === id);
  if (!d) notFound();
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">{d.ten}</h1>
      <FormDiaDanh
        key={d.capNhatLuc.getTime()}
        id={d.id}
        soDacSan={dm.dacSan.filter((x) => x.diaDanhId === d.id).length}
        giaTriDau={{
          ten: d.ten,
          slug: d.slug,
          mien: d.mien,
          moTaNgan: d.moTaNgan,
          gioiThieu: d.gioiThieu,
          anhBia: d.anhBia,
          seoTitle: d.seoTitle,
          seoDesc: d.seoDesc,
        }}
      />
    </>
  );
}
