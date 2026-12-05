import { describe, expect, it } from "vitest";
import type { DuLieuEmailDaGiao } from "../kieu";
import { emailDaGiao } from "./index";

const duLieu: DuLieuEmailDaGiao = {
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
  linkDoiTra: "https://dacsanquenha.vn/chinh-sach/doi-tra",
  linkKhieuNai: "https://dacsanquenha.vn/chinh-sach/khieu-nai",
};

describe("emailDaGiao", () => {
  it("tiêu đề mở đầu bằng Mã đơn, lời cảm ơn, link xem đơn, đổi trả và khiếu nại", async () => {
    const { tieuDe, html, text } = await emailDaGiao(duLieu);
    expect(tieuDe).toBe("[DSK7M2QX] Đơn hàng đã giao thành công, cảm ơn bạn");
    expect(html).toContain("Cảm ơn bạn");
    expect(html).toContain("Xem đơn hàng");
    expect(html).toContain(duLieu.linkDon);
    expect(html).toContain(duLieu.linkDoiTra);
    expect(html).toContain(duLieu.linkKhieuNai);
    expect(html).toContain("trả lời email này");
    expect(html).not.toMatch(/<img\b/i);
    expect(text).toContain(`Xem đơn hàng: ${duLieu.linkDon}`);
    expect(text).toContain(`Chính sách đổi trả: ${duLieu.linkDoiTra}`);
    expect(text).toContain(`Giải quyết khiếu nại: ${duLieu.linkKhieuNai}`);
  });
});
