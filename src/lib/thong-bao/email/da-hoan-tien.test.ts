import { describe, expect, it } from "vitest";
import type { DuLieuEmailDaHoanTien } from "../kieu";
import { emailDaHoanTien } from "./index";

const duLieu: DuLieuEmailDaHoanTien = {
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
  soTien: 450_000,
};

describe("emailDaHoanTien", () => {
  it("tiêu đề, số tiền đã hoàn, nơi nhận tiền, không hứa thời hạn cụ thể", async () => {
    const { tieuDe, html, text } = await emailDaHoanTien(duLieu);
    expect(tieuDe).toBe("[DSK7M2QX] Đã hoàn tiền cho đơn hàng của bạn");
    expect(html).toContain("450.000đ");
    expect(html).toContain("tài khoản bạn đã dùng để thanh toán");
    expect(html).toContain("vài ngày làm việc");
    expect(html).toContain(duLieu.linkDon);
    expect(html).not.toMatch(/<img\b/i);
    expect(text).toContain("Số tiền đã hoàn: 450.000đ");
    expect(text).toContain("trả lời email này");
    expect(text).toContain(`Xem đơn hàng: ${duLieu.linkDon}`);
  });
});
