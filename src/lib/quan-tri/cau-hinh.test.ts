import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { cauHinhCuaHang } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { capNhatCauHinh, type NhapCuaHang, type NhapPhiShip } from "./cau-hinh";

let db: Db;
const layCauHinh = async () => (await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1)))[0];

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "T", khauHieu: "k" });
});

const cuaHangHopLe: NhapCuaHang = {
  tenCuaHang: "  Đặc Sản Quê Nhà  ",
  khauHieu: "Quà quê ba miền",
  phapLyTenChuThe: "Hộ kinh doanh A",
  phapLyDiaChi: "1 Đường B",
  phapLyNguoiDaiDien: "Nguyễn Văn C",
  phapLySoDkkd: "41X8-1",
  phapLyNgayCapDkkd: "01/01/2026",
  phapLyNoiCapDkkd: "Phòng Kinh tế",
  phapLyMst: "0123456789",
  phapLySdt: "0900 000 000",
  phapLyEmail: "lienhe@example.com",
  phapLyLinkThongBao: "https://online.gov.vn/Home/WebDetails/1",
  phapLyAnhThongBao: "",
  nhanDon: true,
  thongBaoTatNhanDon: "Cửa hàng sắp mở bán",
  nguongSapHet: "5",
};

const phiShipHopLe: NhapPhiShip = {
  tinhGuiMa: "79",
  bangPhiShip: {
    noi_tinh: { giaNen: "20000", giaMoi500g: "3000" },
    noi_mien: { giaNen: "30000", giaMoi500g: "4000" },
    lien_mien: { giaNen: "35000", giaMoi500g: "5000" },
  },
  canNangDongGoiGram: "200",
  tatMienPhi: false,
  nguongMienPhi: "500000",
  gioiHanCanNangGram: "20000",
};

describe("capNhatCauHinh: cửa hàng", () => {
  it("lưu được, cắt khoảng trắng, URL rỗng thành null", async () => {
    expect(await capNhatCauHinh(db, "cua_hang", cuaHangHopLe)).toEqual({ ok: true });
    expect(await layCauHinh()).toMatchObject({
      tenCuaHang: "Đặc Sản Quê Nhà",
      phapLyEmail: "lienhe@example.com",
      phapLyLinkThongBao: "https://online.gov.vn/Home/WebDetails/1",
      phapLyAnhThongBao: null,
      nguongSapHet: 5,
    });
  });

  it("tắt rồi bật lại Nhận đơn đều được lưu", async () => {
    await capNhatCauHinh(db, "cua_hang", { ...cuaHangHopLe, nhanDon: false, thongBaoTatNhanDon: "Tạm nghỉ Tết" });
    expect(await layCauHinh()).toMatchObject({ nhanDon: false, thongBaoTatNhanDon: "Tạm nghỉ Tết" });
    await capNhatCauHinh(db, "cua_hang", { ...cuaHangHopLe, nhanDon: true });
    expect((await layCauHinh()).nhanDon).toBe(true);
  });

  it("từ chối email sai, URL sai, tên trống, ngưỡng âm; không ghi gì", async () => {
    const kq = await capNhatCauHinh(db, "cua_hang", {
      ...cuaHangHopLe,
      tenCuaHang: "   ",
      phapLyEmail: "khong-phai-email",
      phapLyLinkThongBao: "javascript:alert(1)",
      nguongSapHet: "-1",
    });
    expect(kq.ok).toBe(false);
    if (kq.ok) return;
    expect(Object.keys(kq.loi).sort()).toEqual(["nguongSapHet", "phapLyEmail", "phapLyLinkThongBao", "tenCuaHang"]);
    expect((await layCauHinh()).tenCuaHang).toBe("T");
  });

  it("ảnh Đã thông báo nhận đường dẫn tương đối /…", async () => {
    expect(await capNhatCauHinh(db, "cua_hang", { ...cuaHangHopLe, phapLyAnhThongBao: "/anh/da-thong-bao.png" })).toEqual({ ok: true });
    expect((await layCauHinh()).phapLyAnhThongBao).toBe("/anh/da-thong-bao.png");
  });
});

describe("capNhatCauHinh: phí ship", () => {
  it("lưu bảng giá và các ngưỡng", async () => {
    const bang = { ...phiShipHopLe.bangPhiShip, lien_mien: { giaNen: "40000", giaMoi500g: "6000" } };
    expect(await capNhatCauHinh(db, "phi_ship", { ...phiShipHopLe, tinhGuiMa: "01", bangPhiShip: bang })).toEqual({ ok: true });
    expect(await layCauHinh()).toMatchObject({
      tinhGuiMa: "01",
      bangPhiShip: { lien_mien: { giaNen: 40_000, giaMoi500g: 6_000 } },
      nguongMienPhi: 500_000,
    });
  });

  it("tắt miễn phí ship thì ngưỡng lưu null (bỏ qua ô ngưỡng)", async () => {
    expect(await capNhatCauHinh(db, "phi_ship", { ...phiShipHopLe, tatMienPhi: true, nguongMienPhi: "" })).toEqual({ ok: true });
    expect((await layCauHinh()).nguongMienPhi).toBeNull();
  });

  it("từ chối giá không chia hết cho 1.000 và số âm", async () => {
    const kq = await capNhatCauHinh(db, "phi_ship", {
      ...phiShipHopLe,
      bangPhiShip: { ...phiShipHopLe.bangPhiShip, noi_tinh: { giaNen: "20500", giaMoi500g: "-1000" } },
      canNangDongGoiGram: "-5",
    });
    expect(kq.ok).toBe(false);
    if (kq.ok) return;
    expect(Object.keys(kq.loi).sort()).toEqual([
      "bangPhiShip.noi_tinh.giaMoi500g",
      "bangPhiShip.noi_tinh.giaNen",
      "canNangDongGoiGram",
    ]);
    expect((await layCauHinh()).bangPhiShip.noi_tinh.giaNen).toBe(20_000);
  });

  it("từ chối mã tỉnh không có trong 34 tỉnh, giới hạn cân nặng 0, ngưỡng trống khi đang bật", async () => {
    const kq = await capNhatCauHinh(db, "phi_ship", { ...phiShipHopLe, tinhGuiMa: "99", gioiHanCanNangGram: "0", nguongMienPhi: "" });
    expect(kq.ok).toBe(false);
    if (kq.ok) return;
    expect(Object.keys(kq.loi).sort()).toEqual(["gioiHanCanNangGram", "nguongMienPhi", "tinhGuiMa"]);
  });
});
