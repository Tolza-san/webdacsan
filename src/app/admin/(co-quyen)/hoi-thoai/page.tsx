import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TuLamMoi } from "@/components/admin/hoi-thoai/tu-lam-moi";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { dinhDangGio, dinhDangNgay } from "@/lib/dinh-dang";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { danhSachHoiThoai, tenKhach } from "@/lib/hoi-thoai/hoi-thoai";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Hội thoại" };

export default function TrangHoiThoai() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Hội thoại</h1>
      <p className="mt-1 text-sm text-muted-foreground">Tin khách nhắn từ nút &ldquo;Nhắn tin cho Cửa hàng&rdquo;. Hội thoại có tin chưa xem nằm trên cùng.</p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach />
      </Suspense>
    </>
  );
}

async function DanhSach() {
  await yeuCauAdmin();
  const [ds, cauHinh] = await Promise.all([danhSachHoiThoai(getDb()), layCauHinh()]);
  return (
    <>
      <TuLamMoi giay={10} />
      {!cauHinh.batChat && (
        <Alert className="mt-4">
          <AlertDescription>
            Đang tắt nhắn tin: khách không thấy nút nhắn tin. Bật ở{" "}
            <Link href="/admin/cai-dat" className="underline">
              Cài đặt
            </Link>
            .
          </AlertDescription>
        </Alert>
      )}
      {ds.length === 0 ? (
        <p className="mt-6 text-muted-foreground">Chưa có Hội thoại nào.</p>
      ) : (
        <Table className="mt-4">
          <TableHeader>
            <TableRow>
              <TableHead>Khách</TableHead>
              <TableHead>Tin cuối</TableHead>
              <TableHead>Lúc (giờ VN)</TableHead>
              <TableHead>Chưa xem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ds.map((h) => (
              <TableRow key={h.id} className={h.chuaXem > 0 ? "font-medium" : undefined}>
                <TableCell>
                  <Link href={`/admin/hoi-thoai/${h.id}`} className="underline-offset-4 hover:underline">
                    {tenKhach(h)}
                  </Link>
                </TableCell>
                <TableCell className="max-w-md truncate">
                  {h.tinCuoi && (
                    <>
                      {h.tinCuoi.tu === "cua_hang" && <span className="text-muted-foreground">Cửa hàng: </span>}
                      {h.tinCuoi.noiDung}
                    </>
                  )}
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  {dinhDangNgay(h.tinCuoiLuc)} {dinhDangGio(h.tinCuoiLuc)}
                </TableCell>
                <TableCell>{h.chuaXem > 0 && <Badge>{h.chuaXem} tin mới</Badge>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
