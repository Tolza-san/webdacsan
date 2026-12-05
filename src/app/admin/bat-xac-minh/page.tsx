import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CaiDatHaiBuoc } from "@/components/admin/hai-buoc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { tinhTrangAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Bật xác minh 2 bước" };

/** Production bắt buộc admin bật xác minh 2 bước trước khi vào trang quản trị (mục 8). */
export default function TrangBatXacMinh() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <Suspense>
        <NoiDung />
      </Suspense>
    </div>
  );
}

async function NoiDung() {
  const tt = await tinhTrangAdmin();
  if (tt.loai === "chua_dang_nhap") redirect("/admin/dang-nhap");
  if (tt.loai === "khong_co_quyen") redirect("/admin/dang-nhap?loi=khong-co-quyen");
  if (tt.loai === "can_xac_minh") redirect("/admin/xac-minh");
  // Đã bật rồi (hoặc không bắt buộc): bật thêm ở Cài đặt → Bảo mật.
  if (tt.loai === "ok") redirect(tt.haiBuoc === "bat" ? "/admin" : "/admin/cai-dat");
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Bật xác minh 2 bước</CardTitle>
        <CardDescription>Bắt buộc với tài khoản quản trị. {tt.nd.email}</CardDescription>
      </CardHeader>
      <CardContent>
        <CaiDatHaiBuoc sauKhiXong="vao_admin" coDangXuat />
      </CardContent>
    </Card>
  );
}
