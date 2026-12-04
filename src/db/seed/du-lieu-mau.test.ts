import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TRANG_CHINH_SACH } from "@/lib/chinh-sach";
import { CHINH_SACH_V1 } from "./chinh-sach";
import { DU_LIEU_MAU } from "./du-lieu-mau";

const { danhMuc, diaDanh, dacSan, hopQua } = DU_LIEU_MAU;

function trungLap(ds: string[]): string[] {
  return ds.filter((s, i) => ds.indexOf(s) !== i);
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe("dữ liệu mẫu: slug", () => {
  it.each([
    ["Danh mục", danhMuc.map((x) => x.slug)],
    ["Địa danh", diaDanh.map((x) => x.slug)],
    ["Đặc sản", dacSan.map((x) => x.slug)],
    ["Hộp quà", hopQua.map((x) => x.slug)],
  ])("slug %s là duy nhất và đúng dạng kebab-case không dấu", (_, slugs) => {
    expect(trungLap(slugs)).toEqual([]);
    for (const s of slugs) expect(s).toMatch(SLUG);
  });

  it("slug Quy cách là duy nhất trong từng Đặc sản", () => {
    for (const s of dacSan) {
      const slugs = s.quyCach.map((q) => q.slug);
      expect(trungLap(slugs), s.slug).toEqual([]);
      for (const q of slugs) expect(q).toMatch(SLUG);
    }
  });
});

describe("dữ liệu mẫu: tham chiếu", () => {
  const slugDiaDanh = new Set(diaDanh.map((d) => d.slug));
  const slugDanhMuc = new Set(danhMuc.map((d) => d.slug));

  it("mỗi Đặc sản trỏ tới Địa danh và Danh mục có thật", () => {
    for (const s of dacSan) {
      expect(slugDiaDanh.has(s.diaDanh), `${s.slug} → ${s.diaDanh}`).toBe(true);
      expect(slugDanhMuc.has(s.danhMuc), `${s.slug} → ${s.danhMuc}`).toBe(true);
    }
  });

  it("mỗi thành phần Hộp quà trỏ tới cặp (Đặc sản, Quy cách) có thật", () => {
    for (const h of hopQua) {
      for (const t of h.thanhPhan) {
        const s = dacSan.find((x) => x.slug === t.dacSan);
        expect(s, `${h.slug} → ${t.dacSan}`).toBeDefined();
        expect(
          s!.quyCach.some((q) => q.slug === t.quyCach),
          `${h.slug} → ${t.dacSan}/${t.quyCach}`,
        ).toBe(true);
        expect(Number.isInteger(t.soLuong) && t.soLuong >= 1).toBe(true);
      }
    }
  });
});

describe("dữ liệu mẫu: Đặc sản và Quy cách", () => {
  it("mỗi Đặc sản có ít nhất 1 ảnh và 1 Quy cách, nhãn đủ trường bắt buộc", () => {
    for (const s of dacSan) {
      expect(s.anh.length, s.slug).toBeGreaterThanOrEqual(1);
      expect(s.quyCach.length, s.slug).toBeGreaterThanOrEqual(1);
      const { tenHangHoa, thanhPhan, xuatXu, donViChiuTrachNhiem, diaChiDonVi, hanSuDung, huongDanSuDung, huongDanBaoQuan } =
        s.nhan;
      for (const v of [tenHangHoa, thanhPhan, xuatXu, donViChiuTrachNhiem, diaChiDonVi, hanSuDung, huongDanSuDung, huongDanBaoQuan]) {
        expect(v.trim(), s.slug).not.toBe("");
      }
    }
  });

  it("tiền và cân nặng là số nguyên không âm; tiền là bội của 1.000; giá gốc > giá bán", () => {
    for (const s of dacSan) {
      for (const q of s.quyCach) {
        const ten = `${s.slug}/${q.slug}`;
        for (const v of [q.giaBan, q.canNangGram, q.tonKho, ...(q.giaGoc === undefined ? [] : [q.giaGoc])]) {
          expect(Number.isInteger(v) && v >= 0, ten).toBe(true);
        }
        expect(q.giaBan % 1000, ten).toBe(0);
        if (q.giaGoc !== undefined) {
          expect(q.giaGoc % 1000, ten).toBe(0);
          expect(q.giaGoc, ten).toBeGreaterThan(q.giaBan);
        }
      }
    }
    for (const h of hopQua) {
      expect(Number.isInteger(h.canNangVoGram) && h.canNangVoGram >= 0, h.slug).toBe(true);
      expect(Number.isInteger(h.phanTramGiam) && h.phanTramGiam > 0 && h.phanTramGiam < 100, h.slug).toBe(true);
    }
  });

  it("mỗi Danh mục có ít nhất 3 Đặc sản đang bán", () => {
    for (const d of danhMuc) {
      const n = dacSan.filter((s) => s.danhMuc === d.slug && s.trangThai === "dang_ban").length;
      expect(n, d.slug).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("dữ liệu mẫu: Hộp quà", () => {
  it("có đúng một Hộp quà nổi bật", () => {
    expect(hopQua.filter((h) => h.noiBat)).toHaveLength(1);
  });
});

describe("dữ liệu mẫu: ảnh", () => {
  it("mọi URL ảnh trong dữ liệu đều có tệp trong public/ (chạy `pnpm data:anh-mau`)", () => {
    const urls = [
      ...diaDanh.map((d) => d.anhBia),
      ...dacSan.flatMap((s) => [...s.anh.map((a) => a.url), ...s.quyCach.flatMap((q) => (q.anh ? [q.anh] : []))]),
      ...hopQua.flatMap((h) => h.anh.map((a) => a.url)),
    ];
    const thieu = urls.filter((u) => !existsSync(join(process.cwd(), "public", u)));
    expect(thieu).toEqual([]);
  });
});

describe("chính sách v1", () => {
  it.each(TRANG_CHINH_SACH.map((t) => t.trang))("trang %s có nội dung và không có tiêu đề cấp 1", (trang) => {
    const noiDung = CHINH_SACH_V1[trang];
    expect(noiDung.trim()).not.toBe("");
    expect(noiDung.split("\n").filter((d) => d.startsWith("# "))).toEqual([]);
  });
});
