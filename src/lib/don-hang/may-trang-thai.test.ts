import { describe, expect, it } from "vitest";
import { apDungThaoTac, linkTraCuu, thaoTacHopLe, type DonTrangThai } from "./may-trang-thai";

const bayGio = new Date("2026-12-04T05:00:00Z");
const don = (sua: Partial<DonTrangThai> = {}): DonTrangThai => ({
  phuongThuc: "cod",
  trangThaiDon: "cho_xac_nhan",
  trangThaiThanhToan: "chua_thanh_toan",
  ...sua,
});

describe("thaoTacHopLe", () => {
  it("COD Chờ xác nhận: admin xác nhận hoặc huỷ; khách tự huỷ", () => {
    expect(thaoTacHopLe(don(), "admin")).toEqual(["xac_nhan", "admin_huy"]);
    expect(thaoTacHopLe(don(), "khach")).toEqual(["khach_huy"]);
  });
  it("Đang chuẩn bị: giao hàng hoặc huỷ; khách không tự huỷ được nữa", () => {
    expect(thaoTacHopLe(don({ trangThaiDon: "dang_chuan_bi" }), "admin")).toEqual(["giao_hang", "admin_huy"]);
    expect(thaoTacHopLe(don({ trangThaiDon: "dang_chuan_bi" }), "khach")).toEqual([]);
  });
  it("Đang giao: đã giao hoặc huỷ (giao không thành công)", () => {
    expect(thaoTacHopLe(don({ trangThaiDon: "dang_giao" }), "admin")).toEqual(["da_giao", "admin_huy"]);
  });
  it("Đã giao + đã thanh toán: chỉ còn hoàn tiền (đổi trả ngoài web)", () => {
    expect(thaoTacHopLe(don({ trangThaiDon: "da_giao", trangThaiThanhToan: "da_thanh_toan" }), "admin")).toEqual(["hoan_tien"]);
  });
  it("Đã huỷ: chưa thanh toán thì hết thao tác; đã thanh toán thì hoàn tiền", () => {
    expect(thaoTacHopLe(don({ trangThaiDon: "da_huy" }), "admin")).toEqual([]);
    expect(thaoTacHopLe(don({ trangThaiDon: "da_huy", trangThaiThanhToan: "da_thanh_toan" }), "admin")).toEqual(["hoan_tien"]);
  });
  it("Đã hoàn tiền: không còn thao tác", () => {
    expect(thaoTacHopLe(don({ trangThaiDon: "da_huy", trangThaiThanhToan: "da_hoan_tien" }), "admin")).toEqual([]);
  });
  it("VietQR Chờ xác nhận: admin không 'xác nhận' như COD mà xác nhận đã nhận tiền", () => {
    expect(thaoTacHopLe(don({ phuongThuc: "vietqr" }), "admin")).toEqual(["nhan_tien", "admin_huy"]);
  });
});

describe("apDungThaoTac", () => {
  it("1. xác nhận COD", () => {
    expect(apDungThaoTac(don(), { loai: "xac_nhan" }, "admin", bayGio)).toEqual({
      ok: true,
      capNhat: { trangThaiDon: "dang_chuan_bi" },
      nhatKy: { loai: "xac_nhan", tu: "cho_xac_nhan", den: "dang_chuan_bi", lyDo: null },
      congLaiTonKho: false,
      truLaiTonKho: false,
      suKien: null,
    });
  });

  it("3. giao hàng: bắt buộc hãng hợp lệ + Mã vận đơn", () => {
    const d = don({ trangThaiDon: "dang_chuan_bi" });
    expect(apDungThaoTac(d, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: "" }, "admin", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(d, { loai: "giao_hang", hangVanChuyen: "XYZ" as never, maVanDon: "A1" }, "admin", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(d, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: " GA12 " }, "admin", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "dang_giao", hangVanChuyen: "GHN", maVanDon: "GA12" },
      suKien: "dang_giao",
    });
  });

  it("4. đã giao: COD tự thành Đã thanh toán, ghi ngày thanh toán", () => {
    expect(apDungThaoTac(don({ trangThaiDon: "dang_giao" }), { loai: "da_giao" }, "admin", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "da_giao", trangThaiThanhToan: "da_thanh_toan", ngayThanhToan: bayGio },
      suKien: "da_giao",
    });
    // VietQR đã trả trước: chỉ đổi trạng thái đơn, vẫn gửi email cảm ơn.
    const qr = don({ phuongThuc: "vietqr", trangThaiDon: "dang_giao", trangThaiThanhToan: "da_thanh_toan" });
    expect(apDungThaoTac(qr, { loai: "da_giao" }, "admin", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "da_giao" },
      suKien: "da_giao",
    });
  });

  it("5. khách tự huỷ: cộng lại tồn kho, báo admin", () => {
    expect(apDungThaoTac(don(), { loai: "khach_huy" }, "khach", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "da_huy" },
      congLaiTonKho: true,
      suKien: "khach_huy",
      nhatKy: { lyDo: "Khách tự huỷ" },
    });
  });

  it("7. admin huỷ: bắt buộc lý do; có thể không cộng lại tồn kho (hàng hoàn về bị hỏng)", () => {
    const d = don({ trangThaiDon: "dang_giao" });
    expect(apDungThaoTac(d, { loai: "admin_huy", lyDo: " ", congLaiTonKho: true }, "admin", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(d, { loai: "admin_huy", lyDo: "Giao không thành công", congLaiTonKho: false }, "admin", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "da_huy" },
      congLaiTonKho: false,
      suKien: "da_huy",
      nhatKy: { lyDo: "Giao không thành công" },
    });
  });

  it("8. hoàn tiền: số tiền hoàn từ 1 tới tổng đơn", () => {
    const d = don({ trangThaiDon: "da_huy", trangThaiThanhToan: "da_thanh_toan", tongTien: 500_000 });
    expect(apDungThaoTac(d, { loai: "hoan_tien", soTienHoan: 0, ghiChu: "" }, "admin", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(d, { loai: "hoan_tien", soTienHoan: 600_000, ghiChu: "" }, "admin", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(d, { loai: "hoan_tien", soTienHoan: 500_000, ghiChu: "CK Vietcombank" }, "admin", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiThanhToan: "da_hoan_tien", soTienHoan: 500_000, ghiChuHoan: "CK Vietcombank" },
      suKien: "da_hoan_tien",
    });
  });

  it("thao tác không hợp lệ với trạng thái hiện tại thì bị từ chối", () => {
    expect(apDungThaoTac(don({ trangThaiDon: "da_giao" }), { loai: "admin_huy", lyDo: "x", congLaiTonKho: true }, "admin", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(don({ trangThaiDon: "dang_chuan_bi" }), { loai: "khach_huy" }, "khach", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(don(), { loai: "xac_nhan" }, "khach", bayGio)).toMatchObject({ ok: false });
  });
});

describe("linkTraCuu", () => {
  it("dựng link theo hãng; hãng Khác thì không có link", () => {
    expect(linkTraCuu("GHN", "GA12")).toContain("GA12");
    expect(linkTraCuu("Khác", "X")).toBeNull();
  });
  it("mã vận đơn được mã hoá trong URL", () => {
    expect(linkTraCuu("GHTK", "a/b?c")).toContain(encodeURIComponent("a/b?c"));
  });
});

describe("VietQR (dòng 2, 6, 9)", () => {
  const qr = (sua: Partial<DonTrangThai> = {}) => don({ phuongThuc: "vietqr", ...sua });

  it("2. nhận tiền: hệ thống (webhook khớp) hoặc admin xác nhận tay", () => {
    expect(thaoTacHopLe(qr(), "he_thong")).toEqual(["nhan_tien", "huy_qua_han"]);
    expect(thaoTacHopLe(qr(), "admin")).toEqual(["nhan_tien", "admin_huy"]);
    expect(apDungThaoTac(qr(), { loai: "nhan_tien" }, "he_thong", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan", ngayThanhToan: bayGio, canKiemTra: false },
      suKien: "nhan_tien_tu_dong",
    });
    expect(apDungThaoTac(qr(), { loai: "nhan_tien" }, "admin", bayGio)).toMatchObject({ ok: true, suKien: "nhan_tien_tay" });
  });

  it("6. huỷ quá hạn: chỉ hệ thống, chỉ khi đã quá hạn; cộng lại tồn kho", () => {
    const quaHan = qr({ hanThanhToan: new Date(bayGio.getTime() - 1) });
    expect(apDungThaoTac(qr({ hanThanhToan: new Date(bayGio.getTime() + 1) }), { loai: "huy_qua_han" }, "he_thong", bayGio)).toMatchObject({ ok: false });
    expect(apDungThaoTac(quaHan, { loai: "huy_qua_han" }, "he_thong", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "da_huy" },
      congLaiTonKho: true,
      suKien: "huy_qua_han",
      nhatKy: { lyDo: "Quá hạn thanh toán" },
    });
    expect(thaoTacHopLe(quaHan, "admin")).not.toContain("huy_qua_han");
  });

  it("9. khôi phục: VietQR đã huỷ, Cần kiểm tra → Đang chuẩn bị + Đã thanh toán, trừ lại tồn kho, gỡ cờ", () => {
    const d = qr({ trangThaiDon: "da_huy", canKiemTra: true });
    expect(thaoTacHopLe(d, "admin")).toContain("khoi_phuc");
    expect(apDungThaoTac(d, { loai: "khoi_phuc" }, "admin", bayGio)).toMatchObject({
      ok: true,
      capNhat: { trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan", canKiemTra: false, ngayThanhToan: bayGio },
      truLaiTonKho: true,
    });
    expect(thaoTacHopLe(qr({ trangThaiDon: "da_huy" }), "admin")).not.toContain("khoi_phuc");
  });

  it("gỡ cờ Cần kiểm tra khi admin đã xử lý xong", () => {
    const d = qr({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan", canKiemTra: true });
    expect(thaoTacHopLe(d, "admin")).toContain("go_co");
    expect(apDungThaoTac(d, { loai: "go_co" }, "admin", bayGio)).toMatchObject({ ok: true, capNhat: { canKiemTra: false } });
  });
});
