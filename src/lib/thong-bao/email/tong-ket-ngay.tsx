/**
 * Email tổng kết cuối ngày gửi admin ([P2] mục 9.1, ngoại lệ của quy tắc "không gửi email cho admin").
 * Chỉ có số liệu và tên hàng; không có tên, SĐT, địa chỉ của khách.
 */
import { Section, Text } from "@react-email/components";
import { render } from "@react-email/render";
import { dinhDangTien } from "@/lib/dinh-dang";
import type { DuLieuEmailTongKetNgay, EmailDaDung } from "../kieu";
import { KhungEmail, NutBam, TieuDeMuc, kieuChu, kieuChuPhu } from "./khung";

/** Danh sách sắp hết hàng dài thì chỉ liệt kê phần đầu, phần còn lại xem trong admin. */
export const TOI_DA_SAP_HET = 20;

export async function emailTongKetNgay(d: DuLieuEmailTongKetNgay): Promise<EmailDaDung> {
  const { cuaHang, ngay, soDonMoi, doanhThu, viecCanXuLy: v, nguongSapHet, sapHetHang, linkAdmin } = d;
  const tieuDe = `[Tổng kết ${ngay}] ${soDonMoi} đơn mới · ${dinhDangTien(doanhThu.tien)}`;

  const viec: [string, number][] = [
    ["Chờ xác nhận (COD)", v.choXacNhan],
    ["Đang chuẩn bị", v.dangChuanBi],
    ["Cần kiểm tra", v.canKiemTra],
    ["Giao dịch chưa khớp", v.giaoDichChuaKhop],
    ["Chờ hoàn tiền", v.choHoanTien],
  ];
  const hienThi = sapHetHang.slice(0, TOI_DA_SAP_HET);
  const conLai = sapHetHang.length - hienThi.length;
  const dongHang = (h: (typeof sapHetHang)[number]) => `${h.dacSanTen} – ${h.quyCachTen}: ${h.tonKho === 0 ? "hết hàng" : `còn ${h.tonKho}`}`;
  const cauSapHet = sapHetHang.length === 0 ? `Không có quy cách nào tồn kho ≤ ${nguongSapHet}.` : `Quy cách đang bán có tồn kho ≤ ${nguongSapHet}:`;

  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Ngày ${ngay}: ${soDonMoi} đơn mới, doanh thu ${dinhDangTien(doanhThu.tien)}.`}>
      <Section>
        <TieuDeMuc>Tổng kết ngày {ngay}</TieuDeMuc>
        <Text style={kieuChu}>Đơn mới: {soDonMoi}</Text>
        <Text style={kieuChu}>
          Doanh thu: {dinhDangTien(doanhThu.tien)} ({doanhThu.soDon} đơn đã thanh toán trong ngày)
        </Text>
      </Section>
      <Section>
        <TieuDeMuc>Việc cần xử lý (lúc gửi email)</TieuDeMuc>
        {viec.map(([ten, n]) => (
          <Text key={ten} style={{ ...kieuChu, margin: "0 0 4px" }}>
            {ten}: {n}
          </Text>
        ))}
      </Section>
      <Section style={{ margin: "16px 0 0" }}>
        <TieuDeMuc>Sắp hết hàng</TieuDeMuc>
        <Text style={kieuChuPhu}>{cauSapHet}</Text>
        {hienThi.map((h) => (
          <Text key={`${h.dacSanTen}/${h.quyCachTen}`} style={{ ...kieuChu, margin: "0 0 4px" }}>
            {dongHang(h)}
          </Text>
        ))}
        {conLai > 0 ? <Text style={kieuChuPhu}>Và {conLai} quy cách khác.</Text> : null}
      </Section>
      <Section style={{ margin: "16px 0 0" }}>
        <NutBam href={linkAdmin}>Mở trang quản trị</NutBam>
      </Section>
    </KhungEmail>,
  );

  const text = [
    cuaHang.ten,
    "",
    `TỔNG KẾT NGÀY ${ngay}`,
    `Đơn mới: ${soDonMoi}`,
    `Doanh thu: ${dinhDangTien(doanhThu.tien)} (${doanhThu.soDon} đơn đã thanh toán trong ngày)`,
    "",
    "VIỆC CẦN XỬ LÝ (lúc gửi email)",
    ...viec.map(([ten, n]) => `- ${ten}: ${n}`),
    "",
    "SẮP HẾT HÀNG",
    cauSapHet,
    ...hienThi.map((h) => `- ${dongHang(h)}`),
    ...(conLai > 0 ? [`Và ${conLai} quy cách khác.`] : []),
    "",
    `Mở trang quản trị: ${linkAdmin}`,
  ].join("\n");

  return { tieuDe, html, text: text + "\n" };
}
