/**
 * Dựng email gửi khách (mục 9.2): tiêu đề, bản HTML (React Email) và bản văn bản thuần.
 * Bản văn bản thuần được viết riêng (không chuyển từ HTML) để đọc dễ và chắc chắn đủ
 * nội dung hợp đồng cùng mọi link.
 */
import { createElement } from "react";
import { render } from "@react-email/render";
import { dinhDangTien } from "@/lib/dinh-dang";
import type { DuLieuEmailDon, EmailDaDung } from "../kieu";
import {
  CAU,
  EmailXacNhanDon,
  coDongGiam,
  giaTriGiam,
  giaTriShip,
  nhanGiam,
  tenDong,
  tenPhuongThuc,
  thoiDiemVN,
} from "./xac-nhan-don";

export function tieuDeXacNhanDon(d: DuLieuEmailDon): string {
  const { maDon, vietqr } = d.don;
  return vietqr
    ? `[${maDon}] Vui lòng chuyển khoản trước ${thoiDiemVN(vietqr.hanThanhToan)}`
    : `[${maDon}] Đã nhận đơn hàng của bạn`;
}

function vanBanXacNhanDon(d: DuLieuEmailDon): string {
  const { cuaHang, don, chinhSach, linkKhieuNai } = d;
  const { nguoiNhan, vietqr } = don;
  const pl = cuaHang.phapLy;
  const dong: string[] = [];
  const muc = (tieuDe: string) => dong.push("", tieuDe.toUpperCase(), "-".repeat(tieuDe.length));

  dong.push(cuaHang.ten, cuaHang.khauHieu, "");
  dong.push(CAU.camOn(cuaHang.ten));
  dong.push(`${CAU.daNhan} ${don.phuongThuc === "cod" ? CAU.tiepTheoCod : CAU.tiepTheoQr}`);
  dong.push("", `Mã đơn: ${don.maDon}`, `Đặt lúc: ${thoiDiemVN(don.taoLuc)}`);
  dong.push(`Xem đơn hàng: ${don.linkDon}`);

  if (vietqr) {
    muc("Chuyển khoản để hoàn tất đơn");
    dong.push(CAU.qrHuongDan, "");
    dong.push(`Số tiền: ${dinhDangTien(vietqr.soTien)}`);
    dong.push(`Nội dung: ${vietqr.noiDung}`);
    dong.push(`Số tài khoản: ${vietqr.soTaiKhoan}`);
    dong.push(`Ngân hàng: ${vietqr.tenNganHang}`);
    dong.push(`Chủ tài khoản: ${vietqr.chuTaiKhoan}`);
    dong.push(`Hạn thanh toán: ${thoiDiemVN(vietqr.hanThanhToan)}`);
    dong.push(`Mã QR: ${vietqr.anhQrUrl}`);
    dong.push("", CAU.qrHan(vietqr.hanThanhToan));
  }

  muc("Đơn hàng của bạn");
  for (const h of don.dong) {
    dong.push(
      `- ${tenDong(h)}: ${h.soLuong} x ${dinhDangTien(h.donGia)} = ${dinhDangTien(h.thanhTien)}`,
    );
    if (h.thanhPhan && h.thanhPhan.length > 0) {
      dong.push("  Mỗi hộp gồm:");
      for (const tp of h.thanhPhan) dong.push(`  + ${tp.ten} – ${tp.quyCach} x ${tp.soLuong}`);
    }
  }
  dong.push("", `Tiền hàng: ${dinhDangTien(don.tienHang)}`);
  if (coDongGiam(don)) dong.push(`${nhanGiam(don)}: ${giaTriGiam(don)}`);
  dong.push(`Phí ship (${don.vungGiaoTen}, ${don.canNangTinhPhi}): ${giaTriShip(don.phiShip)}`);
  dong.push(`Tổng cộng: ${dinhDangTien(don.tongTien)}`);
  dong.push(CAU.gomThue);

  muc("Giao tới");
  dong.push(`Người nhận: ${nguoiNhan.hoTen}`);
  dong.push(`SĐT: ${nguoiNhan.sdt}`);
  dong.push(`Email: ${nguoiNhan.email}`);
  dong.push(`Địa chỉ: ${nguoiNhan.diaChi}`);
  if (nguoiNhan.ghiChu) dong.push(`Ghi chú: ${nguoiNhan.ghiChu}`);
  dong.push(`Hình thức thanh toán: ${tenPhuongThuc(don.phuongThuc)}`);

  muc("Người bán");
  dong.push(`Tên: ${pl.tenChuThe}`);
  dong.push(`Địa chỉ: ${pl.diaChi}`);
  dong.push(`MST: ${pl.mst}`);
  dong.push(`SĐT: ${pl.sdt}`);
  dong.push(`Email: ${pl.email}`);

  muc("Giao hàng, đổi trả và huỷ đơn");
  dong.push(`Giao hàng. ${CAU.giaoHang}`, "");
  dong.push(`Đổi trả. ${CAU.doiTra}`, "");
  dong.push(`Quyền huỷ đơn. ${CAU.quyenHuy}`, "");
  dong.push(CAU.chinhSach);
  for (const cs of chinhSach) dong.push(`- ${cs.tieuDe} (phiên bản ${cs.soPhienBan}): ${cs.url}`);
  dong.push("", `${CAU.khieuNai} ${linkKhieuNai}`);
  dong.push("", CAU.hopDong);

  return dong.join("\n") + "\n";
}

export async function emailXacNhanDon(d: DuLieuEmailDon): Promise<EmailDaDung> {
  const html = await render(createElement(EmailXacNhanDon, { duLieu: d }));
  return { tieuDe: tieuDeXacNhanDon(d), html, text: vanBanXacNhanDon(d) };
}

export { emailDangGiao } from "./dang-giao";
export { emailDaHuy } from "./da-huy";
export { emailDaNhanThanhToan } from "./da-nhan-thanh-toan";
export { emailDaGiao } from "./da-giao";
export { emailDaHoanTien } from "./da-hoan-tien";
export { emailTongKetNgay } from "./tong-ket-ngay";
