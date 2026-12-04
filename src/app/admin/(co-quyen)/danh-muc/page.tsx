import type { Metadata } from "next";
import { Suspense } from "react";
import { QuanLyDanhMuc } from "@/components/admin/san-pham/quan-ly-danh-muc";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Danh mục" };

export default function TrangDanhMuc() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Danh mục</h1>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  const dm = await taiDanhMucHang(getDb());
  return (
    <QuanLyDanhMuc
      ds={dm.danhMuc.map((d) => ({
        id: d.id,
        ten: d.ten,
        slug: d.slug,
        seoTitle: d.seoTitle,
        seoDesc: d.seoDesc,
        soDacSan: dm.dacSan.filter((x) => x.danhMucId === d.id).length,
      }))}
    />
  );
}
