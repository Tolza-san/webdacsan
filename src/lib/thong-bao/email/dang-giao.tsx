/** Email "Đang giao" (mục 9.2): hãng, Mã vận đơn, link tra cứu, "bạn được kiểm hàng khi nhận". */
import { Section, Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { DuLieuEmailDangGiao, EmailDaDung } from "../kieu";
import { FONT_TIEU_DE, KhungEmail, MAU, NutBam, kieuChu, kieuChuPhu } from "./khung";

const CAU_KIEM_HANG = "Bạn được kiểm hàng khi nhận.";

export async function emailDangGiao(d: DuLieuEmailDangGiao): Promise<EmailDaDung> {
  const { cuaHang, maDon, linkDon, hangVanChuyen, maVanDon, linkTraCuu } = d;
  const tieuDe = `[${maDon}] Đơn hàng đang trên đường tới bạn`;

  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Đơn ${maDon} đã được giao cho ${hangVanChuyen}.`}>
      <Section>
        <Text style={kieuChu}>Đơn hàng {maDon} của bạn đang trên đường tới.</Text>
        <Text style={{ ...kieuChu, margin: "0 0 6px" }}>
          <span style={{ color: MAU.chuPhu }}>Hãng vận chuyển: </span>
          {hangVanChuyen}
        </Text>
        <Text style={{ ...kieuChuPhu, margin: "0 0 4px" }}>Mã vận đơn</Text>
        <Text
          style={{
            fontFamily: FONT_TIEU_DE,
            fontSize: "22px",
            lineHeight: "30px",
            fontWeight: 700,
            letterSpacing: "1px",
            color: MAU.navy,
            margin: "0 0 16px",
          }}
        >
          {maVanDon}
        </Text>
        {linkTraCuu ? (
          <Section style={{ margin: "0 0 16px" }}>
            <NutBam href={linkTraCuu}>Tra cứu vận đơn</NutBam>
          </Section>
        ) : null}
        <Text style={{ ...kieuChu, fontWeight: 600 }}>{CAU_KIEM_HANG}</Text>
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
    `Đơn hàng ${maDon} của bạn đang trên đường tới.`,
    "",
    `Hãng vận chuyển: ${hangVanChuyen}`,
    `Mã vận đơn: ${maVanDon}`,
    ...(linkTraCuu ? [`Tra cứu vận đơn: ${linkTraCuu}`] : []),
    "",
    CAU_KIEM_HANG,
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
