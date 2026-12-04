import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { donHang, maGiamGia, type BanSaoMaGiamGia } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import {
  danhSachMaGiamGia,
  doiTrangThaiMa,
  layMaGiamGia,
  luuMaGiamGia,
  moTaGiaTri,
  sangGioVnO,
  xoaMaGiamGia,
  type NhapMaGiamGia,
} from "./ma-giam-gia";

let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
});

const hopLe: NhapMaGiamGia = {
  ma: " tet10 ",
  loai: "phan_tram",
  giaTri: "10",
  mucTran: "50.000",
  donToiThieu: "",
  batDau: "",
  ketThuc: "",
  tongLuotToiDa: "",
  moiSdtMotLan: false,
  trangThai: "bat",
};

const layRow = async (id: number) => (await db.select().from(maGiamGia).where(eq(maGiamGia.id, id)))[0];

async function tao(nhap: Partial<NhapMaGiamGia> = {}) {
  const kq = await luuMaGiamGia(db, null, { ...hopLe, ...nhap });
  if (!kq.ok) throw new Error(JSON.stringify(kq.loi));
  return kq.id;
}

async function taoDon(banSao: BanSaoMaGiamGia | null) {
  await db.insert(donHang).values({
    maDon: crypto.randomUUID().slice(0, 8),
    token: crypto.randomUUID(),
    hoTen: "An",
    sdt: "0912345678",
    email: "an@example.com",
    tinhMa: "01",
    tinhTen: "Hà Nội",
    xaMa: "00004",
    xaTen: "Ba Đình",
    diaChiChiTiet: "1",
    phuongThuc: "cod",
    tienHang: 100_000,
    maGiamGia: banSao,
    phiShip: 0,
    vungGiao: "lien_mien",
    canNangTinhPhiGram: 1,
    tongTien: 100_000,
  });
}

describe("luuMaGiamGia: tạo mới", () => {
  it("chuẩn hoá mã thành in hoa, tiền có dấu chấm nghìn, ô trống thành null", async () => {
    const id = await tao();
    expect(await layRow(id)).toMatchObject({
      ma: "TET10",
      loai: "phan_tram",
      giaTri: 10,
      mucTran: 50_000,
      donToiThieu: null,
      batDau: null,
      ketThuc: null,
      tongLuotToiDa: null,
      moiSdtMotLan: false,
      trangThai: "bat",
      daDung: 0,
    });
  });

  it("mã: chỉ chữ không dấu và số, 3–20 ký tự", async () => {
    for (const ma of ["", "AB", "TẾT10", "TET 10", "TET-10", "A".repeat(21)]) {
      const kq = await luuMaGiamGia(db, null, { ...hopLe, ma });
      expect(kq.ok, ma).toBe(false);
      if (!kq.ok) expect(kq.loi.ma, ma).toBeTruthy();
    }
    expect((await luuMaGiamGia(db, null, { ...hopLe, ma: "abc" })).ok).toBe(true);
  });

  it("mã trùng (không phân biệt hoa thường) bị chặn", async () => {
    await tao({ ma: "TET10" });
    const kq = await luuMaGiamGia(db, null, { ...hopLe, ma: "Tet10" });
    expect(kq).toEqual({ ok: false, loi: { ma: expect.stringContaining("đã có") } });
  });

  it("không ghi được daDung từ form", async () => {
    const id = await tao({ daDung: 5 } as Partial<NhapMaGiamGia>);
    expect((await layRow(id)).daDung).toBe(0);
  });
});

describe("luuMaGiamGia: theo loại", () => {
  it("phan_tram: giá trị nguyên 1–100, mức trần tuỳ chọn (bội 1.000, > 0)", async () => {
    for (const giaTri of ["0", "101", "10.5", "", "abc"]) {
      const kq = await luuMaGiamGia(db, null, { ...hopLe, giaTri });
      expect(kq.ok, giaTri).toBe(false);
      if (!kq.ok) expect(kq.loi.giaTri, giaTri).toBeTruthy();
    }
    for (const mucTran of ["0", "1500"]) {
      const kq = await luuMaGiamGia(db, null, { ...hopLe, mucTran });
      expect(kq.ok, mucTran).toBe(false);
      if (!kq.ok) expect(kq.loi.mucTran).toBeTruthy();
    }
    const id = await tao({ ma: "PT100", giaTri: 100, mucTran: "" });
    expect(await layRow(id)).toMatchObject({ giaTri: 100, mucTran: null });
  });

  it("so_tien: giá trị > 0, bội 1.000; không có mức trần", async () => {
    const coBan = { ...hopLe, ma: "GIAM30K", loai: "so_tien" as const, mucTran: "" };
    for (const giaTri of ["0", "30500", ""]) {
      const kq = await luuMaGiamGia(db, null, { ...coBan, giaTri });
      expect(kq.ok, giaTri).toBe(false);
      if (!kq.ok) expect(kq.loi.giaTri).toBeTruthy();
    }
    const coTran = await luuMaGiamGia(db, null, { ...coBan, giaTri: "30000", mucTran: "50000" });
    expect(coTran.ok).toBe(false);
    if (!coTran.ok) expect(coTran.loi.mucTran).toBeTruthy();

    const id = await tao({ ...coBan, giaTri: "30.000" });
    expect(await layRow(id)).toMatchObject({ loai: "so_tien", giaTri: 30_000, mucTran: null });
  });

  it("mien_ship: giá trị 0, không có mức trần", async () => {
    const coBan = { ...hopLe, ma: "FREESHIP", loai: "mien_ship" as const, mucTran: "" };
    const id = await tao({ ...coBan, giaTri: "" });
    expect(await layRow(id)).toMatchObject({ loai: "mien_ship", giaTri: 0, mucTran: null });

    const coGiaTri = await luuMaGiamGia(db, null, { ...coBan, ma: "FS2", giaTri: "10" });
    expect(coGiaTri.ok).toBe(false);
    const coTran = await luuMaGiamGia(db, null, { ...coBan, ma: "FS3", giaTri: "", mucTran: "1000" });
    expect(coTran.ok).toBe(false);
  });

  it("đơn tối thiểu ≥ 0 bội 1.000; tổng lượt nguyên ≥ 1", async () => {
    for (const [k, v] of [
      ["donToiThieu", "-1000"],
      ["donToiThieu", "1500"],
      ["tongLuotToiDa", "0"],
      ["tongLuotToiDa", "2.5"],
    ] as const) {
      const kq = await luuMaGiamGia(db, null, { ...hopLe, [k]: v });
      expect(kq.ok, `${k}=${v}`).toBe(false);
      if (!kq.ok) expect(kq.loi[k]).toBeTruthy();
    }
    const id = await tao({ donToiThieu: "300.000", tongLuotToiDa: "100", moiSdtMotLan: true });
    expect(await layRow(id)).toMatchObject({ donToiThieu: 300_000, tongLuotToiDa: 100, moiSdtMotLan: true });
  });
});

describe("luuMaGiamGia: thời gian hiệu lực (giờ Việt Nam → UTC)", () => {
  it("ô datetime-local hiểu là giờ Việt Nam, lưu UTC", async () => {
    const id = await tao({ batDau: "2027-01-01T00:00", ketThuc: "2027-02-10T23:59" });
    const r = await layRow(id);
    expect(r.batDau?.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(r.ketThuc?.toISOString()).toBe("2027-02-10T16:59:00.000Z");
  });

  it("đổi ngược UTC → giá trị ô nhập theo giờ Việt Nam", () => {
    expect(sangGioVnO(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01T00:00");
    expect(sangGioVnO(null)).toBe("");
  });

  it("kết thúc phải sau bắt đầu; ngày sai bị chặn", async () => {
    const bang = await luuMaGiamGia(db, null, { ...hopLe, batDau: "2027-01-01T00:00", ketThuc: "2027-01-01T00:00" });
    expect(bang.ok).toBe(false);
    if (!bang.ok) expect(bang.loi.ketThuc).toBeTruthy();
    for (const batDau of ["2027-02-30T00:00", "01/01/2027", "2027-01-01"]) {
      const kq = await luuMaGiamGia(db, null, { ...hopLe, batDau });
      expect(kq.ok, batDau).toBe(false);
      if (!kq.ok) expect(kq.loi.batDau).toBeTruthy();
    }
  });
});

describe("luuMaGiamGia: sửa", () => {
  it("mã chưa dùng: sửa được mọi trường, kể cả mã và loại", async () => {
    const id = await tao();
    const kq = await luuMaGiamGia(db, id, { ...hopLe, ma: "GIAM20K", loai: "so_tien", giaTri: "20000", mucTran: "" });
    expect(kq).toEqual({ ok: true, id });
    expect(await layRow(id)).toMatchObject({ ma: "GIAM20K", loai: "so_tien", giaTri: 20_000 });
  });

  it("giữ nguyên mã của chính nó không bị báo trùng", async () => {
    const id = await tao();
    expect(await luuMaGiamGia(db, id, { ...hopLe, ma: "TET10", trangThai: "tat" })).toEqual({ ok: true, id });
  });

  it("không tìm thấy thì báo lỗi", async () => {
    const kq = await luuMaGiamGia(db, 999, hopLe);
    expect(kq.ok).toBe(false);
  });

  it("tổng lượt tối đa không nhỏ hơn số lượt đã dùng", async () => {
    const id = await tao();
    await db.update(maGiamGia).set({ daDung: 5 }).where(eq(maGiamGia.id, id));
    const kq = await luuMaGiamGia(db, id, { ...hopLe, tongLuotToiDa: "4" });
    expect(kq.ok).toBe(false);
    if (!kq.ok) expect(kq.loi.tongLuotToiDa).toContain("5");
    expect((await luuMaGiamGia(db, id, { ...hopLe, tongLuotToiDa: "5" })).ok).toBe(true);
  });

  describe("mã đã dùng (daDung > 0 hoặc có đơn mang mã, kể cả đơn đã huỷ)", () => {
    const capDaDung = [
      ["daDung > 0", async (id: number) => void (await db.update(maGiamGia).set({ daDung: 1 }).where(eq(maGiamGia.id, id)))],
      ["có đơn mang bản sao mã", async () => taoDon({ ma: "TET10", loai: "phan_tram", giaTri: 10 })],
    ] as const;

    for (const [ten, danhDauDaDung] of capDaDung) {
      it(`${ten}: không đổi được mã, loại, giá trị`, async () => {
        const id = await tao();
        await danhDauDaDung(id);
        for (const [nhap, truong] of [
          [{ ma: "TET11" }, "ma"],
          [{ loai: "so_tien", giaTri: "10000", mucTran: "" }, "loai"],
          [{ giaTri: "15" }, "giaTri"],
        ] as const) {
          const kq = await luuMaGiamGia(db, id, { ...hopLe, ...nhap });
          expect(kq.ok, truong).toBe(false);
          if (!kq.ok) expect(kq.loi[truong], truong).toContain("đã được dùng");
        }
        expect((await layRow(id)).ma).toBe("TET10");
      });

      it(`${ten}: vẫn đổi được thời gian, giới hạn, đơn tối thiểu, trạng thái`, async () => {
        const id = await tao();
        await danhDauDaDung(id);
        const kq = await luuMaGiamGia(db, id, {
          ...hopLe,
          ma: "tet10",
          mucTran: "40000",
          donToiThieu: "100000",
          ketThuc: "2027-03-01T00:00",
          tongLuotToiDa: "50",
          moiSdtMotLan: true,
          trangThai: "tat",
        });
        expect(kq).toEqual({ ok: true, id });
        expect(await layRow(id)).toMatchObject({ mucTran: 40_000, donToiThieu: 100_000, tongLuotToiDa: 50, moiSdtMotLan: true, trangThai: "tat" });
      });
    }

    it("đơn mang mã khác không làm mã này thành đã dùng", async () => {
      const id = await tao();
      await taoDon({ ma: "KHAC", loai: "so_tien", giaTri: 10_000 });
      await taoDon(null);
      expect((await luuMaGiamGia(db, id, { ...hopLe, ma: "TET11" })).ok).toBe(true);
    });
  });
});

describe("xoaMaGiamGia", () => {
  it("mã chưa dùng xoá được", async () => {
    const id = await tao();
    expect(await xoaMaGiamGia(db, id)).toEqual({ ok: true });
    expect(await layRow(id)).toBeUndefined();
  });

  it("mã có đơn (kể cả daDung = 0 vì đơn đã huỷ) không xoá được", async () => {
    const id = await tao();
    await taoDon({ ma: "TET10", loai: "phan_tram", giaTri: 10 });
    const kq = await xoaMaGiamGia(db, id);
    expect(kq.ok).toBe(false);
    expect(await layRow(id)).toBeDefined();
  });

  it("mã có daDung > 0 không xoá được", async () => {
    const id = await tao();
    await db.update(maGiamGia).set({ daDung: 2 }).where(eq(maGiamGia.id, id));
    expect((await xoaMaGiamGia(db, id)).ok).toBe(false);
  });
});

describe("doiTrangThaiMa", () => {
  it("Bật/Tắt, kể cả mã đã dùng", async () => {
    const id = await tao();
    await taoDon({ ma: "TET10", loai: "phan_tram", giaTri: 10 });
    expect(await doiTrangThaiMa(db, id, "tat")).toEqual({ ok: true });
    expect((await layRow(id)).trangThai).toBe("tat");
    expect(await doiTrangThaiMa(db, id, "bat")).toEqual({ ok: true });
    expect((await layRow(id)).trangThai).toBe("bat");
    expect((await doiTrangThaiMa(db, 999, "bat")).ok).toBe(false);
  });
});

describe("đọc", () => {
  it("danh sách và chi tiết có cờ daDuocDung", async () => {
    const a = await tao({ ma: "AAA" });
    const b = await tao({ ma: "BBB" });
    await taoDon({ ma: "BBB", loai: "phan_tram", giaTri: 10 });
    const ds = await danhSachMaGiamGia(db);
    expect(ds.map((m) => [m.ma, m.daDuocDung])).toEqual([
      ["AAA", false],
      ["BBB", true],
    ]);
    expect((await layMaGiamGia(db, b))?.daDuocDung).toBe(true);
    expect((await layMaGiamGia(db, a))?.daDuocDung).toBe(false);
    expect(await layMaGiamGia(db, 999)).toBeUndefined();
  });
});

describe("moTaGiaTri", () => {
  it("hiển thị theo loại", () => {
    expect(moTaGiaTri({ loai: "phan_tram", giaTri: 10, mucTran: 50_000 })).toBe("10% (tối đa 50.000đ)");
    expect(moTaGiaTri({ loai: "phan_tram", giaTri: 15, mucTran: null })).toBe("15%");
    expect(moTaGiaTri({ loai: "so_tien", giaTri: 30_000, mucTran: null })).toBe("30.000đ");
    expect(moTaGiaTri({ loai: "mien_ship", giaTri: 0, mucTran: null })).toBe("Miễn ship");
  });
});
