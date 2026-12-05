import { describe, expect, it } from "vitest";
import type { DuLieuEmailTongKetNgay } from "../kieu";
import { emailTongKetNgay } from "./index";
import { TOI_DA_SAP_HET } from "./tong-ket-ngay";

const duLieu = (ghiDe: Partial<DuLieuEmailTongKetNgay> = {}): DuLieuEmailTongKetNgay => ({
  cuaHang: {
    ten: "Đặc Sản Quê Nhà",
    khauHieu: "k",
    phapLy: { tenChuThe: "HKD", diaChi: "12 Lê Lợi", mst: "0312345678", sdt: "0901234567", email: "lienhe@x.vn" },
  },
  ngay: "04/12/2026",
  soDonMoi: 3,
  doanhThu: { tien: 570_000, soDon: 2 },
  viecCanXuLy: { choXacNhan: 1, dangChuanBi: 2, canKiemTra: 0, giaoDichChuaKhop: 4, choHoanTien: 1 },
  nguongSapHet: 5,
  sapHetHang: [
    { dacSanTen: "Bánh pía", quyCachTen: "Hộp 8 cái", tonKho: 0 },
    { dacSanTen: "Mắm <tôm>", quyCachTen: "Hũ 500g", tonKho: 3 },
  ],
  linkAdmin: "https://x.vn/admin",
  ...ghiDe,
});

describe("emailTongKetNgay", () => {
  it("tiêu đề có ngày, số đơn mới, doanh thu; nội dung có việc cần xử lý và sắp hết hàng", async () => {
    const { tieuDe, html, text } = await emailTongKetNgay(duLieu());
    expect(tieuDe).toBe("[Tổng kết 04/12/2026] 3 đơn mới · 570.000đ");
    expect(html).toContain("Giao dịch chưa khớp");
    expect(html).toContain("https://x.vn/admin");
    expect(html).toContain("Mắm &lt;tôm&gt;");
    expect(text).toContain("- Chờ xác nhận (COD): 1");
    expect(text).toContain("- Giao dịch chưa khớp: 4");
    expect(text).toContain("- Bánh pía – Hộp 8 cái: hết hàng");
    expect(text).toContain("- Mắm <tôm> – Hũ 500g: còn 3");
    expect(text).toContain("Doanh thu: 570.000đ (2 đơn đã thanh toán trong ngày)");
  });

  it("danh sách sắp hết hàng dài thì cắt bớt; trống thì báo không có", async () => {
    const nhieu = Array.from({ length: TOI_DA_SAP_HET + 3 }, (_, i) => ({ dacSanTen: `DS${i}`, quyCachTen: "Q", tonKho: 1 }));
    expect((await emailTongKetNgay(duLieu({ sapHetHang: nhieu }))).text).toContain("Và 3 quy cách khác.");
    expect((await emailTongKetNgay(duLieu({ sapHetHang: [] }))).text).toContain("Không có quy cách nào tồn kho ≤ 5.");
  });
});
