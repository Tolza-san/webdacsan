import { count, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormGanGiaoDich } from "@/components/admin/giao-dich/form-gan-giao-dich";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { donHang, giaoDichChuyenKhoan } from "@/db/schema";
import { TEN_KET_QUA_DOI_SOAT } from "@/lib/don-hang/nhan";
import { dinhDangTien } from "@/lib/dinh-dang";
import { yeuCauAdmin } from "@/lib/quyen";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Giao dịch" };

const GIO_VN = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
const TAB = [
  { ma: "chua_khop", ten: "Chưa khớp" },
  { ma: "tat_ca", ten: "Tất cả" },
] as const;
type Tab = (typeof TAB)[number]["ma"];
/** [P2] phân trang khi số giao dịch lớn. */
const TOI_DA = 200;

/** Giao dịch chuyển khoản (mục 12): danh sách chưa khớp để gán tay vào đơn, và toàn bộ giao dịch. */
export default function TrangGiaoDich({ searchParams }: PageProps<"/admin/giao-dich">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Giao dịch chuyển khoản</h1>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DanhSach({ searchParams }: Pick<PageProps<"/admin/giao-dich">, "searchParams">) {
  await yeuCauAdmin();
  const sp = await searchParams;
  const tab: Tab = sp.tab === "tat_ca" ? "tat_ca" : "chua_khop";
  const db = getDb();
  const [[{ soChuaKhop }], [{ soTatCa }], ds] = await Promise.all([
    db.select({ soChuaKhop: count() }).from(giaoDichChuyenKhoan).where(eq(giaoDichChuyenKhoan.ketQua, "chua_khop")),
    db.select({ soTatCa: count() }).from(giaoDichChuyenKhoan),
    db
      .select({
        id: giaoDichChuyenKhoan.id,
        soTien: giaoDichChuyenKhoan.soTien,
        noiDung: giaoDichChuyenKhoan.noiDung,
        thoiDiem: giaoDichChuyenKhoan.thoiDiem,
        ketQua: giaoDichChuyenKhoan.ketQua,
        ghiChu: giaoDichChuyenKhoan.ghiChu,
        maDon: donHang.maDon,
      })
      .from(giaoDichChuyenKhoan)
      .leftJoin(donHang, eq(donHang.id, giaoDichChuyenKhoan.donId))
      .where(tab === "chua_khop" ? eq(giaoDichChuyenKhoan.ketQua, "chua_khop") : undefined)
      .orderBy(desc(giaoDichChuyenKhoan.thoiDiem), desc(giaoDichChuyenKhoan.id))
      .limit(TOI_DA),
  ]);
  const soTheoTab: Record<Tab, number> = { chua_khop: soChuaKhop, tat_ca: soTatCa };

  return (
    <div className="mt-4 space-y-4">
      <nav aria-label="Lọc giao dịch" className="flex gap-1 overflow-x-auto border-b">
        {TAB.map((t) => (
          <Link
            key={t.ma}
            href={t.ma === "chua_khop" ? "/admin/giao-dich" : `/admin/giao-dich?tab=${t.ma}`}
            aria-current={t.ma === tab ? "page" : undefined}
            className={cn("shrink-0 border-b-2 px-3 py-2 text-sm", t.ma === tab ? "border-foreground font-medium" : "border-transparent text-muted-foreground")}
          >
            {t.ten} <span className="text-xs">({soTheoTab[t.ma]})</span>
          </Link>
        ))}
      </nav>

      {tab === "chua_khop" && (
        <p className="text-sm text-muted-foreground">
          Giao dịch có nội dung không chứa Mã đơn nào. Đối chiếu số tiền và nội dung với đơn đang chờ, rồi gán tay: đủ tiền thì đơn được xác nhận
          ngay, còn lại đơn được đánh dấu Cần kiểm tra.
        </p>
      )}

      {ds.length === 0 ? (
        <p className="text-muted-foreground">{tab === "chua_khop" ? "Không có giao dịch chưa khớp." : "Chưa có giao dịch nào."}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Thời điểm</TableHead>
              <TableHead className="text-right">Số tiền</TableHead>
              <TableHead>Nội dung</TableHead>
              <TableHead>Kết quả</TableHead>
              <TableHead>{tab === "chua_khop" ? "Gán vào đơn" : "Đơn"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ds.map((g) => (
              <TableRow key={g.id} className="align-top">
                <TableCell className="whitespace-nowrap">{GIO_VN.format(g.thoiDiem)}</TableCell>
                <TableCell className="text-right font-medium whitespace-nowrap">{dinhDangTien(g.soTien)}</TableCell>
                <TableCell className="max-w-72 whitespace-normal break-words">
                  {g.noiDung}
                  {g.ghiChu && <span className="block text-xs text-muted-foreground">{g.ghiChu}</span>}
                </TableCell>
                <TableCell>
                  <Badge variant={g.ketQua === "can_kiem_tra" ? "destructive" : g.ketQua === "chua_khop" ? "secondary" : "outline"}>
                    {TEN_KET_QUA_DOI_SOAT[g.ketQua]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {g.ketQua === "chua_khop" ? (
                    <FormGanGiaoDich giaoDichId={g.id} soTien={g.soTien} />
                  ) : g.maDon ? (
                    <Link href={`/admin/don-hang/${g.maDon}`} className="font-mono underline-offset-4 hover:underline">
                      {g.maDon}
                    </Link>
                  ) : (
                    "—"
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {ds.length === TOI_DA && <p className="text-sm text-muted-foreground">Chỉ hiện {TOI_DA} giao dịch gần nhất.</p>}
    </div>
  );
}
