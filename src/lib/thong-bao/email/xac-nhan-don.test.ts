import { describe, expect, it } from "vitest";
import type { DuLieuEmailDon } from "../kieu";
import { emailXacNhanDon } from "./index";

const GOC = "https://dacsanquenha.vn";

function duLieuCod(): DuLieuEmailDon {
  return {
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
    don: {
      maDon: "DSK7M2QX",
      linkDon: `${GOC}/don-hang/t0k3n-kh0ng-doan-duoc`,
      phuongThuc: "cod",
      taoLuc: new Date("2026-12-04T02:15:00Z"),
      dong: [
        {
          ten: "Bánh pía Sóc Trăng",
          tenQuyCach: "Hộp 500g",
          donGia: 85_000,
          soLuong: 2,
          thanhTien: 170_000,
          thanhPhan: null,
        },
        {
          ten: "Hộp quà Tết Ba Miền",
          tenQuyCach: null,
          donGia: 380_000,
          soLuong: 1,
          thanhTien: 380_000,
          thanhPhan: [
            { ten: "Mè xửng Huế", quyCach: "Gói 250g", soLuong: 2 },
            { ten: "Ô mai mơ Hà Nội", quyCach: "Hũ 300g", soLuong: 1 },
            { ten: "Khô cá lóc Châu Đốc", quyCach: "Túi 200g", soLuong: 1 },
          ],
        },
      ],
      tienHang: 550_000,
      maGiamGia: "QUEHUONG20",
      tienGiam: 20_000,
      phiShip: 40_000,
      vungGiaoTen: "Liên miền",
      canNangTinhPhi: "1,32kg",
      tongTien: 570_000,
      nguoiNhan: {
        hoTen: "Nguyễn An",
        sdt: "0987654321",
        email: "an@example.com",
        diaChi: "34 Trần Phú, phường Ba Đình, Hà Nội",
        ghiChu: `Giao giờ hành chính <script>alert("x")</script> & gọi trước`,
      },
      vietqr: null,
    },
    chinhSach: [
      { tieuDe: "Điều khoản giao dịch chung", soPhienBan: 3, url: `${GOC}/chinh-sach/dieu-khoan/v/3` },
      { tieuDe: "Chính sách đổi trả và hoàn tiền", soPhienBan: 2, url: `${GOC}/chinh-sach/doi-tra/v/2` },
      { tieuDe: "Chính sách bảo mật dữ liệu cá nhân", soPhienBan: 1, url: `${GOC}/chinh-sach/bao-mat/v/1` },
    ],
    linkKhieuNai: `${GOC}/chinh-sach/khieu-nai`,
  };
}

function duLieuVietQr(): DuLieuEmailDon {
  const d = duLieuCod();
  return {
    ...d,
    don: {
      ...d.don,
      phuongThuc: "vietqr",
      vietqr: {
        anhQrUrl: "https://img.vietqr.io/image/970436-0123456789-compact2.png?amount=570000&addInfo=DSK7M2QX",
        soTien: 570_000,
        noiDung: "DSK7M2QX",
        soTaiKhoan: "0123456789",
        tenNganHang: "Vietcombank",
        chuTaiKhoan: "NGUYEN VAN BINH",
        // 2026-12-05 09:15 UTC là 16:15 ngày 05/12/2026 giờ Việt Nam
        hanThanhToan: new Date("2026-12-05T09:15:00Z"),
      },
    },
  };
}

const demImg = (html: string) => (html.match(/<img\b/gi) ?? []).length;

describe("emailXacNhanDon", () => {
  it("tiêu đề theo hình thức thanh toán", async () => {
    expect((await emailXacNhanDon(duLieuCod())).tieuDe).toBe("[DSK7M2QX] Đã nhận đơn hàng của bạn");
    expect((await emailXacNhanDon(duLieuVietQr())).tieuDe).toBe(
      "[DSK7M2QX] Vui lòng chuyển khoản trước 16:15 ngày 05/12/2026",
    );
  });

  it("HTML có đủ nội dung hợp đồng", async () => {
    const d = duLieuCod();
    const { html } = await emailXacNhanDon(d);
    expect(html).toContain('lang="vi"');
    expect(html).toContain("DSK7M2QX");
    expect(html).toContain(d.don.linkDon);
    for (const dong of d.don.dong) {
      expect(html).toContain(dong.ten);
      for (const tp of dong.thanhPhan ?? []) expect(html).toContain(tp.ten);
    }
    expect(html).toContain("Hộp 500g");
    expect(html).toContain("570.000đ");
    expect(html).toContain("QUEHUONG20");
    expect(html).toContain("-20.000đ");
    expect(html).toContain("Liên miền");
    expect(html).toContain("1,32kg");
    expect(html).toContain("Giá đã gồm thuế");
    expect(html).toContain("Thanh toán khi nhận hàng (COD)");
    expect(html).toContain(d.cuaHang.phapLy.mst);
    expect(html).toContain(d.cuaHang.phapLy.tenChuThe);
    for (const cs of d.chinhSach) expect(html).toContain(cs.url);
    expect(html).toContain(d.linkKhieuNai);
  });

  it("COD không có ảnh nào; VietQR có đúng một ảnh là QR", async () => {
    expect(demImg((await emailXacNhanDon(duLieuCod())).html)).toBe(0);

    const d = duLieuVietQr();
    const { html } = await emailXacNhanDon(d);
    expect(demImg(html)).toBe(1);
    expect(html).toContain(d.don.vietqr!.anhQrUrl.replace(/&/g, "&amp;"));
    expect(html).toContain("0123456789");
    expect(html).toContain("Vietcombank");
    expect(html).toContain("NGUYEN VAN BINH");
    expect(html).toContain("16:15 ngày 05/12/2026");
    expect(html).toContain("quá hạn đơn sẽ tự huỷ");
    expect(html).toContain("Chuyển khoản VietQR");
  });

  it("không có dòng giảm giá khi đơn không dùng mã", async () => {
    const d = duLieuCod();
    d.don.maGiamGia = null;
    d.don.tienGiam = 0;
    const { html, text } = await emailXacNhanDon(d);
    expect(html).not.toContain("Mã giảm giá");
    expect(text).not.toContain("Mã giảm giá");
  });

  it("bản văn bản thuần đọc được và đủ thông tin chính", async () => {
    const d = duLieuVietQr();
    const { text } = await emailXacNhanDon(d);
    expect(text).not.toMatch(/<(html|body|div|table|td|p|a|span)\b/i);
    expect(text).toContain("DSK7M2QX");
    expect(text).toContain("Tổng cộng: 570.000đ");
    expect(text).toContain(d.don.linkDon);
    for (const cs of d.chinhSach) expect(text).toContain(cs.url);
    expect(text).toContain(d.linkKhieuNai);
    expect(text).toContain("Mè xửng Huế");
    expect(text).toContain("Hạn thanh toán: 16:15 ngày 05/12/2026");
    expect(text).toContain(`MST: ${d.cuaHang.phapLy.mst}`);
    expect(text).toContain("Giá đã gồm thuế.");
  });

  it("thoát HTML với chuỗi do khách nhập", async () => {
    const { html } = await emailXacNhanDon(duLieuCod());
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
