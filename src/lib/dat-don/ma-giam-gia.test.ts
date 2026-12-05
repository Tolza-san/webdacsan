import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { cauHinhCuaHang, donHang, maGiamGia } from "@/db/schema";
import { chenChinhSachV1, chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { datDon } from "./dat-don";
import type { DatDonInput } from "./dau-vao";
import { tinhXemLai } from "./xem-lai";

const bayGio = new Date("2026-12-04T05:00:00Z");
let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "T", khauHieu: "k" });
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const md = "x";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, bayGio);
  await db.insert(maGiamGia).values([
    { ma: "TET10", loai: "phan_tram", giaTri: 10, mucTran: 50_000 },
    { ma: "GIAM30K", loai: "so_tien", giaTri: 30_000, donToiThieu: 300_000 },
    { ma: "FREESHIP", loai: "mien_ship", giaTri: 0 },
    { ma: "HETHAN", loai: "phan_tram", giaTri: 15, ketThuc: new Date("2026-01-01T00:00:00Z") },
    { ma: "MOTLUOT", loai: "so_tien", giaTri: 10_000, tongLuotToiDa: 1 },
    { ma: "MOISDT", loai: "so_tien", giaTri: 10_000, moiSdtMotLan: true },
  ]);
});

// 4 hộp pía 150.000đ = 600.000đ (≥ 500.000 → miễn ship), giao Hà Nội (liên miền).
const gio = [{ loai: "quy_cach" as const, dacSan: "pia", quyCach: "hop-8", soLuong: 4 }];
async function tongDuKien(ma?: string, sdt = "0912345678") {
  const [ch] = await db.select().from(cauHinhCuaHang);
  const { timMaGiamGia, sdtDaDungMa } = await import("./ma-giam-gia");
  const m = ma ? await timMaGiamGia(db, ma) : undefined;
  const xl = tinhXemLai(await taiDanhMucHang(db), ch, gio, "01", bayGio, ma ? { ma: m, sdtDaDung: m ? await sdtDaDungMa(db, sdt, m.ma) : false } : null);
  return xl;
}
const vao = async (ma?: string, sdt = "0912345678"): Promise<DatDonInput> => {
  const xl = await tongDuKien(ma, sdt);
  return {
    maYeuCau: crypto.randomUUID(),
    gio,
    nguoiNhan: { hoTen: "An", sdt, email: "an@example.com" },
    diaChi: { tinhMa: "01", xaMa: "00004", diaChiChiTiet: "12 Phố Mẫu" },
    phuongThuc: "cod",
    maGiamGia: ma,
    dongY: { dieuKhoan: true, duLieu: true, khuyenMai: false },
    daThay: { tongTien: xl.tien?.ok ? xl.tien.tongTien : 0, dong: [{ khoa: "qc:pia/hop-8", donGia: 150_000, soLuong: 4 }] },
  };
};
const ngu = () => ({ db, bayGio, ip: null, userAgent: null, userId: null });
const daDung = async (ma: string) => (await db.select().from(maGiamGia).where(eq(maGiamGia.ma, ma)))[0].daDung;

describe("Mã giảm giá khi đặt đơn", () => {
  it("TET10: giảm 10% có trần 50.000đ, lưu bản sao mã trên đơn, tăng lượt dùng", async () => {
    const kq = await datDon(await vao("tet10"), ngu());
    if (!kq.ok) throw new Error(JSON.stringify(kq));
    const [don] = await db.select().from(donHang).where(eq(donHang.id, kq.donId));
    expect(don).toMatchObject({ tienHang: 600_000, tienGiam: 50_000, maGiamGia: { ma: "TET10", loai: "phan_tram", giaTri: 10 } });
    expect(await daDung("TET10")).toBe(1);
  });

  it("áp mã làm tiền hàng sau giảm dưới ngưỡng → mất miễn phí ship, xem lại báo rõ", async () => {
    const xl = await tongDuKien("TET10");
    // 600.000 − 50.000 = 550.000 ≥ 500.000: vẫn miễn phí
    expect(xl.matMienPhiShip).toBe(false);
    await db.update(maGiamGia).set({ mucTran: null }).where(eq(maGiamGia.ma, "TET10"));
    await db.update(maGiamGia).set({ giaTri: 20 }).where(eq(maGiamGia.ma, "TET10"));
    const xl2 = await tongDuKien("TET10");
    // 600.000 − 120.000 = 480.000 < 500.000 → mất miễn phí ship
    expect(xl2.matMienPhiShip).toBe(true);
    expect(xl2.tien).toMatchObject({ ok: true, tienGiam: 120_000 });
  });

  it("FREESHIP: tiền giảm 0, phí ship 0", async () => {
    const kq = await datDon({ ...(await vao("FREESHIP")), gio: [{ loai: "quy_cach", dacSan: "pia", quyCach: "hop-8", soLuong: 1 }], daThay: { tongTien: 150_000, dong: [{ khoa: "qc:pia/hop-8", donGia: 150_000, soLuong: 1 }] } }, ngu());
    if (!kq.ok) throw new Error(JSON.stringify(kq));
    expect((await db.select().from(donHang).where(eq(donHang.id, kq.donId)))[0]).toMatchObject({ tienGiam: 0, phiShip: 0, tongTien: 150_000 });
  });

  it("mã không hợp lệ: về bước Xem lại với lý do cụ thể, không tạo đơn", async () => {
    const hetHan = await datDon(await vao("HETHAN"), ngu());
    expect(hetHan).toMatchObject({ ok: false, loi: "can_xem_lai", thongBao: ["Mã giảm giá đã hết hạn."] });
    const khongCo = await datDon(await vao("KHONGCO"), ngu());
    expect(khongCo).toMatchObject({ ok: false, thongBao: ["Mã giảm giá không tồn tại."] });
    expect(await db.select().from(donHang)).toHaveLength(0);
  });

  it("hết lượt: đơn thứ hai bị từ chối", async () => {
    expect(await datDon(await vao("MOTLUOT"), ngu())).toMatchObject({ ok: true });
    expect(await datDon(await vao("MOTLUOT", "0987654321"), ngu())).toMatchObject({ ok: false, loi: "can_xem_lai" });
    expect(await daDung("MOTLUOT")).toBe(1);
  });

  it("mỗi SĐT một lần: cùng SĐT bị từ chối, SĐT khác được", async () => {
    expect(await datDon(await vao("MOISDT"), ngu())).toMatchObject({ ok: true });
    expect(await datDon(await vao("MOISDT", "0912 345 678"), ngu())).toMatchObject({ ok: false, thongBao: ["Số điện thoại này đã dùng mã giảm giá này."] });
    expect(await datDon(await vao("MOISDT", "0987654321"), ngu())).toMatchObject({ ok: true });
  });

  it("huỷ đơn hoàn lượt mã; SĐT đó dùng lại được mã mỗi-SĐT-một-lần", async () => {
    const kq = await datDon(await vao("MOISDT"), ngu());
    if (!kq.ok) throw new Error(JSON.stringify(kq));
    expect(await daDung("MOISDT")).toBe(1);
    await thucHienThaoTac(db, kq.donId, { loai: "khach_huy" }, { nguoi: "khach" }, bayGio);
    expect(await daDung("MOISDT")).toBe(0);
    expect(await datDon(await vao("MOISDT"), ngu())).toMatchObject({ ok: true });
  });
});
