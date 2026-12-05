import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormXacMinh } from "@/components/admin/hai-buoc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { tinhTrangAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Xác minh 2 bước" };

/** Bước 2 khi đăng nhập admin (mục 8): sau OTP qua email, nhập mã từ app xác thực. */
export default function TrangXacMinh() {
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
  if (tt.loai === "can_cai_dat") redirect("/admin/bat-xac-minh");
  if (tt.loai === "ok") redirect("/admin");
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Xác minh 2 bước</CardTitle>
        <CardDescription>{tt.nd.email}</CardDescription>
      </CardHeader>
      <CardContent>
        <FormXacMinh />
      </CardContent>
    </Card>
  );
}
