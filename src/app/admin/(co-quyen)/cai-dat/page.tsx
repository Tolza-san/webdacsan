import type { Metadata } from "next";
import { Suspense } from "react";
import { danhSachTinh } from "@/lib/dia-gioi";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { getDb } from "@/db";
import { CaiDatHaiBuoc, FormTatHaiBuoc } from "@/components/admin/hai-buoc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trangThaiHaiBuoc } from "@/lib/hai-buoc/hai-buoc";
import { danhSachQuanTriVien } from "@/lib/quan-tri/quan-tri-vien";
import { batBuocHaiBuoc, yeuCauAdmin } from "@/lib/quyen";
import { CacTabCaiDat } from "./cac-tab";
import { TabQuanTriVien } from "./quan-tri-vien";

export const metadata: Metadata = { title: "Cài đặt" };

/** Cài đặt (mục 12): Cấu hình cửa hàng · Phí ship · Thanh toán · Bảo mật (2FA) · Quản trị viên. */
export default function TrangCaiDat() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Cài đặt</h1>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải cấu hình…</p>}>
        <NoiDung />
      </Suspense>
    </div>
  );
}

async function NoiDung() {
  const nd = await yeuCauAdmin();
  const db = getDb();
  const [c, haiBuoc, dsAdmin] = await Promise.all([layCauHinh(), trangThaiHaiBuoc(db, nd.id), danhSachQuanTriVien(db)]);
  const batBuoc = batBuocHaiBuoc();
  return (
    <CacTabCaiDat
      baoMat={
        <Card>
          <CardHeader>
            <CardTitle>Xác minh 2 bước</CardTitle>
            <CardDescription>
              {haiBuoc === "bat"
                ? "Đang bật: mỗi lần đăng nhập cần thêm mã 6 số từ app xác thực."
                : batBuoc
                  ? "Bắt buộc ở production."
                  : "Đang tắt. Ở production, quản trị viên bắt buộc phải bật."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {haiBuoc === "bat" ? (
              batBuoc ? (
                <p className="text-muted-foreground text-sm">Mất điện thoại? Đăng nhập bằng mã dự phòng, rồi nhờ quản trị viên khác gỡ và thêm lại tài khoản để cài lại.</p>
              ) : (
                <FormTatHaiBuoc />
              )
            ) : (
              <CaiDatHaiBuoc sauKhiXong="tai_lai" />
            )}
          </CardContent>
        </Card>
      }
      quanTriVien={<TabQuanTriVien ds={dsAdmin} toiId={nd.id} />}
      tinh={danhSachTinh()}
      cuaHang={{
        tenCuaHang: c.tenCuaHang,
        khauHieu: c.khauHieu,
        phapLyTenChuThe: c.phapLyTenChuThe,
        phapLyDiaChi: c.phapLyDiaChi,
        phapLyNguoiDaiDien: c.phapLyNguoiDaiDien,
        phapLySoDkkd: c.phapLySoDkkd,
        phapLyNgayCapDkkd: c.phapLyNgayCapDkkd,
        phapLyNoiCapDkkd: c.phapLyNoiCapDkkd,
        phapLyMst: c.phapLyMst,
        phapLySdt: c.phapLySdt,
        phapLyEmail: c.phapLyEmail,
        phapLyLinkThongBao: c.phapLyLinkThongBao ?? "",
        phapLyAnhThongBao: c.phapLyAnhThongBao ?? "",
        nhanDon: c.nhanDon,
        thongBaoTatNhanDon: c.thongBaoTatNhanDon,
        batChat: c.batChat,
        lienHeZalo: c.lienHeZalo,
        lienHeFacebook: c.lienHeFacebook,
        nguongSapHet: String(c.nguongSapHet),
      }}
      phiShip={{
        tinhGuiMa: c.tinhGuiMa,
        bangPhiShip: {
          noi_tinh: { giaNen: String(c.bangPhiShip.noi_tinh.giaNen), giaMoi500g: String(c.bangPhiShip.noi_tinh.giaMoi500g) },
          noi_mien: { giaNen: String(c.bangPhiShip.noi_mien.giaNen), giaMoi500g: String(c.bangPhiShip.noi_mien.giaMoi500g) },
          lien_mien: { giaNen: String(c.bangPhiShip.lien_mien.giaNen), giaMoi500g: String(c.bangPhiShip.lien_mien.giaMoi500g) },
        },
        canNangDongGoiGram: String(c.canNangDongGoiGram),
        tatMienPhi: c.nguongMienPhi === null,
        nguongMienPhi: c.nguongMienPhi === null ? "" : String(c.nguongMienPhi),
        gioiHanCanNangGram: String(c.gioiHanCanNangGram),
      }}
      thanhToan={{
        nganHangBin: c.nganHangBin,
        nganHangTen: c.nganHangTen,
        soTaiKhoan: c.soTaiKhoan,
        tenChuTaiKhoan: c.tenChuTaiKhoan,
        hanThanhToanGio: String(c.hanThanhToanGio),
      }}
    />
  );
}
