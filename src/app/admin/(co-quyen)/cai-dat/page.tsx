import type { Metadata } from "next";
import { Suspense } from "react";
import { danhSachTinh } from "@/lib/dia-gioi";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { yeuCauAdmin } from "@/lib/quyen";
import { CacTabCaiDat } from "./cac-tab";

export const metadata: Metadata = { title: "Cài đặt" };

/** Cài đặt (mục 12): Cấu hình cửa hàng · Phí ship · Thanh toán. */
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
  await yeuCauAdmin();
  const c = await layCauHinh();
  return (
    <CacTabCaiDat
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
