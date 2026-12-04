import { Text } from "@react-email/components";
import { render } from "@react-email/render";
import type { EmailDaDung, ThongTinCuaHang } from "../kieu";
import { FONT_TIEU_DE, KhungEmail, kieuChu, MAU } from "./khung";

/** Mã đăng nhập, hoặc mã xác nhận xoá Tài khoản khách (mục 8). */
export type LoaiOtp = "dang_nhap" | "xoa_tai_khoan";

const CHU: Record<LoaiOtp, { tieuDe: string; ma: string; boQua: string }> = {
  dang_nhap: { tieuDe: "Mã đăng nhập", ma: "Mã đăng nhập của bạn", boQua: "Nếu bạn không yêu cầu đăng nhập, hãy bỏ qua email này." },
  xoa_tai_khoan: {
    tieuDe: "Mã xác nhận xoá tài khoản",
    ma: "Mã xác nhận xoá tài khoản của bạn",
    boQua: "Nếu bạn không yêu cầu xoá tài khoản, hãy bỏ qua email này. Tài khoản của bạn vẫn an toàn.",
  },
};

/** Email OTP (mục 9.2): mã to, hiệu lực 10 phút, không chia sẻ, không có link. */
export async function emailOtp(cuaHang: ThongTinCuaHang, otp: string, loai: LoaiOtp = "dang_nhap"): Promise<EmailDaDung> {
  const chu = CHU[loai];
  const tieuDe = `${chu.tieuDe} ${cuaHang.ten}: ${otp}`;
  const html = await render(
    <KhungEmail cuaHang={cuaHang} xemTruoc={`${chu.ma} là ${otp}`}>
      <Text style={kieuChu}>{chu.ma}:</Text>
      <Text style={{ fontFamily: FONT_TIEU_DE, fontSize: "36px", letterSpacing: "8px", color: MAU.navy, margin: "8px 0 16px" }}>
        {otp}
      </Text>
      <Text style={kieuChu}>Mã có hiệu lực trong 10 phút.</Text>
      <Text style={kieuChu}>Không chia sẻ mã này cho ai, kể cả nhân viên cửa hàng.</Text>
      <Text style={kieuChu}>{chu.boQua}</Text>
    </KhungEmail>,
  );
  const text = [
    cuaHang.ten,
    "",
    `${chu.ma}: ${otp}`,
    "Mã có hiệu lực trong 10 phút.",
    "Không chia sẻ mã này cho ai, kể cả nhân viên cửa hàng.",
    chu.boQua,
  ].join("\n");
  return { tieuDe, html, text };
}
