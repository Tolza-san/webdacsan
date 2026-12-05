import { describe, expect, it } from "vitest";
import type { DuLieuEmailDaNhanThanhToan } from "../kieu";
import { emailDaNhanThanhToan } from "./index";

const duLieu: DuLieuEmailDaNhanThanhToan = {
  cuaHang: {
    ten: "Đặc Sản Quê Nhà",
    khauHieu: "Quà quê ba miền, gói trọn trong từng hộp quà",
    phapLy: {
      tenChuThe: "Hộ kinh doanh Nguyễn Văn Bình",
      diaChi: "12 Lê Lợi, phường Bến Thành, TP. Hồ Chí Minh",
      mst: "0312345678",
      sdt: "0901234567",
      email: "lienhe@dacsanquenha.vn",
    },
  },
  maDon: "DSK7M2QX",
  linkDon: "https://dacsanquenha.vn/don-hang/t0k3n",
  soTien: 570_000,
};

describe("emailDaNhanThanhToan", () => {
  it("tiêu đề, số tiền, link xem đơn, không có ảnh", async () => {
    const { tieuDe, html, text } = await emailDaNhanThanhToan(duLieu);
    expect(tieuDe).toBe("[DSK7M2QX] Đã nhận thanh toán, đơn đang được chuẩn bị");
    expect(html).toContain("570.000đ");
    expect(html).toContain("DSK7M2QX");
    expect(html).toContain("Xem đơn hàng");
    expect(html).toContain(duLieu.linkDon);
    expect(html).toContain("đang được chuẩn bị");
    expect(html).not.toMatch(/<img\b/i);
    expect(text).toContain("Số tiền đã nhận: 570.000đ");
    expect(text).toContain(`Xem đơn hàng: ${duLieu.linkDon}`);
  });
});
