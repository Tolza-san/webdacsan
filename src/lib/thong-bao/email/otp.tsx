import { Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { EmailDaDung, ThongTinCuaHang } from "../kieu";
import { FONT_TIEU_DE, KhungEmail, kieuChu, MAU } from "./khung";

/** Email OTP (mục 9.2): mã to, hiệu lực 10 phút, không chia sẻ, không có link. */
export async function emailOtp(cuaHang: ThongTinCuaHang, otp: string): Promise<EmailDaDung> {
  const tieuDe = `Mã đăng nhập ${cuaHang.ten}: ${otp}`;
  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`Mã đăng nhập của bạn là ${otp}`}>
      <Text style={kieuChu}>Mã đăng nhập của bạn:</Text>
      <Text style={{ fontFamily: FONT_TIEU_DE, fontSize: "36px", letterSpacing: "8px", color: MAU.navy, margin: "8px 0 16px" }}>
        {otp}
      </Text>
      <Text style={kieuChu}>Mã có hiệu lực trong 10 phút.</Text>
      <Text style={kieuChu}>Không chia sẻ mã này cho ai, kể cả nhân viên cửa hàng.</Text>
      <Text style={kieuChu}>Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua email này.</Text>
    </KhungEmail>,
  );
  const text = [
    cuaHang.ten,
    "",
    `Mã đăng nhập của bạn: ${otp}`,
    "Mã có hiệu lực trong 10 phút.",
    "Không chia sẻ mã này cho ai, kể cả nhân viên cửa hàng.",
    "Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua email này.",
  ].join("\n");
  return { tieuDe, html, text };
}
