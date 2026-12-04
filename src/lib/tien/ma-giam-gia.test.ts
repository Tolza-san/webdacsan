import { describe, expect, it } from "vitest";
import {
  chuanHoaMa,
  kiemTraMaGiamGia,
  THONG_BAO_LOI_MA,
  tinhTienGiam,
  type MaGiamGia,
} from "./ma-giam-gia";

const bayGio = new Date("2026-12-04T05:00:00Z");

const ma = (sua: Partial<MaGiamGia> = {}): MaGiamGia => ({
  ma: "TET2027",
  loai: "phan_tram",
  giaTri: 10,
  mucTran: null,
  donToiThieu: null,
  batDau: null,
  ketThuc: null,
  tongLuotToiDa: null,
  moiSdtMotLan: false,
  trangThai: "bat",
  daDung: 0,
  ...sua,
});

const kiemTra = (m: MaGiamGia | undefined, sua: { tienHang?: number; sdtDaDung?: boolean } = {}) =>
  kiemTraMaGiamGia(m, { tienHang: 300_000, bayGio, sdtDaDung: false, ...sua });

describe("chuanHoaMa", () => {
  it("bỏ khoảng trắng hai đầu và đổi sang chữ in hoa", () => {
    expect(chuanHoaMa("  tet2027 ")).toBe("TET2027");
  });
  it("trả null nếu có ký tự ngoài chữ và số", () => {
    expect(chuanHoaMa("TET-2027")).toBeNull();
    expect(chuanHoaMa("")).toBeNull();
    expect(chuanHoaMa("TẾT")).toBeNull();
  });
});

describe("kiemTraMaGiamGia", () => {
  it("mã hợp lệ", () => {
    expect(kiemTra(ma())).toEqual({ ok: true });
  });

  it("không có mã thì là không tồn tại", () => {
    expect(kiemTra(undefined)).toEqual({ ok: false, lyDo: "khong_ton_tai" });
  });

  it("mã đang Tắt cũng báo không tồn tại", () => {
    expect(kiemTra(ma({ trangThai: "tat" }))).toEqual({ ok: false, lyDo: "khong_ton_tai" });
  });

  it("chưa tới ngày bắt đầu", () => {
    const m = ma({ batDau: new Date("2026-12-05T00:00:00Z") });
    expect(kiemTra(m)).toEqual({ ok: false, lyDo: "chua_hieu_luc" });
  });

  it("đã qua ngày kết thúc", () => {
    const m = ma({ ketThuc: new Date("2026-12-04T04:59:59Z") });
    expect(kiemTra(m)).toEqual({ ok: false, lyDo: "het_han" });
  });

  it("đúng mốc bắt đầu và kết thúc thì vẫn hợp lệ", () => {
    expect(kiemTra(ma({ batDau: bayGio, ketThuc: bayGio }))).toEqual({ ok: true });
  });

  it("chưa đạt đơn tối thiểu", () => {
    const m = ma({ donToiThieu: 300_001 });
    expect(kiemTra(m)).toEqual({ ok: false, lyDo: "chua_dat_don_toi_thieu" });
    expect(kiemTra(ma({ donToiThieu: 300_000 }))).toEqual({ ok: true });
  });

  it("hết lượt", () => {
    expect(kiemTra(ma({ tongLuotToiDa: 5, daDung: 5 }))).toEqual({ ok: false, lyDo: "het_luot" });
    expect(kiemTra(ma({ tongLuotToiDa: 5, daDung: 4 }))).toEqual({ ok: true });
  });

  it("mỗi SĐT một lần: SĐT đã dùng thì từ chối", () => {
    const m = ma({ moiSdtMotLan: true });
    expect(kiemTra(m, { sdtDaDung: true })).toEqual({ ok: false, lyDo: "sdt_da_dung" });
    expect(kiemTra(m, { sdtDaDung: false })).toEqual({ ok: true });
  });

  it("không giới hạn theo SĐT thì bỏ qua cờ SĐT đã dùng", () => {
    expect(kiemTra(ma(), { sdtDaDung: true })).toEqual({ ok: true });
  });

  it("mỗi lý do đều có thông báo tiếng Việt", () => {
    for (const thongBao of Object.values(THONG_BAO_LOI_MA)) {
      expect(thongBao.length).toBeGreaterThan(0);
    }
  });
});

describe("tinhTienGiam", () => {
  it("phần trăm: làm tròn xuống tới nghìn", () => {
    // 345.600 × 10% = 34.560 → 34.000
    expect(tinhTienGiam(ma({ giaTri: 10 }), 345_600)).toBe(34_000);
  });

  it("phần trăm: không vượt mức trần", () => {
    expect(tinhTienGiam(ma({ giaTri: 20, mucTran: 50_000 }), 1_000_000)).toBe(50_000);
  });

  it("số tiền: trừ đúng giá trị", () => {
    expect(tinhTienGiam(ma({ loai: "so_tien", giaTri: 30_000 }), 300_000)).toBe(30_000);
  });

  it("số tiền: không vượt quá tiền hàng", () => {
    expect(tinhTienGiam(ma({ loai: "so_tien", giaTri: 100_000 }), 80_000)).toBe(80_000);
  });

  it("phần trăm 100% cũng không vượt tiền hàng", () => {
    expect(tinhTienGiam(ma({ giaTri: 100 }), 80_500)).toBe(80_000);
  });

  it("miễn ship: tiền giảm bằng 0", () => {
    expect(tinhTienGiam(ma({ loai: "mien_ship", giaTri: 0 }), 300_000)).toBe(0);
  });
});
