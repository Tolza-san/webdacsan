import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NutAnDanh } from "@/components/admin/nut-an-danh";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { dinhDangTien } from "@/lib/dinh-dang";
import { danhSachKhachHang, SO_KHACH_MOI_TRANG } from "@/lib/quan-tri/khach-hang";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Khách hàng" };

const NGAY_VN = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });

export default function TrangKhachHang({ searchParams }: PageProps<"/admin/khach-hang">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Khách hàng</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Gom theo email, từ đơn hàng và tài khoản. Tổng chi tiêu chỉ tính đơn Đã thanh toán (không tính đơn Đã hoàn tiền).
      </p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DanhSach({ searchParams }: Pick<PageProps<"/admin/khach-hang">, "searchParams">) {
  await yeuCauAdmin();
  const sp = await searchParams;
  const mot = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const boLoc = { q: mot("q"), trang: Number(mot("trang") ?? 1) || 1 };
  const kq = await danhSachKhachHang(getDb(), boLoc);
  const link = (trang: number) => {
    const p = new URLSearchParams();
    if (boLoc.q) p.set("q", boLoc.q);
    if (trang > 1) p.set("trang", String(trang));
    return `/admin/khach-hang?${p}`;
  };

  return (
    <div className="mt-4 space-y-4">
      <form className="flex flex-wrap items-end gap-2" action="/admin/khach-hang">
        <label className="grid gap-1 text-sm">
          Tìm
          <Input name="q" defaultValue={boLoc.q} placeholder="Email, tên, SĐT" className="w-64" />
        </label>
        <button type="submit" className="h-8 rounded-lg border px-3 text-sm hover:bg-muted">
          Tìm
        </button>
      </form>

      {kq.khach.length === 0 ? (
        <p className="text-muted-foreground">Không có khách nào.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead>SĐT</TableHead>
              <TableHead>Tài khoản</TableHead>
              <TableHead className="text-right">Số đơn</TableHead>
              <TableHead className="text-right">Tổng chi tiêu</TableHead>
              <TableHead>Khuyến mãi</TableHead>
              <TableHead>Đơn gần nhất</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {kq.khach.map((k) => (
              <TableRow key={k.email}>
                <TableCell className="font-medium">
                  {k.email}
                  {k.choAnDanh && (
                    <Badge variant="outline" className="ml-2">
                      Chờ ẩn danh
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{k.hoTen ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap">{k.sdt ?? "—"}</TableCell>
                <TableCell>{k.coTaiKhoan ? <Badge variant="secondary">Có</Badge> : <span className="text-muted-foreground">Không</span>}</TableCell>
                <TableCell className="text-right">{k.soDon}</TableCell>
                <TableCell className="text-right">{dinhDangTien(k.tongChiTieu)}</TableCell>
                <TableCell>{k.nhanKhuyenMai ? <Badge variant="outline">Đồng ý</Badge> : <span className="text-muted-foreground">Không</span>}</TableCell>
                <TableCell className="whitespace-nowrap">{k.donGanNhat ? NGAY_VN.format(k.donGanNhat) : "—"}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {k.soDon > 0 && (
                    <Link
                      href={`/admin/don-hang?${new URLSearchParams({ tab: "tat_ca", q: k.email })}`}
                      className="whitespace-nowrap underline-offset-4 hover:underline"
                      aria-label={`Xem các đơn của ${k.email}`}
                    >
                      Xem các đơn
                    </Link>
                  )}
                  <NutAnDanh email={k.email} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {kq.tong > SO_KHACH_MOI_TRANG && (
        <div className="flex items-center gap-3 text-sm">
          {kq.trang > 1 && <Link href={link(kq.trang - 1)} className="underline">‹ Trang trước</Link>}
          <span>Trang {kq.trang} / {Math.ceil(kq.tong / SO_KHACH_MOI_TRANG)}</span>
          {kq.trang * SO_KHACH_MOI_TRANG < kq.tong && <Link href={link(kq.trang + 1)} className="underline">Trang sau ›</Link>}
        </div>
      )}
    </div>
  );
}
