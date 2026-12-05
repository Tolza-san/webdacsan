/** Email "Đã hoàn tiền" ([P2] mục 9.1): số tiền đã hoàn, nơi nhận, liên hệ nếu chưa nhận được. */
import { Section, Text } from "@react-email/components";
import { render } from "@react-email/render";
import { dinhDangTien } from "@/lib/dinh-dang";
import type { DuLieuEmailDaHoanTien, EmailDaDung } from "../kieu";
import { FONT_TIEU_DE, KhungEmail, MAU, NutBam, kieuChu, kieuChuPhu } from "./khung";

// Không hứa thời hạn cụ thể: thời gian tiền về tuỳ ngân hàng.
const CAU_NOI_NHAN = "Tiền được chuyển về tài khoản bạn đã dùng để thanh toán, hoặc tài khoản bạn đã gửi cho chúng tôi.";
const CAU_CHUA_NHAN = "Tiền thường về sau vài ngày làm việc, tuỳ ngân hàng. Nếu quá thời gian này bạn vẫn chưa nhận được, vui lòng trả lời email này để chúng tôi kiểm tra.";

export async function emailDaHoanTien(d: DuLieuEmailDaHoanTien): Promise<EmailDaDung> {
  const { cuaHang, maDon, linkDon, soTien } = d;
  const tien = dinhDangTien(soTien);
  const tieuDe = `[${maDon}] Đã hoàn tiền cho đơn hàng của bạn`;

  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Chúng tôi đã hoàn ${tien} cho đơn ${maDon}.`}>
      <Section>
        <Text style={kieuChu}>Chúng tôi đã hoàn tiền cho đơn hàng {maDon}.</Text>
        <Text style={{ ...kieuChuPhu, margin: "0 0 4px" }}>Số tiền đã hoàn</Text>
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
        <Text style={kieuChu}>{CAU_NOI_NHAN}</Text>
        <Text style={kieuChu}>{CAU_CHUA_NHAN}</Text>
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
    `Chúng tôi đã hoàn tiền cho đơn hàng ${maDon}.`,
    `Số tiền đã hoàn: ${tien}`,
    "",
    CAU_NOI_NHAN,
    CAU_CHUA_NHAN,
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
