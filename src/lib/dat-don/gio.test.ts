import { docGio } from "./dong-gio";
import { gioSchema } from "./gio";
import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { taiDanhMucHang, type DanhMucHang } from "@/lib/danh-muc-hang/tai";
import { dinhGiaGio, khoaDong, type DongGio } from "./gio";

let dm: DanhMucHang;
beforeAll(async () => {
  const db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await chenDanhMucHang(db, DU_LIEU_TEST);
  dm = await taiDanhMucHang(db);
});

const qc = (dacSan: string, quyCach: string, soLuong = 1): DongGio => ({ loai: "quy_cach", dacSan, quyCach, soLuong });
const hq = (hopQua: string, soLuong = 1): DongGio => ({ loai: "hop_qua", hopQua, soLuong });

describe("khoaDong", () => {
  it("khoá duy nhất cho mỗi món trong giỏ", () => {
    expect(khoaDong(qc("pia", "hop-8"))).toBe("qc:pia/hop-8");
    expect(khoaDong(hq("tet-ba-mien"))).toBe("hq:tet-ba-mien");
  });
});

describe("dinhGiaGio", () => {
  it("định giá Quy cách theo giá hiện tại", () => {
    const kq = dinhGiaGio(dm, [qc("me-xung", "goi-250", 2)]);
    expect(kq.loi).toEqual([]);
    expect(kq.dong).toEqual([
      expect.objectContaining({
        khoa: "qc:me-xung/goi-250",
        loai: "quy_cach",
        ten: "Mè xửng",
        tenQuyCach: "Gói 250g",
        donGia: 60_000,
        soLuong: 2,
        canNangGram: 280,
        toiDa: 9,
        href: "/dac-san/me-xung?quy-cach=goi-250",
      }),
    ]);
  });

  it("định giá Hộp quà và kèm thành phần", () => {
    const [dong] = dinhGiaGio(dm, [hq("tet-ba-mien")]).dong;
    expect(dong).toMatchObject({ loai: "hop_qua", ten: "Hộp Tết ba miền", donGia: 220_000, canNangGram: 2 * 280 + 250 + 200, toiDa: 3 });
    expect(dong.thanhPhan).toEqual([
      expect.objectContaining({ dacSan: "Mè xửng", quyCach: "Gói 250g", soLuong: 2 }),
      expect.objectContaining({ dacSan: "Trà Thái Nguyên", quyCach: "Gói 200g", soLuong: 1 }),
    ]);
  });

  it("món không tồn tại, đang Ẩn, hết hàng thì báo lỗi theo dòng và bỏ khỏi giỏ đã định giá", () => {
    const kq = dinhGiaGio(dm, [
      qc("khong-co", "x"),
      qc("nuoc-mam", "chai-500"),
      qc("keo-dua", "goi-an"),
      qc("pia", "hop-4"),
      hq("hop-an"),
    ]);
    expect(kq.dong).toEqual([]);
    expect(kq.loi.map((l) => [l.khoa, l.loai])).toEqual([
      ["qc:khong-co/x", "khong_ton_tai"],
      ["qc:nuoc-mam/chai-500", "ngung_ban"],
      ["qc:keo-dua/goi-an", "ngung_ban"],
      ["qc:pia/hop-4", "het_hang"],
      ["hq:hop-an", "ngung_ban"],
    ]);
  });

  it("vượt tồn kho thì báo còn lại bao nhiêu", () => {
    const kq = dinhGiaGio(dm, [qc("tra-thai", "goi-200", 4)]);
    expect(kq.loi).toEqual([expect.objectContaining({ khoa: "qc:tra-thai/goi-200", loai: "khong_du_hang", conLai: 3 })]);
  });

  it("cộng dồn nhu cầu khi cùng Quy cách vừa mua lẻ vừa nằm trong Hộp quà", () => {
    // trà còn 3: 2 hộp (mỗi hộp 1 gói trà) + 2 gói lẻ = 4 > 3
    const kq = dinhGiaGio(dm, [hq("tet-ba-mien", 2), qc("tra-thai", "goi-200", 2)]);
    expect(kq.loi.map((l) => l.loai)).toEqual(["khong_du_hang", "khong_du_hang"]);
    expect(dinhGiaGio(dm, [hq("tet-ba-mien", 2), qc("tra-thai", "goi-200", 1)]).loi).toEqual([]);
  });

  it("số lượng ngoài 1–20 là không hợp lệ", () => {
    expect(dinhGiaGio(dm, [qc("pia", "hop-8", 21)]).loi[0].loai).toBe("so_luong_khong_hop_le");
    expect(dinhGiaGio(dm, [qc("pia", "hop-8", 0)]).loi[0].loai).toBe("so_luong_khong_hop_le");
  });

  it("gộp các dòng trùng món trước khi kiểm tra giới hạn 20 (không lách bằng cách lặp dòng)", () => {
    const kq = dinhGiaGio(dm, [qc("pia", "hop-8", 15), qc("pia", "hop-8", 10)]);
    expect(kq.dong).toEqual([]);
    expect(kq.loi).toEqual([expect.objectContaining({ khoa: "qc:pia/hop-8", loai: "so_luong_khong_hop_le" })]);
    const gop = dinhGiaGio(dm, [qc("pia", "hop-8", 2), qc("pia", "hop-8", 3)]);
    expect(gop.dong).toEqual([expect.objectContaining({ khoa: "qc:pia/hop-8", soLuong: 5 })]);
  });
});

describe("docGio (kiểm giỏ ở trình duyệt, không dùng zod)", () => {
  const dai = "x".repeat(201);
  const mau: unknown[] = [
    [],
    [{ loai: "quy_cach", dacSan: "pia", quyCach: "hop-4", soLuong: 2 }],
    [{ loai: "hop_qua", hopQua: "tet", soLuong: 1, thua: true }],
    [{ loai: "quy_cach", dacSan: "pia", quyCach: "hop-4", soLuong: 0 }, { loai: "hop_qua", hopQua: "tet", soLuong: -3 }],
    Array.from({ length: 50 }, () => ({ loai: "hop_qua", hopQua: "tet", soLuong: 1 })),
    Array.from({ length: 51 }, () => ({ loai: "hop_qua", hopQua: "tet", soLuong: 1 })),
    [{ loai: "quy_cach", dacSan: "pia", soLuong: 1 }],
    [{ loai: "quy_cach", dacSan: dai, quyCach: "a", soLuong: 1 }],
    [{ loai: "hop_qua", hopQua: "tet", soLuong: 1.5 }],
    [{ loai: "hop_qua", hopQua: "tet", soLuong: "2" }],
    [{ loai: "hop_qua", hopQua: 5, soLuong: 1 }],
    [{ loai: "khac", hopQua: "tet", soLuong: 1 }],
    [null],
    ["chuoi"],
    { loai: "hop_qua" },
    "rac",
    null,
  ];
  it.each(mau.map((m, i) => [i, m]))("mẫu %i: cùng kết quả với gioSchema", (_i, m) => {
    const z = gioSchema.safeParse(m);
    expect(docGio(m)).toEqual(z.success ? z.data : null);
  });
});
