/**
 * Email xác nhận đặt hàng: bản hợp đồng gửi khách theo Luật BVQLNTD, Điều 37–38 (mục 9.2).
 * Thứ tự các phần đúng mục 9.2, từ 1 tới 6. Các câu chữ dùng chung với bản văn bản thuần
 * nằm trong `CAU` để hai bản luôn khớp nhau.
 */
import type { ReactNode } from "react";
import { Column, Img, Link, Row, Section, Text } from "@react-email/components";
import { dinhDangGio, dinhDangNgay, dinhDangTien } from "@/lib/dinh-dang";
import type { DongEmail, DuLieuEmailDon } from "../kieu";
import {
  DuongKe,
  FONT_TIEU_DE,
  KhungEmail,
  MAU,
  NutBam,
  TieuDeMuc,
  kieuChu,
  kieuChuPhu,
  kieuLink,
} from "./khung";

/** "HH:mm ngày dd/mm/yyyy" theo giờ Việt Nam. */
export function thoiDiemVN(d: Date): string {
  return `${dinhDangGio(d)} ngày ${dinhDangNgay(d)}`;
}

export function tenPhuongThuc(pt: DuLieuEmailDon["don"]["phuongThuc"]): string {
  return pt === "cod" ? "Thanh toán khi nhận hàng (COD)" : "Chuyển khoản VietQR";
}

export function tenDong(dong: DongEmail): string {
  return dong.tenQuyCach ? `${dong.ten} – ${dong.tenQuyCach}` : dong.ten;
}

export function coDongGiam(don: DuLieuEmailDon["don"]): boolean {
  return don.tienGiam > 0 || don.maGiamGia !== null;
}

export function nhanGiam(don: DuLieuEmailDon["don"]): string {
  return don.maGiamGia ? `Mã giảm giá ${don.maGiamGia}` : "Giảm giá";
}

export function giaTriGiam(don: DuLieuEmailDon["don"]): string {
  return don.tienGiam > 0 ? dinhDangTien(-don.tienGiam) : "Đã áp dụng";
}

export function giaTriShip(phiShip: number): string {
  return phiShip > 0 ? dinhDangTien(phiShip) : "Miễn phí";
}

/** Câu chữ dùng chung cho bản HTML và bản văn bản thuần. */
export const CAU = {
  camOn: (tenCuaHang: string) => `Cảm ơn bạn đã đặt hàng tại ${tenCuaHang}.`,
  daNhan: "Chúng tôi đã nhận đơn hàng của bạn.",
  tiepTheoCod: "Chúng tôi sẽ gọi cho bạn để xác nhận đơn trước khi giao.",
  tiepTheoQr: "Đơn sẽ được chuẩn bị ngay khi chúng tôi nhận được tiền chuyển khoản.",
  hopDong: "Email này là bản xác nhận hợp đồng mua bán giữa bạn và chúng tôi. Bạn nên giữ lại.",
  qrHuongDan:
    "Quét mã QR bằng app ngân hàng, hoặc chuyển khoản theo thông tin dưới đây. Vui lòng ghi đúng nội dung để chúng tôi xác nhận tự động.",
  qrHan: (han: Date) => `Vui lòng chuyển khoản trước ${thoiDiemVN(han)}, quá hạn đơn sẽ tự huỷ.`,
  gomThue: "Giá đã gồm thuế.",
  giaoHang:
    "Chúng tôi giao hàng qua đơn vị vận chuyển. Bạn được kiểm hàng khi nhận. Phí, thời gian và đơn vị giao theo Chính sách vận chuyển.",
  doiTra: "Điều kiện, thời hạn, cách đổi trả và hoàn tiền theo Chính sách đổi trả và hoàn tiền.",
  quyenHuy:
    "Khi đơn còn ở trạng thái Chờ xác nhận và chưa thanh toán, bạn có thể tự huỷ đơn trên trang đơn hàng. Sau thời điểm đó, vui lòng liên hệ chúng tôi qua SĐT hoặc email ở phần Người bán.",
  chinhSach: "Các chính sách bạn đã đồng ý khi đặt đơn này:",
  khieuNai: "Nếu có khiếu nại, bạn xem các bước và thời hạn giải quyết tại trang Giải quyết khiếu nại:",
} as const;

function Dong2Cot({
  nhan,
  giaTri,
  dam = false,
}: {
  nhan: ReactNode;
  giaTri: ReactNode;
  dam?: boolean;
}) {
  const kieu = { ...kieuChu, margin: "0 0 6px", fontWeight: dam ? 700 : 400 };
  return (
    <Row>
      <Column style={{ verticalAlign: "top" }}>
        <Text style={kieu}>{nhan}</Text>
      </Column>
      <Column style={{ verticalAlign: "top", width: "45%" }} align="right">
        <Text style={{ ...kieu, textAlign: "right" }}>{giaTri}</Text>
      </Column>
    </Row>
  );
}

function ThongTin({ nhan, children }: { nhan: string; children: ReactNode }) {
  return (
    <Text style={{ ...kieuChu, margin: "0 0 6px" }}>
      <span style={{ color: MAU.chuPhu }}>{nhan}: </span>
      {children}
    </Text>
  );
}

function DongHang({ dong }: { dong: DongEmail }) {
  return (
    <Row style={{ borderBottom: `1px solid ${MAU.creamDeep}` }}>
      <Column style={{ verticalAlign: "top", padding: "8px 0" }}>
        <Text style={{ ...kieuChu, margin: 0, fontWeight: 600 }}>{tenDong(dong)}</Text>
        <Text style={{ ...kieuChuPhu, margin: 0 }}>
          {dong.soLuong} × {dinhDangTien(dong.donGia)}
        </Text>
        {dong.thanhPhan && dong.thanhPhan.length > 0 ? (
          <>
            <Text style={{ ...kieuChuPhu, margin: "4px 0 0" }}>Mỗi hộp gồm:</Text>
            {dong.thanhPhan.map((tp, i) => (
              <Text key={i} style={{ ...kieuChuPhu, margin: 0, paddingLeft: "12px" }}>
                • {tp.ten} – {tp.quyCach} × {tp.soLuong}
              </Text>
            ))}
          </>
        ) : null}
      </Column>
      <Column style={{ verticalAlign: "top", width: "30%", padding: "8px 0" }} align="right">
        <Text style={{ ...kieuChu, margin: 0, textAlign: "right" }}>
          {dinhDangTien(dong.thanhTien)}
        </Text>
      </Column>
    </Row>
  );
}

export function EmailXacNhanDon({ duLieu }: { duLieu: DuLieuEmailDon }) {
  const { cuaHang, don, chinhSach, linkKhieuNai } = duLieu;
  const { nguoiNhan, vietqr } = don;
  const phapLy = cuaHang.phapLy;

  const xemTruoc = vietqr
    ? `Đơn ${don.maDon}: vui lòng chuyển khoản ${dinhDangTien(vietqr.soTien)} trước ${thoiDiemVN(vietqr.hanThanhToan)}.`
    : `Đơn ${don.maDon}: ${CAU.daNhan}`;

  return (
    <KhungEmail cuaHang={cuaHang} xemTruoc={xemTruoc}>
      {/* 1. Lời cảm ơn, Mã đơn, nút Xem đơn hàng */}
      <Section>
        <Text style={kieuChu}>{CAU.camOn(cuaHang.ten)}</Text>
        <Text style={kieuChu}>
          {CAU.daNhan} {don.phuongThuc === "cod" ? CAU.tiepTheoCod : CAU.tiepTheoQr}
        </Text>
        <Text style={{ ...kieuChuPhu, margin: "0 0 4px" }}>Mã đơn</Text>
        <Text
          style={{
            fontFamily: FONT_TIEU_DE,
            fontSize: "24px",
            lineHeight: "32px",
            fontWeight: 700,
            letterSpacing: "1px",
            color: MAU.navy,
            margin: "0 0 4px",
          }}
        >
          {don.maDon}
        </Text>
        <Text style={kieuChuPhu}>Đặt lúc {thoiDiemVN(don.taoLuc)}</Text>
        <Section style={{ margin: "8px 0 4px" }}>
          <NutBam href={don.linkDon}>Xem đơn hàng</NutBam>
        </Section>
        <Text style={{ ...kieuChuPhu, margin: "8px 0 0" }}>
          Hoặc mở link:{" "}
          <Link href={don.linkDon} style={kieuLink}>
            {don.linkDon}
          </Link>
        </Text>
      </Section>

      {/* 2. Thông tin chuyển khoản VietQR */}
      {vietqr ? (
        <>
          <DuongKe />
          <Section
            style={{
              backgroundColor: MAU.creamDeep,
              border: `1px solid ${MAU.gold}`,
              borderRadius: "8px",
              padding: "20px",
            }}
          >
            <TieuDeMuc>Chuyển khoản để hoàn tất đơn</TieuDeMuc>
            <Text style={kieuChu}>{CAU.qrHuongDan}</Text>
            <Section style={{ textAlign: "center", margin: "8px 0 16px" }}>
              <Img
                src={vietqr.anhQrUrl}
                width="220"
                height="220"
                alt={`Mã QR chuyển khoản ${dinhDangTien(vietqr.soTien)} cho đơn ${don.maDon}`}
                style={{ margin: "0 auto", backgroundColor: "#ffffff" }}
              />
            </Section>
            <ThongTin nhan="Số tiền">
              <strong>{dinhDangTien(vietqr.soTien)}</strong>
            </ThongTin>
            <ThongTin nhan="Nội dung">
              <strong>{vietqr.noiDung}</strong>
            </ThongTin>
            <ThongTin nhan="Số tài khoản">{vietqr.soTaiKhoan}</ThongTin>
            <ThongTin nhan="Ngân hàng">{vietqr.tenNganHang}</ThongTin>
            <ThongTin nhan="Chủ tài khoản">{vietqr.chuTaiKhoan}</ThongTin>
            <ThongTin nhan="Hạn thanh toán">
              <strong>{thoiDiemVN(vietqr.hanThanhToan)}</strong>
            </ThongTin>
            <Text style={{ ...kieuChu, margin: "8px 0 0", color: MAU.bronzeChu, fontWeight: 600 }}>
              {CAU.qrHan(vietqr.hanThanhToan)}
            </Text>
          </Section>
        </>
      ) : null}

      {/* 3. Hàng và tiền */}
      <DuongKe />
      <Section>
        <TieuDeMuc>Đơn hàng của bạn</TieuDeMuc>
        {don.dong.map((dong, i) => (
          <DongHang key={i} dong={dong} />
        ))}
        <Section style={{ marginTop: "12px" }}>
          <Dong2Cot nhan="Tiền hàng" giaTri={dinhDangTien(don.tienHang)} />
          {coDongGiam(don) ? <Dong2Cot nhan={nhanGiam(don)} giaTri={giaTriGiam(don)} /> : null}
          <Dong2Cot
            nhan={`Phí ship (${don.vungGiaoTen}, ${don.canNangTinhPhi})`}
            giaTri={giaTriShip(don.phiShip)}
          />
          <Dong2Cot nhan="Tổng cộng" giaTri={dinhDangTien(don.tongTien)} dam />
          <Text style={{ ...kieuChuPhu, margin: "4px 0 0" }}>{CAU.gomThue}</Text>
        </Section>
      </Section>

      {/* 4. Người nhận và thanh toán */}
      <DuongKe />
      <Section>
        <TieuDeMuc>Giao tới</TieuDeMuc>
        <ThongTin nhan="Người nhận">{nguoiNhan.hoTen}</ThongTin>
        <ThongTin nhan="SĐT">{nguoiNhan.sdt}</ThongTin>
        <ThongTin nhan="Email">{nguoiNhan.email}</ThongTin>
        <ThongTin nhan="Địa chỉ">{nguoiNhan.diaChi}</ThongTin>
        {nguoiNhan.ghiChu ? <ThongTin nhan="Ghi chú">{nguoiNhan.ghiChu}</ThongTin> : null}
        <ThongTin nhan="Hình thức thanh toán">{tenPhuongThuc(don.phuongThuc)}</ThongTin>
      </Section>

      {/* 5. Người bán */}
      <DuongKe />
      <Section>
        <TieuDeMuc>Người bán</TieuDeMuc>
        <ThongTin nhan="Tên">{phapLy.tenChuThe}</ThongTin>
        <ThongTin nhan="Địa chỉ">{phapLy.diaChi}</ThongTin>
        <ThongTin nhan="MST">{phapLy.mst}</ThongTin>
        <ThongTin nhan="SĐT">{phapLy.sdt}</ThongTin>
        <ThongTin nhan="Email">
          <Link href={`mailto:${phapLy.email}`} style={kieuLink}>
            {phapLy.email}
          </Link>
        </ThongTin>
      </Section>

      {/* 6. Giao hàng, đổi trả, quyền huỷ, chính sách, khiếu nại */}
      <DuongKe />
      <Section>
        <TieuDeMuc>Giao hàng, đổi trả và huỷ đơn</TieuDeMuc>
        <Text style={kieuChu}>
          <strong>Giao hàng.</strong> {CAU.giaoHang}
        </Text>
        <Text style={kieuChu}>
          <strong>Đổi trả.</strong> {CAU.doiTra}
        </Text>
        <Text style={kieuChu}>
          <strong>Quyền huỷ đơn.</strong> {CAU.quyenHuy}
        </Text>
        <Text style={{ ...kieuChu, margin: "0 0 6px" }}>{CAU.chinhSach}</Text>
        {chinhSach.map((cs) => (
          <Text key={cs.url} style={{ ...kieuChu, margin: "0 0 4px", paddingLeft: "12px" }}>
            •{" "}
            <Link href={cs.url} style={kieuLink}>
              {cs.tieuDe}
            </Link>{" "}
            <span style={{ color: MAU.chuPhu }}>(phiên bản {cs.soPhienBan})</span>
          </Text>
        ))}
        <Text style={{ ...kieuChu, margin: "12px 0 0" }}>
          {CAU.khieuNai}{" "}
          <Link href={linkKhieuNai} style={kieuLink}>
            Giải quyết khiếu nại
          </Link>
        </Text>
        <Text style={{ ...kieuChuPhu, margin: "16px 0 0" }}>{CAU.hopDong}</Text>
      </Section>
    </KhungEmail>
  );
}
