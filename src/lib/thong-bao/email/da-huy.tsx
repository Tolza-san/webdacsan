/** Email "Đã huỷ" (mục 9.2): lý do; hoàn tiền nếu đã trả; nút "Đặt lại" khi huỷ do quá hạn. */
import { Section, Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { DuLieuEmailDaHuy, EmailDaDung } from "../kieu";
import { KhungEmail, MAU, NutBam, kieuChu } from "./khung";

const CAU_HOAN_TIEN = "Chúng tôi sẽ hoàn tiền, vui lòng trả lời email này kèm số tài khoản nhận.";

export async function emailDaHuy(d: DuLieuEmailDaHuy): Promise<EmailDaDung> {
  const { cuaHang, maDon, linkDon, lyDo, daThanhToan, nutDatLai } = d;
  const tieuDe = `[${maDon}] Đơn hàng đã bị huỷ`;

  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Đơn ${maDon} đã bị huỷ.`}>
      <Section>
        <Text style={kieuChu}>Đơn hàng {maDon} của bạn đã bị huỷ.</Text>
        <Text style={kieuChu}>
          <span style={{ color: MAU.chuPhu }}>Lý do: </span>
          {lyDo}
        </Text>
        {daThanhToan ? (
          <Text style={{ ...kieuChu, fontWeight: 600, color: MAU.bronzeChu }}>{CAU_HOAN_TIEN}</Text>
        ) : null}
        {nutDatLai ? (
          <Section style={{ margin: "8px 0 16px" }}>
            <NutBam href={nutDatLai}>Đặt lại</NutBam>
          </Section>
        ) : null}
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
    `Đơn hàng ${maDon} của bạn đã bị huỷ.`,
    `Lý do: ${lyDo}`,
    ...(daThanhToan ? ["", CAU_HOAN_TIEN] : []),
    ...(nutDatLai ? ["", `Đặt lại: ${nutDatLai}`] : []),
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
