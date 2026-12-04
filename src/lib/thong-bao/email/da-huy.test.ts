import { describe, expect, it } from "vitest";
import type { DuLieuEmailDaHuy, ThongTinCuaHang } from "../kieu";
import { emailDaHuy } from "./index";

const cuaHang: ThongTinCuaHang = {
  ten: "Đặc Sản Quê Nhà",
  khauHieu: "Quà quê ba miền, gói trọn trong từng hộp quà",
  phapLy: {
    tenChuThe: "Hộ kinh doanh Nguyễn Văn Bình",
    diaChi: "12 Lê Lợi, phường Bến Thành, TP. Hồ Chí Minh",
    mst: "0312345678",
    sdt: "0901234567",
    email: "lienhe@dacsanquenha.vn",
  },
};

const HOAN_TIEN = "Chúng tôi sẽ hoàn tiền, vui lòng trả lời email này kèm số tài khoản nhận.";

const duLieu = (ghiDe: Partial<DuLieuEmailDaHuy> = {}): DuLieuEmailDaHuy => ({
  cuaHang,
  maDon: "DSK7M2QX",
  linkDon: "https://dacsanquenha.vn/don-hang/t0k3n",
  lyDo: "Hết hàng <b>tạm thời</b>",
  daThanhToan: false,
  nutDatLai: null,
  ...ghiDe,
});

describe("emailDaHuy", () => {
  it("tiêu đề, lý do, nút xem đơn; không hoàn tiền, không đặt lại", async () => {
    const d = duLieu({ lyDo: "Khách tự huỷ" });
    const { tieuDe, html, text } = await emailDaHuy(d);
    expect(tieuDe).toBe("[DSK7M2QX] Đơn hàng đã bị huỷ");
    expect(html).toContain("Khách tự huỷ");
    expect(html).toContain("Xem đơn hàng");
    expect(html).toContain(d.linkDon);
    expect(html).not.toContain("hoàn tiền");
    expect(html).not.toContain("Đặt lại");
    expect(html).not.toMatch(/<img\b/i);
    expect(text).toContain("Lý do: Khách tự huỷ");
    expect(text).toContain(`Xem đơn hàng: ${d.linkDon}`);
    expect(text).not.toContain("hoàn tiền");
    expect(text).not.toContain("Đặt lại");
  });

  it("đã thanh toán thì có câu hoàn tiền", async () => {
    const { html, text } = await emailDaHuy(duLieu({ daThanhToan: true }));
    expect(html).toContain(HOAN_TIEN);
    expect(text).toContain(HOAN_TIEN);
  });

  it("có nutDatLai thì hiện nút Đặt lại", async () => {
    const link = "https://dacsanquenha.vn/gio-hang?dat-lai=DSK7M2QX";
    const { html, text } = await emailDaHuy(duLieu({ lyDo: "Quá hạn thanh toán", nutDatLai: link }));
    expect(html).toContain("Đặt lại");
    expect(html).toContain(link);
    expect(text).toContain(`Đặt lại: ${link}`);
  });

  it("thoát HTML với lý do nhập tay", async () => {
    const { html, text } = await emailDaHuy(duLieu());
    expect(html).not.toContain("<b>tạm thời</b>");
    expect(html).toContain("&lt;b&gt;tạm thời&lt;/b&gt;");
    expect(text).toContain("Lý do: Hết hàng <b>tạm thời</b>");
  });
});
