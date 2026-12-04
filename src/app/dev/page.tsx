import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormLuiThoiGian, NutChayQuetQuaHan, NutGiaoDichKhongKhop } from "@/components/dev/cong-cu-dev";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getEnv } from "@/lib/env";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Công cụ dev", robots: { index: false } };

/** Công cụ dev (mục 15.2). Layout đã chặn production và yêu cầu admin; trang kiểm tra admin lần nữa. */
export default function TrangDev() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Công cụ dev</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Chỉ có ngoài production. Các nút giả lập SePay theo từng đơn nằm trong trang chi tiết đơn của admin.
      </p>
      <Suspense fallback={<p className="mt-6">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  const coKhoa = Boolean(getEnv().SEPAY_WEBHOOK_KEY);
  return (
    <div className="mt-6 grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Hộp thư dev</CardTitle>
          <CardDescription>Email và tin Telegram không gửi thật mà lưu vào log.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dev/hop-thu" className="underline underline-offset-4">Mở hộp thư dev</Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Giả lập SePay</CardTitle>
          <CardDescription>
            Gọi chính endpoint webhook với nội dung không chứa Mã đơn: giao dịch vào danh sách{" "}
            <Link href="/admin/giao-dich" className="underline underline-offset-4">Giao dịch chưa khớp</Link>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {coKhoa ? (
            <NutGiaoDichKhongKhop />
          ) : (
            <p className="text-sm">
              Chưa đặt <code>SEPAY_WEBHOOK_KEY</code>: thêm <code>SEPAY_WEBHOOK_KEY=khoa-dev-bat-ky</code> vào <code>.env.local</code> rồi
              khởi động lại dev server.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tác vụ định kỳ: huỷ đơn quá hạn</CardTitle>
          <CardDescription>
            Huỷ mọi đơn VietQR chưa thanh toán đã quá Hạn thanh toán, cộng lại tồn kho, gửi email “đã huỷ” (như /api/cron/huy-qua-han).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NutChayQuetQuaHan />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lùi thời gian</CardTitle>
          <CardDescription>Dời thời điểm đặt và Hạn thanh toán của một đơn về trước 25 giờ; ghi nhật ký “dev: lùi thời gian”.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormLuiThoiGian />
        </CardContent>
      </Card>
    </div>
  );
}
