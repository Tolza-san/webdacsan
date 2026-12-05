import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BangThaoTac, NutSaoChepThongTinGiao } from "@/components/admin/don-hang/bang-thao-tac";
import { FormNguoiNhan } from "@/components/admin/don-hang/form-nguoi-nhan";
import { GiaLapSePay } from "@/components/admin/don-hang/gia-lap-sepay";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { danhSachTinh } from "@/lib/dia-gioi";
import { layDonAdmin, type DonAdmin } from "@/lib/don-hang/doc-don";
import { linkTraCuu, thaoTacHopLe } from "@/lib/don-hang/may-trang-thai";
import { TEN_KET_QUA_DOI_SOAT, TEN_PHUONG_THUC, TEN_TRANG_THAI_DON, TEN_TRANG_THAI_THANH_TOAN } from "@/lib/don-hang/nhan";
import { dinhDangCanNang, dinhDangTien } from "@/lib/dinh-dang";
import { devToolsEnabled, getEnv } from "@/lib/env";
import { quetDonQuaHanVaThongBao } from "@/lib/quan-tri/quet-qua-han";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Chi tiết đơn" };

const GIO_VN = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
const TEN_VUNG = { noi_tinh: "Nội tỉnh", noi_mien: "Nội miền", lien_mien: "Liên miền" } as const;

/** Nội dung "Sao chép thông tin giao" (mục 7). */
function thongTinGiao(d: DonAdmin) {
  const thuCod = d.phuongThuc === "cod" && d.trangThaiThanhToan === "chua_thanh_toan" ? d.tongTien : 0;
  return [
    `${d.hoTen} - ${d.sdt}`,
    `${d.diaChiChiTiet}, ${d.xaTen}, ${d.tinhTen}`,
    `Thu hộ (COD): ${dinhDangTien(thuCod)}`,
    `Cân nặng: ${dinhDangCanNang(d.canNangTinhPhiGram)}`,
    d.ghiChu ? `Ghi chú: ${d.ghiChu}` : null,
    `Mã đơn: ${d.maDon}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export default function TrangChiTietDon({ params }: PageProps<"/admin/don-hang/[maDon]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/don-hang/[maDon]">, "params">) {
  await yeuCauAdmin();
  const { maDon } = await params;
  // Quét trước khi dùng (mục 5.4): đơn này có thể vừa quá hạn.
  await quetDonQuaHanVaThongBao();
  const d = await layDonAdmin(maDon);
  if (!d) notFound();
  const env = getEnv();
  const choChuyenKhoan = d.phuongThuc === "vietqr" && d.trangThaiDon === "cho_xac_nhan" && d.trangThaiThanhToan === "chua_thanh_toan";
  const suaDuoc = d.trangThaiDon === "cho_xac_nhan" || d.trangThaiDon === "dang_chuan_bi";
  const link = d.hangVanChuyen && d.maVanDon ? linkTraCuu(d.hangVanChuyen, d.maVanDon) : null;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link href="/admin/don-hang" className="text-sm text-muted-foreground hover:underline">‹ Đơn hàng</Link>
        <h1 className="mt-1 font-mono text-2xl font-semibold">{d.maDon}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge>{TEN_TRANG_THAI_DON[d.trangThaiDon]}</Badge>
          <Badge variant="outline">{TEN_TRANG_THAI_THANH_TOAN[d.trangThaiThanhToan]}</Badge>
          <Badge variant="secondary">{TEN_PHUONG_THUC[d.phuongThuc]}</Badge>
          {d.canKiemTra && <Badge variant="destructive">Cần kiểm tra</Badge>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Đặt lúc {GIO_VN.format(d.taoLuc)}
          {choChuyenKhoan && d.hanThanhToan && (
            <> · Hạn thanh toán <strong className="text-foreground">{GIO_VN.format(d.hanThanhToan)}</strong> (quá hạn đơn tự huỷ)</>
          )}
        </p>
      </div>

      {d.canKiemTra && (
        <Alert variant="destructive">
          <AlertTitle>Cần kiểm tra: có khoản chuyển khoản không tự xác nhận được</AlertTitle>
          <AlertDescription>
            Xem mục Giao dịch bên dưới (thiếu tiền, tiền về sau khi huỷ, đơn đã trả…). Xử lý bằng: xác nhận đã nhận tiền, khôi phục đơn đã huỷ,
            hoặc hoàn tiền ngoài web; xong thì bấm “Đã xử lý” để gỡ cờ.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader><CardTitle>Thao tác</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <BangThaoTac maDon={d.maDon} thaoTac={thaoTacHopLe(d, "admin")} tongTien={d.tongTien} />
          <NutSaoChepThongTinGiao noiDung={thongTinGiao(d)} />
          {d.maVanDon && (
            <p className="text-sm">
              {d.hangVanChuyen} · {link ? <a href={link} target="_blank" rel="noopener noreferrer" className="underline">{d.maVanDon}</a> : d.maVanDon}
            </p>
          )}
          {d.soTienHoan !== null && <p className="text-sm">Đã hoàn {dinhDangTien(d.soTienHoan)}{d.ghiChuHoan ? ` · ${d.ghiChuHoan}` : ""}</p>}
        </CardContent>
      </Card>

      {(d.phuongThuc === "vietqr" || d.giaoDich.length > 0) && (
        <Card>
          <CardHeader><CardTitle>Giao dịch</CardTitle></CardHeader>
          <CardContent>
            {d.giaoDich.length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có giao dịch chuyển khoản nào gắn với đơn.</p>
            ) : (
              <ul className="divide-y text-sm">
                {d.giaoDich.map((g) => (
                  <li key={g.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                    <div className="min-w-0">
                      <span className="text-muted-foreground">{GIO_VN.format(g.thoiDiem)}</span> ·{" "}
                      <span className="break-all">“{g.noiDung}”</span>
                      {g.ghiChu && <span className="block text-muted-foreground">{g.ghiChu}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{dinhDangTien(g.soTien)}</span>
                      <Badge variant={g.ketQua === "can_kiem_tra" ? "destructive" : "outline"}>{TEN_KET_QUA_DOI_SOAT[g.ketQua]}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {devToolsEnabled(env) && d.phuongThuc === "vietqr" && (
        <Card className="border-dashed">
          <CardHeader><CardTitle>Giả lập SePay (dev)</CardTitle></CardHeader>
          <CardContent>
            <GiaLapSePay maDon={d.maDon} tongTien={d.tongTien} coKhoa={Boolean(env.SEPAY_WEBHOOK_KEY)} coGiaoDich={d.giaoDich.some((g) => g.idGiaoDich.startsWith("sepay:"))} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Hàng</CardTitle></CardHeader>
        <CardContent>
          <ul className="divide-y text-sm">
            {d.dong.map((x) => (
              <li key={x.id} className="flex justify-between gap-4 py-2">
                <div>
                  {x.ten}{x.tenQuyCach ? ` – ${x.tenQuyCach}` : ""} × {x.soLuong}
                  {x.thanhPhan?.map((tp) => (
                    <span key={tp.quyCachId} className="block text-xs text-muted-foreground">• {tp.dacSan} – {tp.quyCach} × {tp.soLuong}</span>
                  ))}
                </div>
                <span>{dinhDangTien(x.donGia * x.soLuong)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Tiền hàng</dt><dd>{dinhDangTien(d.tienHang)}</dd></div>
            {d.tienGiam > 0 && <div className="flex justify-between"><dt>Giảm ({d.maGiamGia?.ma})</dt><dd>-{dinhDangTien(d.tienGiam)}</dd></div>}
            <div className="flex justify-between"><dt>Phí ship · {TEN_VUNG[d.vungGiao]} · {dinhDangCanNang(d.canNangTinhPhiGram)}</dt><dd>{dinhDangTien(d.phiShip)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Tổng</dt><dd>{dinhDangTien(d.tongTien)}</dd></div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Người nhận</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p>
            {d.hoTen} · {d.sdt} · {d.email}
            <br />
            {d.diaChiChiTiet}, {d.xaTen}, {d.tinhTen}
            {d.ghiChu && <><br />Ghi chú: {d.ghiChu}</>}
          </p>
          {suaDuoc && (
            <details>
              <summary className="cursor-pointer font-medium">Sửa người nhận</summary>
              <div className="mt-3">
                <FormNguoiNhan
                  maDon={d.maDon}
                  danhSachTinh={danhSachTinh()}
                  giaTri={{ hoTen: d.hoTen, sdt: d.sdt, tinhMa: d.tinhMa, xaMa: d.xaMa, diaChiChiTiet: d.diaChiChiTiet, ghiChu: d.ghiChu ?? "" }}
                />
              </div>
            </details>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Nhật ký</CardTitle></CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            {d.nhatKy.map((n) => (
              <li key={n.id}>
                <span className="text-muted-foreground">{GIO_VN.format(n.thoiDiem)}</span> · {n.nguoiLam} · {n.loai}
                {n.tu && n.den ? ` · ${n.tu} → ${n.den}` : n.den ? ` · ${n.den}` : ""}
                {n.lyDo && <span className="block text-muted-foreground">{n.lyDo}</span>}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
