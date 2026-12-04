import { describe, expect, it } from "vitest";
import { phanLoaiGiaoDich, tachMaDon, type DonDoiSoat } from "./doi-soat";
import { taoSePay } from "./sepay";

const don = (sua: Partial<DonDoiSoat> = {}): DonDoiSoat => ({
  phuongThuc: "vietqr",
  trangThaiDon: "cho_xac_nhan",
  trangThaiThanhToan: "chua_thanh_toan",
  tongTien: 570_000,
  ...sua,
});

describe("tachMaDon", () => {
  it("lấy từ mã thanh toán của nhà cung cấp, hoặc tìm trong nội dung, không phân biệt hoa thường", () => {
    expect(tachMaDon("abc", "DSABC123")).toBe("DSABC123");
    expect(tachMaDon("NGUYEN VAN A chuyen tien dsabc123 cam on", null)).toBe("DSABC123");
    expect(tachMaDon("chuyen tien", null)).toBeNull();
  });
});

describe("phanLoaiGiaoDich", () => {
  it("đủ tiền, đơn VietQR đang chờ → tự xác nhận", () => {
    expect(phanLoaiGiaoDich(don(), 570_000)).toEqual({ ketQua: "tu_xac_nhan", ghiChu: null });
  });
  it("thừa tiền vẫn tự xác nhận, ghi chú số thừa", () => {
    expect(phanLoaiGiaoDich(don(), 600_000)).toEqual({ ketQua: "tu_xac_nhan", ghiChu: "Thừa 30.000đ" });
  });
  it("thiếu tiền → Cần kiểm tra, ghi rõ số nhận/cần", () => {
    expect(phanLoaiGiaoDich(don(), 550_000)).toEqual({ ketQua: "can_kiem_tra", ghiChu: "Thiếu 20.000đ (nhận 550.000đ / cần 570.000đ)" });
  });
  it("đơn đã huỷ, đơn đã trả, đơn COD → Cần kiểm tra", () => {
    expect(phanLoaiGiaoDich(don({ trangThaiDon: "da_huy" }), 570_000).ketQua).toBe("can_kiem_tra");
    expect(phanLoaiGiaoDich(don({ trangThaiThanhToan: "da_thanh_toan", trangThaiDon: "dang_chuan_bi" }), 570_000).ketQua).toBe("can_kiem_tra");
    expect(phanLoaiGiaoDich(don({ phuongThuc: "cod" }), 570_000).ketQua).toBe("can_kiem_tra");
  });
  it("không có đơn → chưa khớp", () => {
    expect(phanLoaiGiaoDich(null, 1).ketQua).toBe("chua_khop");
  });
});

describe("SePay", () => {
  const sepay = taoSePay("khoa-bi-mat");
  it("xác thực đúng header Apikey; thiếu khoá cấu hình thì từ chối", () => {
    expect(sepay.xacThuc(new Headers({ authorization: "Apikey khoa-bi-mat" }))).toBe(true);
    expect(sepay.xacThuc(new Headers({ authorization: "Apikey sai" }))).toBe(false);
    expect(sepay.xacThuc(new Headers())).toBe(false);
    expect(taoSePay(undefined).xacThuc(new Headers({ authorization: "Apikey " }))).toBe(false);
  });
  it("chuẩn hoá payload theo tài liệu SePay; giờ Việt Nam → UTC", () => {
    const g = sepay.chuanHoa({
      id: 92704,
      gateway: "Vietcombank",
      transactionDate: "2024-07-02 11:08:33",
      accountNumber: "1017588888",
      subAccount: "",
      code: null,
      content: "DSABC123 chuyen tien",
      transferType: "in",
      description: "",
      transferAmount: 570000,
      accumulated: 0,
      referenceCode: "FT24012345678",
    });
    expect(g).toMatchObject({ id: "sepay:92704", laTienVao: true, soTien: 570_000, maThanhToan: null, noiDung: "DSABC123 chuyen tien" });
    expect(g?.thoiDiem.toISOString()).toBe("2024-07-02T04:08:33.000Z");
  });
  it("payload sai định dạng → null", () => {
    expect(sepay.chuanHoa({ id: 1 })).toBeNull();
  });
});
