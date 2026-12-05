import { describe, expect, it } from "vitest";
import type { DuLieuEmailDangGiao, ThongTinCuaHang } from "../kieu";
import { emailDangGiao } from "./index";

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

const duLieu = (ghiDe: Partial<DuLieuEmailDangGiao> = {}): DuLieuEmailDangGiao => ({
  cuaHang,
  maDon: "DSK7M2QX",
  linkDon: "https://dacsanquenha.vn/don-hang/t0k3n",
  hangVanChuyen: "GHN",
  maVanDon: "GHN<b>123</b>",
  linkTraCuu: "https://donhang.ghn.vn/?order_code=GHN123",
  ...ghiDe,
});

describe("emailDangGiao", () => {
  it("tiêu đề, nội dung chính, có nút tra cứu khi có link", async () => {
    const d = duLieu();
    const { tieuDe, html, text } = await emailDangGiao(d);
    expect(tieuDe).toBe("[DSK7M2QX] Đơn hàng đang trên đường tới bạn");
    expect(html).toContain("GHN");
    expect(html).toContain("Bạn được kiểm hàng khi nhận.");
    expect(html).toContain("Xem đơn hàng");
    expect(html).toContain(d.linkDon);
    expect(html).toContain("Tra cứu vận đơn");
    expect(html).toContain(d.linkTraCuu!);
    expect(html).toContain(cuaHang.phapLy.mst);
    expect(html).not.toMatch(/<img\b/i);
    expect(text).toContain("Mã vận đơn: GHN<b>123</b>");
    expect(text).toContain(`Tra cứu vận đơn: ${d.linkTraCuu}`);
    expect(text).toContain(`Xem đơn hàng: ${d.linkDon}`);
    expect(text).toContain("Bạn được kiểm hàng khi nhận.");
  });

  it("không có link tra cứu thì chỉ hiện mã vận đơn", async () => {
    const { html, text } = await emailDangGiao(duLieu({ linkTraCuu: null, maVanDon: "VD123" }));
    expect(html).toContain("VD123");
    expect(html).not.toContain("Tra cứu vận đơn");
    expect(text).not.toContain("Tra cứu vận đơn");
    expect(text).toContain("Mã vận đơn: VD123");
  });

  it("thoát HTML với chuỗi nhập tay", async () => {
    const { html } = await emailDangGiao(duLieu());
    expect(html).not.toContain("<b>123</b>");
    expect(html).toContain("&lt;b&gt;123&lt;/b&gt;");
  });
});
