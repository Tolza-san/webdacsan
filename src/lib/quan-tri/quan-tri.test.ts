import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { danhMuc, dacSan, diaDanh, donHang, dongDon, hopQua, quyCach, slugCu, type ThanhPhanDong } from "@/db/schema";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { dacSanThanhDauVao, luuDacSan, quyCachDaDung, xoaDacSan } from "./dac-san";
import { doiThuTuDanhMuc, luuDanhMuc, xoaDanhMuc } from "./danh-muc";
import { doiThuTuDiaDanh, luuDiaDanh, xoaDiaDanh } from "./dia-danh";
import type { DacSanDauVao, HopQuaDauVao } from "./dau-vao";
import { hopQuaThanhDauVao, luuHopQua, xoaHopQua } from "./hop-qua";

let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await chenDanhMucHang(db, DU_LIEU_TEST);
});

async function dacSanTheoSlug(slug: string) {
  const dm = await taiDanhMucHang(db);
  const ds = dm.dacSan.find((d) => d.slug === slug);
  if (!ds) throw new Error(slug);
  return ds;
}
async function hopQuaTheoSlug(slug: string) {
  const dm = await taiDanhMucHang(db);
  const hq = dm.hopQua.find((h) => h.slug === slug);
  if (!hq) throw new Error(slug);
  return hq;
}
const idQuyCach = async (dacSanSlug: string, slug: string) =>
  (await dacSanTheoSlug(dacSanSlug)).quyCach.find((q) => q.slug === slug)!.id;

/** Chèn một đơn tối thiểu với các dòng cho trước (chỉ để test việc "đã có trong đơn"). */
async function chenDon(dong: { loai: "quy_cach" | "hop_qua"; quyCachId?: number; hopQuaId?: number; thanhPhan?: ThanhPhanDong[] }[]) {
  const [d] = await db
    .insert(donHang)
    .values({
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
      tienHang: 1,
      phiShip: 0,
      vungGiao: "lien_mien",
      canNangTinhPhiGram: 1,
      tongTien: 1,
    })
    .returning({ id: donHang.id });
  for (const x of dong) {
    await db.insert(dongDon).values({
      donId: d.id,
      loai: x.loai,
      quyCachId: x.quyCachId ?? null,
      hopQuaId: x.hopQuaId ?? null,
      ten: "x",
      donGia: 1,
      soLuong: 1,
      canNangGram: 1,
      thanhPhan: x.thanhPhan ?? null,
    });
  }
}

const slugCuCua = async (loai: "dac_san" | "hop_qua" | "danh_muc" | "dia_danh", doiTuongId: number) =>
  (await db.select().from(slugCu).where(and(eq(slugCu.loai, loai), eq(slugCu.doiTuongId, doiTuongId)))).map((s) => s.slugCu).sort();

const nhanDu = {
  tenHangHoa: "Kẹo",
  thanhPhan: "Dừa",
  xuatXu: "Việt Nam",
  donViChiuTrachNhiem: "Cơ sở",
  diaChiDonVi: "Bến Tre",
  hanSuDung: "6 tháng",
  huongDanSuDung: "Dùng ngay",
  huongDanBaoQuan: "Khô ráo",
  canhBao: null,
  thongTinDinhDuong: null,
  soTuCongBo: null,
};

async function dacSanMoi(sua: Partial<DacSanDauVao> = {}): Promise<DacSanDauVao> {
  const keoDua = await dacSanTheoSlug("keo-dua");
  return {
    ten: "Kẹo chuối",
    slug: "keo-chuoi",
    diaDanhId: keoDua.diaDanhId,
    danhMucId: keoDua.danhMucId,
    cauChuyen: "Chuyện kẹo chuối",
    trangThai: "dang_ban",
    thuTu: 0,
    nhan: nhanDu,
    anh: [{ url: "/uploads/keo-chuoi.webp", alt: "Kẹo chuối" }],
    quyCach: [{ ten: "Gói 300g", slug: "goi-300", khoiLuongTinh: "300g", giaBan: 40_000, giaGoc: null, canNangGram: 320, tonKho: 10, trangThai: "dang_ban" }],
    seoTitle: null,
    seoDesc: null,
    ...sua,
  };
}

describe("luuDacSan", () => {
  it("tạo Đặc sản mới cùng ảnh và Quy cách", async () => {
    const kq = await luuDacSan(db, null, await dacSanMoi());
    expect(kq).toMatchObject({ ok: true });
    const ds = await dacSanTheoSlug("keo-chuoi");
    expect(ds).toMatchObject({ trangThai: "dang_ban", nhanThanhPhan: "Dừa" });
    expect(ds.anh.map((a) => a.url)).toEqual(["/uploads/keo-chuoi.webp"]);
    expect(ds.quyCach.map((q) => q.slug)).toEqual(["goi-300"]);
  });

  it("không cho Đang bán khi thiếu trường bắt buộc; trả danh sách còn thiếu", async () => {
    const kq = await luuDacSan(db, null, await dacSanMoi({ anh: [], nhan: { ...nhanDu, xuatXu: "" } }));
    expect(kq).toEqual({ ok: false, loi: expect.any(String), thieu: ["Nhãn: xuất xứ", "Ít nhất 1 ảnh"] });
    // còn Ẩn thì lưu nháp được
    expect(await luuDacSan(db, null, await dacSanMoi({ anh: [], trangThai: "an" }))).toMatchObject({ ok: true });
  });

  it("slug trùng Đặc sản khác thì báo lỗi", async () => {
    expect(await luuDacSan(db, null, await dacSanMoi({ slug: "pia" }))).toMatchObject({ ok: false, loi: expect.stringMatching(/slug/i) });
  });

  it("Địa danh hoặc Danh mục không tồn tại thì báo lỗi", async () => {
    expect(await luuDacSan(db, null, await dacSanMoi({ diaDanhId: 9999 }))).toMatchObject({ ok: false });
  });

  it("đổi slug thì lưu slug cũ; đổi về slug cũ thì bỏ bản ghi slug cũ đó", async () => {
    const pia = await dacSanTheoSlug("pia");
    expect(await luuDacSan(db, pia.id, { ...dacSanThanhDauVao(pia), slug: "banh-pia" })).toMatchObject({ ok: true });
    expect(await slugCuCua("dac_san", pia.id)).toEqual(["pia"]);
    const piaMoi = await dacSanTheoSlug("banh-pia");
    expect(await luuDacSan(db, pia.id, { ...dacSanThanhDauVao(piaMoi), slug: "pia" })).toMatchObject({ ok: true });
    expect(await slugCuCua("dac_san", pia.id)).toEqual(["banh-pia"]);
    // lưu lại mà không đổi slug thì không thêm gì
    expect(await luuDacSan(db, pia.id, dacSanThanhDauVao(await dacSanTheoSlug("pia")))).toMatchObject({ ok: true });
    expect(await slugCuCua("dac_san", pia.id)).toEqual(["banh-pia"]);
  });

  it("Quy cách: sửa, thêm, đổi chéo slug giữa hai dòng trong cùng một lần lưu", async () => {
    const pia = await dacSanTheoSlug("pia");
    const dv = dacSanThanhDauVao(pia);
    const [hop4, hop8] = dv.quyCach;
    const kq = await luuDacSan(db, pia.id, {
      ...dv,
      quyCach: [
        { ...hop4, slug: "hop-8", giaBan: 81_000 },
        { ...hop8, slug: "hop-4" },
        { ten: "Hộp 12 cái", slug: "hop-12", khoiLuongTinh: "1,2kg", giaBan: 220_000, giaGoc: null, canNangGram: 1_300, tonKho: 4, trangThai: "dang_ban" },
      ],
    });
    expect(kq).toMatchObject({ ok: true });
    const sau = await dacSanTheoSlug("pia");
    expect(sau.quyCach.map((q) => [q.id, q.slug, q.giaBan])).toEqual([
      [hop4.id, "hop-8", 81_000],
      [hop8.id, "hop-4", 150_000],
      [expect.any(Number), "hop-12", 220_000],
    ]);
  });

  it("Quy cách slug được trùng giữa hai Đặc sản khác nhau", async () => {
    const dv = await dacSanMoi();
    dv.quyCach[0].slug = "hop-4"; // pia cũng có hop-4
    expect(await luuDacSan(db, null, dv)).toMatchObject({ ok: true });
  });

  it("không nhận id Quy cách của Đặc sản khác", async () => {
    const pia = await dacSanTheoSlug("pia");
    const idMeXung = await idQuyCach("me-xung", "goi-250");
    const dv = dacSanThanhDauVao(pia);
    dv.quyCach[0].id = idMeXung;
    expect(await luuDacSan(db, pia.id, dv)).toMatchObject({ ok: false });
  });
});

describe("chỉ ẩn được, không xoá được khi đã có trong đơn", () => {
  it("Quy cách có trong dòng đơn: không bỏ khỏi bảng được, Đặc sản không xoá được", async () => {
    const meXung = await dacSanTheoSlug("me-xung");
    // me-xung/goi-250 còn nằm trong Hộp Tết; bỏ khỏi hộp trước để chỉ còn lý do "có trong đơn"
    const tet = await hopQuaTheoSlug("tet-ba-mien");
    const idTra = await idQuyCach("tra-thai", "goi-200");
    expect(await luuHopQua(db, tet.id, { ...hopQuaThanhDauVao(tet), thanhPhan: [{ quyCachId: idTra, soLuong: 1 }] })).toMatchObject({ ok: true });
    await chenDon([{ loai: "quy_cach", quyCachId: meXung.quyCach[0].id }]);

    expect(await xoaDacSan(db, meXung.id)).toMatchObject({ ok: false, loi: expect.stringMatching(/ẩn/i) });
    const dv = dacSanThanhDauVao(meXung);
    expect(await luuDacSan(db, meXung.id, { ...dv, quyCach: [] , trangThai: "an" })).toMatchObject({ ok: false, loi: expect.stringMatching(/Gói 250g/) });
    // ẩn thì được
    expect(await luuDacSan(db, meXung.id, { ...dv, trangThai: "an", quyCach: [{ ...dv.quyCach[0], trangThai: "an" }] })).toMatchObject({ ok: true });
  });

  it("Quy cách chỉ nằm trong thành phần (JSON) của một dòng Hộp quà cũng tính là đã có trong đơn", async () => {
    const keoDua = await dacSanTheoSlug("keo-dua");
    const goi500 = keoDua.quyCach.find((q) => q.slug === "goi-500")!;
    const goiAn = keoDua.quyCach.find((q) => q.slug === "goi-an")!;
    expect(await quyCachDaDung(db, [goi500.id, goiAn.id])).toEqual(new Set());
    await chenDon([{ loai: "hop_qua", thanhPhan: [{ dacSan: "Kẹo dừa", quyCach: "Gói 500g", quyCachId: goi500.id, soLuong: 2 }] }]);
    expect(await quyCachDaDung(db, [goi500.id, goiAn.id])).toEqual(new Set([goi500.id]));
    expect(await xoaDacSan(db, keoDua.id)).toMatchObject({ ok: false });
    // bỏ Quy cách chưa dùng thì được
    const dv = dacSanThanhDauVao(keoDua);
    expect(await luuDacSan(db, keoDua.id, { ...dv, quyCach: dv.quyCach.filter((q) => q.id === goi500.id) })).toMatchObject({ ok: true });
    expect((await dacSanTheoSlug("keo-dua")).quyCach.map((q) => q.slug)).toEqual(["goi-500"]);
  });

  it("Quy cách là thành phần của Hộp quà thì không bỏ được, Đặc sản không xoá được", async () => {
    const pia = await dacSanTheoSlug("pia"); // pia/hop-8 nằm trong "hop-an"
    expect(await xoaDacSan(db, pia.id)).toMatchObject({ ok: false });
    const dv = dacSanThanhDauVao(pia);
    expect(await luuDacSan(db, pia.id, { ...dv, quyCach: dv.quyCach.filter((q) => q.slug === "hop-4") })).toMatchObject({ ok: false });
    expect(await luuDacSan(db, pia.id, { ...dv, quyCach: dv.quyCach.filter((q) => q.slug === "hop-8") })).toMatchObject({ ok: true });
  });

  it("Đặc sản chưa từng có trong đơn thì xoá được (kèm Quy cách, ảnh, slug cũ)", async () => {
    const keoDua = await dacSanTheoSlug("keo-dua");
    await luuDacSan(db, keoDua.id, { ...dacSanThanhDauVao(keoDua), slug: "keo-dua-ben-tre" });
    expect(await xoaDacSan(db, keoDua.id)).toEqual({ ok: true });
    expect(await db.select().from(dacSan).where(eq(dacSan.id, keoDua.id))).toEqual([]);
    expect(await db.select().from(quyCach).where(eq(quyCach.dacSanId, keoDua.id))).toEqual([]);
    expect(await slugCuCua("dac_san", keoDua.id)).toEqual([]);
  });

  it("Hộp quà có trong đơn thì không xoá được; chưa có thì xoá được", async () => {
    const tet = await hopQuaTheoSlug("tet-ba-mien");
    const an = await hopQuaTheoSlug("hop-an");
    await chenDon([{ loai: "hop_qua", hopQuaId: tet.id, thanhPhan: [] }]);
    expect(await xoaHopQua(db, tet.id)).toMatchObject({ ok: false, loi: expect.stringMatching(/ẩn/i) });
    expect(await xoaHopQua(db, an.id)).toEqual({ ok: true });
    expect((await db.select().from(hopQua)).map((h) => h.slug)).toEqual(["tet-ba-mien"]);
  });
});

describe("Danh mục, Địa danh", () => {
  it("còn Đặc sản (kể cả đang Ẩn) thì không xoá được", async () => {
    const [mam] = await db.select().from(danhMuc).where(eq(danhMuc.slug, "mam")); // chỉ có nuoc-mam Ẩn
    expect(await xoaDanhMuc(db, mam.id)).toMatchObject({ ok: false });
    const [phuQuoc] = await db.select().from(diaDanh).where(eq(diaDanh.slug, "phu-quoc"));
    expect(await xoaDiaDanh(db, phuQuoc.id)).toMatchObject({ ok: false });
  });

  it("tạo mới (thứ tự cuối), đổi slug lưu slug cũ, xoá khi trống", async () => {
    const kq = await luuDanhMuc(db, null, { ten: "Cà phê", slug: "ca-phe", seoTitle: null, seoDesc: null });
    if (!kq.ok) throw new Error(kq.loi);
    const [moi] = await db.select().from(danhMuc).where(eq(danhMuc.id, kq.id));
    expect(moi.thuTu).toBeGreaterThan(3);
    expect(await luuDanhMuc(db, kq.id, { ten: "Cà phê", slug: "cafe", seoTitle: null, seoDesc: null })).toMatchObject({ ok: true });
    expect(await slugCuCua("danh_muc", kq.id)).toEqual(["ca-phe"]);
    expect(await luuDanhMuc(db, null, { ten: "Trà 2", slug: "tra", seoTitle: null, seoDesc: null })).toMatchObject({ ok: false });
    expect(await xoaDanhMuc(db, kq.id)).toEqual({ ok: true });
    expect(await slugCuCua("danh_muc", kq.id)).toEqual([]);
  });

  it("Địa danh: tạo, đổi slug lưu slug cũ", async () => {
    const dv = { ten: "Đà Lạt", slug: "da-lat", mien: "nam" as const, moTaNgan: "Xứ hoa", gioiThieu: "**Đà Lạt**", anhBia: "/uploads/da-lat.webp", seoTitle: null, seoDesc: null };
    const kq = await luuDiaDanh(db, null, dv);
    if (!kq.ok) throw new Error(kq.loi);
    expect(await luuDiaDanh(db, kq.id, { ...dv, slug: "lam-dong" })).toMatchObject({ ok: true });
    expect(await slugCuCua("dia_danh", kq.id)).toEqual(["da-lat"]);
  });

  it("đổi thứ tự lên/xuống bằng cách đổi chỗ với hàng bên cạnh", async () => {
    const thuTu = async () => (await taiDanhMucHang(db)).danhMuc.map((d) => d.slug);
    expect(await thuTu()).toEqual(["banh-keo", "tra", "mam"]);
    const [mam] = await db.select().from(danhMuc).where(eq(danhMuc.slug, "mam"));
    await doiThuTuDanhMuc(db, mam.id, "len");
    expect(await thuTu()).toEqual(["banh-keo", "mam", "tra"]);
    await doiThuTuDanhMuc(db, mam.id, "len");
    await doiThuTuDanhMuc(db, mam.id, "len"); // đã ở đầu: không đổi
    expect(await thuTu()).toEqual(["mam", "banh-keo", "tra"]);

    const thuTuDd = async () => (await taiDanhMucHang(db)).diaDanh.map((d) => d.slug);
    const [ht] = await db.select().from(diaDanh).where(eq(diaDanh.slug, "thai-nguyen"));
    await doiThuTuDiaDanh(db, ht.id, "xuong");
    expect((await thuTuDd()).slice(0, 2)).toEqual(["hue", "thai-nguyen"]);
  });
});

describe("luuHopQua", () => {
  async function hopMoi(sua: Partial<HopQuaDauVao> = {}): Promise<HopQuaDauVao> {
    return {
      ten: "Hộp Trung thu",
      slug: "trung-thu",
      moTa: "Quà Trung thu",
      phanTramGiam: 5,
      canNangVoGram: 150,
      trangThai: "dang_ban",
      noiBat: false,
      anh: [{ url: "/uploads/trung-thu.webp", alt: "Hộp Trung thu" }],
      thanhPhan: [{ quyCachId: await idQuyCach("pia", "hop-8"), soLuong: 1 }],
      seoTitle: null,
      seoDesc: null,
      ...sua,
    };
  }

  it("Nổi bật: chọn hộp mới thì hộp cũ tự bỏ, luôn tối đa một hộp", async () => {
    const kq = await luuHopQua(db, null, await hopMoi({ noiBat: true }));
    if (!kq.ok) throw new Error(kq.loi);
    const noiBat = async () => (await db.select().from(hopQua).where(eq(hopQua.noiBat, true))).map((h) => h.slug);
    expect(await noiBat()).toEqual(["trung-thu"]);
    const tet = await hopQuaTheoSlug("tet-ba-mien");
    await luuHopQua(db, tet.id, { ...hopQuaThanhDauVao(tet), noiBat: true });
    expect(await noiBat()).toEqual(["tet-ba-mien"]);
    // bỏ Nổi bật thì không còn hộp nào
    await luuHopQua(db, tet.id, { ...hopQuaThanhDauVao(await hopQuaTheoSlug("tet-ba-mien")), noiBat: false });
    expect(await noiBat()).toEqual([]);
  });

  it("đổi slug thì lưu slug cũ; thay thành phần", async () => {
    const tet = await hopQuaTheoSlug("tet-ba-mien");
    const idTra = await idQuyCach("tra-thai", "goi-200");
    expect(await luuHopQua(db, tet.id, { ...hopQuaThanhDauVao(tet), slug: "tet", thanhPhan: [{ quyCachId: idTra, soLuong: 3 }] })).toMatchObject({ ok: true });
    expect(await slugCuCua("hop_qua", tet.id)).toEqual(["tet-ba-mien"]);
    expect((await hopQuaTheoSlug("tet")).thanhPhan).toEqual([{ quyCachId: idTra, soLuong: 3 }]);
  });

  it("Quy cách không tồn tại, slug trùng, hoặc Đang bán mà không có ảnh thì báo lỗi", async () => {
    expect(await luuHopQua(db, null, await hopMoi({ thanhPhan: [{ quyCachId: 99999, soLuong: 1 }] }))).toMatchObject({ ok: false });
    expect(await luuHopQua(db, null, await hopMoi({ slug: "hop-an" }))).toMatchObject({ ok: false });
    expect(await luuHopQua(db, null, await hopMoi({ anh: [] }))).toMatchObject({ ok: false });
    expect(await luuHopQua(db, null, await hopMoi({ anh: [], trangThai: "an" }))).toMatchObject({ ok: true });
  });
});
