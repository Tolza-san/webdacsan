import type { CauHinh } from "@/lib/doc-du-lieu";
import type { DanhMucHang } from "@/lib/danh-muc-hang/tai";
import type { MaGiamGia } from "@/lib/tien/ma-giam-gia";
import { tinhTienDon, type KetQuaTinhTienDon } from "@/lib/tien/tinh-tien-don";
import { dinhGiaGio, type DongDaDinhGia, type DongGio, type LoiDong } from "./gio";

export type CauHinhTinhTien = Pick<
  CauHinh,
  "tinhGuiMa" | "bangPhiShip" | "canNangDongGoiGram" | "nguongMienPhi" | "gioiHanCanNangGram"
>;

export type XemLai = {
  dong: DongDaDinhGia[];
  loi: LoiDong[];
  tienHang: number;
  /** null khi chưa chọn tỉnh (chưa tính được phí ship). */
  tien: KetQuaTinhTienDon | null;
  /** Áp mã làm đơn mất miễn phí ship (để báo rõ cho khách, mục 11.2). */
  matMienPhiShip: boolean;
};

export type MaApDung = { ma: MaGiamGia | undefined; sdtDaDung: boolean } | null;

/** Tóm tắt giỏ + tiền cho trang giỏ/thanh toán, và để so sánh lúc đặt (mục 5.2 bước 3). */
export function tinhXemLai(
  dm: DanhMucHang,
  cauHinh: CauHinhTinhTien,
  gio: readonly DongGio[],
  tinhNhanMa: string | null,
  bayGio: Date,
  maApDung: MaApDung = null,
): XemLai {
  const { dong, loi } = dinhGiaGio(dm, gio);
  const tienHang = dong.reduce((t, d) => t + d.donGia * d.soLuong, 0);
  const tinh = (ma: MaApDung) =>
    tinhNhanMa && dong.length > 0
      ? tinhTienDon({
          dong,
          tinhNhanMa,
          maGiamGia: ma,
          bayGio,
          cauHinh: {
            tinhGuiMa: cauHinh.tinhGuiMa,
            bangGia: cauHinh.bangPhiShip,
            canNangDongGoiGram: cauHinh.canNangDongGoiGram,
            nguongMienPhi: cauHinh.nguongMienPhi,
            gioiHanCanNangGram: cauHinh.gioiHanCanNangGram,
          },
        })
      : null;
  const tien = tinh(maApDung);
  let matMienPhiShip = false;
  if (maApDung && tien?.ok) {
    const khongMa = tinh(null);
    matMienPhiShip = !!khongMa?.ok && khongMa.phiShip === 0 && tien.phiShip > 0;
  }
  return { dong, loi, tienHang, tien, matMienPhiShip };
}
