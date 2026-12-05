/** Email "Đã giao / cảm ơn" ([P2] mục 9.1): cảm ơn, nút xem đơn, kênh liên hệ khi có vấn đề. */
import { Link, Section, Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { DuLieuEmailDaGiao, EmailDaDung } from "../kieu";
import { KhungEmail, NutBam, kieuChu, kieuChuPhu, kieuLink } from "./khung";

const CAU_CAM_ON = "Cảm ơn bạn đã tin chọn đặc sản của chúng tôi. Chúc bạn và gia đình ngon miệng.";
const CAU_VAN_DE = "Nếu hàng có vấn đề (thiếu, hỏng, sai quy cách), bạn chỉ cần trả lời email này. Chúng tôi sẽ hỗ trợ theo chính sách đổi trả.";

export async function emailDaGiao(d: DuLieuEmailDaGiao): Promise<EmailDaDung> {
  const { cuaHang, maDon, linkDon, linkDoiTra, linkKhieuNai } = d;
  const tieuDe = `[${maDon}] Đơn hàng đã giao thành công, cảm ơn bạn`;

  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Đơn ${maDon} đã giao thành công. Cảm ơn bạn đã mua hàng.`}>
      <Section>
        <Text style={kieuChu}>Đơn hàng {maDon} đã được giao tới bạn.</Text>
        <Text style={kieuChu}>{CAU_CAM_ON}</Text>
        <Section style={{ margin: "8px 0 16px" }}>
          <NutBam href={linkDon}>Xem đơn hàng</NutBam>
        </Section>
        <Text style={kieuChu}>{CAU_VAN_DE}</Text>
        <Text style={kieuChuPhu}>
          <Link href={linkDoiTra} style={kieuLink}>
            Chính sách đổi trả
          </Link>
          {" · "}
          <Link href={linkKhieuNai} style={kieuLink}>
            Giải quyết khiếu nại
          </Link>
        </Text>
      </Section>
    </KhungEmail>,
  );

  const pl = cuaHang.phapLy;
  const text = [
    cuaHang.ten,
    "",
    `Đơn hàng ${maDon} đã được giao tới bạn.`,
    CAU_CAM_ON,
    "",
    `Xem đơn hàng: ${linkDon}`,
    "",
    CAU_VAN_DE,
    `Chính sách đổi trả: ${linkDoiTra}`,
    `Giải quyết khiếu nại: ${linkKhieuNai}`,
    "",
    "--",
    pl.tenChuThe,
    pl.diaChi,
    `MST: ${pl.mst}`,
    `SĐT: ${pl.sdt} · Email: ${pl.email}`,
  ].join("\n");

  return { tieuDe, html, text: text + "\n" };
}
