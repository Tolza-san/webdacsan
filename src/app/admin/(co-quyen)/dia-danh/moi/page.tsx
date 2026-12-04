import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormDiaDanh } from "@/components/admin/san-pham/form-dia-danh";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Thêm Địa danh" };

export default function TrangThemDiaDanh() {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/dia-danh" className="text-muted-foreground hover:underline">
          ← Địa danh
        </Link>
      </p>
      <h1 className="mb-6 text-2xl font-semibold">Thêm Địa danh</h1>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  return (
    <FormDiaDanh
      id={null}
      soDacSan={0}
      giaTriDau={{ ten: "", slug: "", mien: "nam", moTaNgan: "", gioiThieu: "", anhBia: "", seoTitle: null, seoDesc: null }}
    />
  );
}
