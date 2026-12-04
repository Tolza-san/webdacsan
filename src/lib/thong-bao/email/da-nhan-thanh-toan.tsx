/** Email "Đã nhận thanh toán" (mục 9.2): số tiền đã nhận, nút xem đơn. */
import { Section, Text } from "@react-email/components";
import { render } from "@react-email/render";
import { dinhDangTien } from "@/lib/dinh-dang";
import type { DuLieuEmailDaNhanThanhToan, EmailDaDung } from "../kieu";
import { FONT_TIEU_DE, KhungEmail, MAU, NutBam, kieuChu, kieuChuPhu } from "./khung";

const CAU_CHUAN_BI = "Đơn hàng của bạn đang được chuẩn bị. Chúng tôi sẽ báo khi đơn được giao đi.";

export async function emailDaNhanThanhToan(d: DuLieuEmailDaNhanThanhToan): Promise<EmailDaDung> {
  const { cuaHang, maDon, linkDon, soTien } = d;
  const tien = dinhDangTien(soTien);
  const tieuDe = `[${maDon}] Đã nhận thanh toán, đơn đang được chuẩn bị`;

  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Chúng tôi đã nhận ${tien} cho đơn ${maDon}.`}>
      <Section>
        <Text style={kieuChu}>Chúng tôi đã nhận được thanh toán cho đơn hàng {maDon}.</Text>
        <Text style={{ ...kieuChuPhu, margin: "0 0 4px" }}>Số tiền đã nhận</Text>
        <Text
          style={{
            fontFamily: FONT_TIEU_DE,
            fontSize: "24px",
            lineHeight: "32px",
            fontWeight: 700,
            color: MAU.navy,
            margin: "0 0 16px",
          }}
        >
          {tien}
        </Text>
        <Text style={kieuChu}>{CAU_CHUAN_BI}</Text>
        <Section style={{ margin: "8px 0 0" }}>
          <NutBam href={linkDon}>Xem đơn hàng</NutBam>
        </Section>
      </Section>
    </KhungEmail>,
  );

  const pl = cuaHang.phapLy;
  const text = [
    cuaHang.ten,
    "",
    `Chúng tôi đã nhận được thanh toán cho đơn hàng ${maDon}.`,
    `Số tiền đã nhận: ${tien}`,
    "",
    CAU_CHUAN_BI,
    "",
    `Xem đơn hàng: ${linkDon}`,
    "",
    "--",
    pl.tenChuThe,
    pl.diaChi,
    `MST: ${pl.mst}`,
    `SĐT: ${pl.sdt} · Email: ${pl.email}`,
  ].join("\n");

  return { tieuDe, html, text: text + "\n" };
}
