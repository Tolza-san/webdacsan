import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NutDieuChinh } from "@/components/admin/ton-kho/form-dieu-chinh";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { yeuCauAdmin } from "@/lib/quyen";
import { danhSachTonKho, lichSuTonKho, TEN_LY_DO } from "@/lib/ton-kho/ton-kho";

export const metadata: Metadata = { title: "Tồn kho" };

const GIO_VN = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

/** Tồn kho (mục 3.3): điều chỉnh có lý do và Nhật ký tồn kho. `?qc=<id>`: lọc nhật ký theo một Quy cách. */
export default function TrangTonKho({ searchParams }: PageProps<"/admin/ton-kho">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Tồn kho</h1>
      <p className="mt-1 text-sm text-muted-foreground">Mọi thay đổi tồn kho (đặt đơn, huỷ đơn, điều chỉnh) đều ghi vào nhật ký bên dưới.</p>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <NoiDung searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NoiDung({ searchParams }: Pick<PageProps<"/admin/ton-kho">, "searchParams">) {
  await yeuCauAdmin();
  const sp = await searchParams;
  const qc = typeof sp.qc === "string" && /^\d+$/.test(sp.qc) ? Number(sp.qc) : undefined;
  const db = getDb();
  const [ds, nhatKy, { nguongSapHet }] = await Promise.all([danhSachTonKho(db), lichSuTonKho(db, { quyCachId: qc }), layCauHinh()]);
  const dangLoc = qc ? ds.find((d) => d.quyCachId === qc) : undefined;

  return (
    <div className="mt-4 space-y-8">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Đặc sản</TableHead>
            <TableHead>Quy cách</TableHead>
            <TableHead className="text-right">Tồn kho</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {ds.map((d) => (
            <TableRow key={d.quyCachId} className={d.quyCachId === qc ? "bg-muted" : undefined}>
              <TableCell>
                {d.dacSan}
                {!d.dangBan && <span className="text-muted-foreground"> (Ẩn)</span>}
              </TableCell>
              <TableCell>{d.quyCach}</TableCell>
              <TableCell className="text-right">
                {d.tonKho <= nguongSapHet && (
                  <Badge variant={d.tonKho === 0 ? "destructive" : "outline"} className="mr-2">
                    {d.tonKho === 0 ? "Hết" : "Sắp hết"}
                  </Badge>
                )}
                {d.tonKho}
              </TableCell>
              <TableCell className="whitespace-nowrap text-right">
                <Link href={`/admin/ton-kho?qc=${d.quyCachId}#nhat-ky`} className="mr-3 text-sm underline-offset-4 hover:underline">
                  Nhật ký
                </Link>
                <NutDieuChinh quyCachId={d.quyCachId} ten={`${d.dacSan} · ${d.quyCach}`} tonKho={d.tonKho} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <section id="nhat-ky" className="scroll-mt-4">
        <h2 className="text-lg font-semibold">
          Nhật ký tồn kho{dangLoc && `: ${dangLoc.dacSan} · ${dangLoc.quyCach}`}
        </h2>
        {qc && (
          <Link href="/admin/ton-kho#nhat-ky" className="text-sm underline-offset-4 hover:underline">
            Xem tất cả
          </Link>
        )}
        {nhatKy.length === 0 ? (
          <p className="mt-2 text-muted-foreground">Chưa có thay đổi nào.</p>
        ) : (
          <Table className="mt-2">
            <TableHeader>
              <TableRow>
                <TableHead>Thời điểm</TableHead>
                <TableHead>Quy cách</TableHead>
                <TableHead>Lý do</TableHead>
                <TableHead className="text-right">Số cũ → mới</TableHead>
                <TableHead>Người làm</TableHead>
                <TableHead>Ghi chú</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {nhatKy.map((n) => (
                <TableRow key={n.id}>
                  <TableCell className="whitespace-nowrap">{GIO_VN.format(n.thoiDiem)}</TableCell>
                  <TableCell>
                    {n.dacSan} · {n.quyCach}
                  </TableCell>
                  <TableCell>{TEN_LY_DO[n.lyDo]}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {n.soCu} → {n.soMoi}{" "}
                    <span className={n.soMoi > n.soCu ? "text-emerald-700" : "text-destructive"}>
                      ({n.soMoi > n.soCu ? "+" : ""}
                      {n.soMoi - n.soCu})
                    </span>
                  </TableCell>
                  <TableCell>{n.nguoiLam.startsWith("admin:") ? "Admin" : n.nguoiLam === "khach" ? "Khách" : "Hệ thống"}</TableCell>
                  <TableCell>{n.ghiChu ?? (n.donId ? `Đơn #${n.donId}` : "")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
