import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { dinhDangGio, dinhDangNgay } from "@/lib/dinh-dang";
import { danhSachChinhSach, sangDoanUrl } from "@/lib/quan-tri/chinh-sach";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Chính sách" };

export default function TrangChinhSachAdmin() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Chính sách</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Mỗi lần xuất bản tạo một phiên bản mới, có hiệu lực ngay. Phiên bản đã xuất bản không sửa hay xoá được.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach />
      </Suspense>
    </>
  );
}

async function DanhSach() {
  await yeuCauAdmin();
  const ds = await danhSachChinhSach(getDb());
  return (
    <Table className="mt-4">
      <TableHeader>
        <TableRow>
          <TableHead>Trang</TableHead>
          <TableHead className="text-right">Phiên bản hiện hành</TableHead>
          <TableHead>Hiệu lực từ (giờ VN)</TableHead>
          <TableHead className="text-right">Số phiên bản</TableHead>
          <TableHead>
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ds.map((t) => (
          <TableRow key={t.trang}>
            <TableCell>
              <Link href={t.duongDan} className="font-medium underline-offset-4 hover:underline">
                {t.tieuDe}
              </Link>
            </TableCell>
            <TableCell className="text-right tabular-nums">{t.soPhienBan ?? "—"}</TableCell>
            <TableCell className="text-sm">
              {t.ngayHieuLuc ? `${dinhDangNgay(t.ngayHieuLuc)} ${dinhDangGio(t.ngayHieuLuc)}` : "Chưa có"}
            </TableCell>
            <TableCell className="text-right tabular-nums">{t.soLuong}</TableCell>
            <TableCell className="text-right">
              <Link
                href={`/admin/chinh-sach/${sangDoanUrl(t.trang)}`}
                className="underline-offset-4 hover:underline"
                aria-label={`Soạn ${t.tieuDe}`}
              >
                Soạn
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
