import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { locGoiY } from "@/lib/tim-kiem";
import { DU_LIEU_TEST } from "./fixture.test-data";
import { taiDanhMucHang, type DanhMucHang } from "./tai";
import {
  chiMucGoiY,
  chiTietDacSan,
  chiTietHopQua,
  danhSachHopQua,
  nhanTonKho,
  timKiem,
  tongHopDiaDanh,
  trangChu,
  trangDanhMuc,
  trangDiaDanh,
} from "./xem";

let dm: DanhMucHang;

beforeAll(async () => {
  const db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  expect(await chenDanhMucHang(db, DU_LIEU_TEST)).toBe(true);
  expect(await chenDanhMucHang(db, DU_LIEU_TEST)).toBe(false); // chạy lại không chèn trùng
  dm = await taiDanhMucHang(db);
});

const slugs = (ds: { slug: string }[]) => ds.map((d) => d.slug);

describe("taiDanhMucHang", () => {
  it("tải đủ mọi bản ghi, kể cả bản ghi Ẩn", () => {
    expect(dm.dacSan).toHaveLength(5);
    expect(dm.hopQua).toHaveLength(2);
    const pia = dm.dacSan.find((d) => d.slug === "pia")!;
    expect(slugs(pia.quyCach)).toEqual(["hop-4", "hop-8"]);
    expect(pia.anh.map((a) => a.url)).toEqual(["/anh/pia.svg", "/anh/pia-nhan.svg"]);
  });
});

describe("nhanTonKho", () => {
  it("Còn hàng / Chỉ còn N / Hết hàng theo ngưỡng sắp hết", () => {
    expect(nhanTonKho(6, 5)).toEqual({ loai: "con_hang", chu: "Còn hàng" });
    expect(nhanTonKho(5, 5)).toEqual({ loai: "sap_het", chu: "Chỉ còn 5" });
    expect(nhanTonKho(0, 5)).toEqual({ loai: "het_hang", chu: "Hết hàng" });
  });
});

describe("trangChu", () => {
  it("hộp Nổi bật đứng riêng, hộp Ẩn không hiện", () => {
    const tc = trangChu(dm);
    expect(tc.hopQuaNoiBat?.slug).toBe("tet-ba-mien");
    expect(tc.hopQuaKhac).toEqual([]);
  });

  it("tính giá hộp, giá mua lẻ và số hộp còn bán từ dữ liệu hiện tại", () => {
    const hop = trangChu(dm).hopQuaNoiBat!;
    expect(hop).toMatchObject({ giaMuaLe: 245_000, gia: 220_000, tietKiem: 25_000, soHopConBan: 3 });
  });

  it("mỗi Danh mục có món đang bán là một băng, theo thuTu; Danh mục chỉ có món Ẩn thì bỏ", () => {
    const bang = trangChu(dm).bangDanhMuc;
    expect(bang.map((b) => b.danhMuc.slug)).toEqual(["banh-keo", "tra"]);
    // trong Danh mục: thuTu tăng dần, cùng thuTu thì mới nhất trước
    expect(slugs(bang[0].dacSan)).toEqual(["keo-dua", "me-xung", "pia"]);
  });

  it("thẻ Đặc sản: giá thấp nhất trong các Quy cách đang bán, bỏ Quy cách Ẩn", () => {
    const keoDua = trangChu(dm).bangDanhMuc[0].dacSan[0];
    expect(keoDua).toMatchObject({
      slug: "keo-dua",
      ten: "Kẹo dừa",
      diaDanhTen: "Bến Tre",
      giaTu: 45_000,
      nhieuQuyCach: false,
      anh: { url: "/anh/keo-dua.svg", alt: "Kẹo dừa" },
    });
    const pia = trangChu(dm).bangDanhMuc[0].dacSan[2];
    expect(pia).toMatchObject({ giaTu: 80_000, nhieuQuyCach: true });
  });
});

describe("trangDanhMuc / trangDiaDanh", () => {
  it("Danh mục có món đang bán", () => {
    const t = trangDanhMuc(dm, "banh-keo")!;
    expect(t.danhMuc.ten).toBe("Bánh kẹo");
    expect(slugs(t.dacSan)).toEqual(["keo-dua", "me-xung", "pia"]);
    expect(slugs(t.cacDanhMuc)).toEqual(["banh-keo", "tra"]);
  });

  it("Danh mục không tồn tại hoặc không còn món đang bán thì trả null", () => {
    expect(trangDanhMuc(dm, "khong-co")).toBeNull();
    expect(trangDanhMuc(dm, "mam")).toBeNull();
  });

  it("Địa danh chỉ có món Ẩn thì trả null", () => {
    expect(trangDiaDanh(dm, "phu-quoc")).toBeNull();
    expect(slugs(trangDiaDanh(dm, "soc-trang")!.dacSan)).toEqual(["pia"]);
  });
});

describe("tongHopDiaDanh", () => {
  it("gom Địa danh đang có món theo Miền, theo thuTu", () => {
    const t = tongHopDiaDanh(dm);
    expect(t.bac.map((d) => d.diaDanh.slug)).toEqual(["thai-nguyen"]);
    expect(t.trung.map((d) => d.diaDanh.slug)).toEqual(["hue"]);
    expect(t.nam.map((d) => d.diaDanh.slug)).toEqual(["soc-trang", "ben-tre"]);
    expect(t.nam[0].mon.map((m) => m.slug)).toEqual(["pia"]);
  });
});

describe("chiTietDacSan", () => {
  it("chỉ gồm Quy cách đang bán, kèm tồn kho; Địa danh, Danh mục, Hộp quà chứa món", () => {
    const ct = chiTietDacSan(dm, "me-xung")!;
    expect(ct.dangBan).toBe(true);
    expect(ct.diaDanh).toMatchObject({ slug: "hue", ten: "Huế", mien: "trung" });
    expect(ct.danhMuc).toMatchObject({ slug: "banh-keo" });
    expect(ct.quyCach).toEqual([
      expect.objectContaining({ slug: "goi-250", giaBan: 60_000, giaGoc: 70_000, tonKho: 9 }),
    ]);
    expect(ct.hopQuaChua.map((h) => h.slug)).toEqual(["tet-ba-mien"]);
    expect(ct.nhan.tenHangHoa).toBe("Mè xửng");
  });

  it("bỏ Quy cách Ẩn", () => {
    expect(slugs(chiTietDacSan(dm, "keo-dua")!.quyCach)).toEqual(["goi-500"]);
  });

  it("Đặc sản Ẩn vẫn mở được, đánh dấu không bán, gợi ý món cùng Địa danh", () => {
    const ct = chiTietDacSan(dm, "nuoc-mam")!;
    expect(ct.dangBan).toBe(false);
    expect(ct.cungDiaDanh).toEqual([]);
  });

  it("không tồn tại thì trả null", () => {
    expect(chiTietDacSan(dm, "khong-co")).toBeNull();
  });
});

describe("Hộp quà", () => {
  it("danh sách chỉ gồm hộp đang bán, kèm thành phần", () => {
    const ds = danhSachHopQua(dm);
    expect(slugs(ds)).toEqual(["tet-ba-mien"]);
    expect(ds[0].thanhPhan).toEqual([
      expect.objectContaining({ dacSanSlug: "me-xung", dacSanTen: "Mè xửng", quyCachTen: "Gói 250g", soLuong: 2 }),
      expect.objectContaining({ dacSanSlug: "tra-thai", soLuong: 1 }),
    ]);
  });

  it("hộp Nổi bật đứng đầu (như trang chủ), các hộp khác mới nhất trước", () => {
    const goc = dm.hopQua.find((h) => h.trangThai === "dang_ban")!;
    const hop = (slug: string, id: number, ngay: string, noiBat: boolean) => ({ ...goc, slug, id, taoLuc: new Date(ngay), noiBat });
    const dm2 = {
      ...dm,
      hopQua: [hop("moi", 101, "2026-03-01", false), hop("noi-bat-cu", 100, "2026-01-01", true), hop("giua", 102, "2026-02-01", false)],
    };
    expect(slugs(danhSachHopQua(dm2))).toEqual(["noi-bat-cu", "moi", "giua"]);
  });

  it("hộp Ẩn vẫn mở được qua chi tiết", () => {
    expect(chiTietHopQua(dm, "hop-an")).toMatchObject({ dangBan: false });
    expect(chiTietHopQua(dm, "khong-co")).toBeNull();
  });
});

describe("timKiem", () => {
  const tim = (q: string) => {
    const kq = timKiem(dm, q);
    return kq && { dacSan: slugs(kq.dacSan), hopQua: slugs(kq.hopQua) };
  };

  it("từ khoá rỗng hoặc chỉ khoảng trắng thì không tìm", () => {
    expect(tim("")).toBeNull();
    expect(tim("   ")).toBeNull();
  });

  it("không phân biệt dấu, hoa thường; khớp một phần từ, các từ theo thứ tự bất kỳ", () => {
    expect(tim("banh pia")).toEqual({ dacSan: ["pia"], hopQua: [] });
    expect(tim("BÁNH PÍA")).toEqual({ dacSan: ["pia"], hopQua: [] });
    expect(tim("pia")).toEqual({ dacSan: ["pia"], hopQua: [] });
    expect(tim("trang  pía soc")).toEqual({ dacSan: ["pia"], hopQua: [] });
    expect(tim("dừa")).toEqual({ dacSan: ["keo-dua"], hopQua: [] });
    expect(tim("tết")).toEqual({ dacSan: [], hopQua: ["tet-ba-mien"] });
  });

  it("Đặc sản khớp theo tên Quy cách đang bán và tên Địa danh", () => {
    expect(tim("gói 250")).toEqual({ dacSan: ["me-xung"], hopQua: [] });
    expect(tim("hue")).toEqual({ dacSan: ["me-xung"], hopQua: [] });
    expect(tim("thai nguyen")).toEqual({ dacSan: ["tra-thai"], hopQua: [] });
  });

  it("không trả Đặc sản/Quy cách/Hộp quà bị Ẩn", () => {
    expect(tim("nuoc mam")).toEqual({ dacSan: [], hopQua: [] }); // Đặc sản Ẩn
    expect(tim("goi an keo")).toEqual({ dacSan: [], hopQua: [] }); // Quy cách Ẩn của Kẹo dừa
    expect(tim("hộp đang")).toEqual({ dacSan: [], hopQua: [] }); // Hộp quà Ẩn
  });

  it("một từ khớp cả Đặc sản lẫn Hộp quà thì trả cả hai nhóm", () => {
    expect(tim("hop")).toEqual({ dacSan: ["pia"], hopQua: ["tet-ba-mien"] });
  });

  it("từ khoá quá dài bị cắt, không lỗi", () => {
    expect(tim("pia " + "x".repeat(500))).toEqual({ dacSan: [], hopQua: [] });
  });
});

describe("gợi ý tìm kiếm", () => {
  const goiY = (q: string, toiDa?: number) => locGoiY(chiMucGoiY(dm), q, toiDa).map((m) => m.duongDan);

  it("chỉ có Đặc sản và Hộp quà đang hiện, kèm loại và dòng phụ", () => {
    const ds = chiMucGoiY(dm);
    expect(ds.map((m) => m.duongDan).sort()).toEqual(
      ["/dac-san/keo-dua", "/dac-san/me-xung", "/dac-san/pia", "/dac-san/tra-thai", "/hop-qua/tet-ba-mien"].sort(),
    );
    expect(ds.find((m) => m.duongDan === "/dac-san/pia")).toMatchObject({ loai: "Đặc sản", phu: "Sóc Trăng" });
    expect(ds.find((m) => m.duongDan === "/hop-qua/tet-ba-mien")).toMatchObject({ loai: "Hộp quà", phu: "2 món" });
  });

  it("cùng quy tắc với trang Tìm kiếm; Hộp quà đứng trước; giới hạn số mục", () => {
    for (const q of ["pia", "BÁNH PÍA", "hue", "gói 250", "tết", "hop", "nuoc mam", "goi an keo"]) {
      const kq = timKiem(dm, q)!;
      expect(goiY(q).sort(), q).toEqual(
        [...kq.hopQua.map((h) => `/hop-qua/${h.slug}`), ...kq.dacSan.map((d) => `/dac-san/${d.slug}`)].sort(),
      );
    }
    expect(goiY("hop")).toEqual(["/hop-qua/tet-ba-mien", "/dac-san/pia"]);
    expect(goiY("a", 2)).toHaveLength(2);
    expect(goiY("   ")).toEqual([]);
  });
});
