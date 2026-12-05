import { describe, expect, it } from "vitest";
import { dacSanSchema, danhMucSchema, hopQuaSchema, type DacSanDauVao, type HopQuaDauVao } from "./dau-vao";

const qc = (slug: string, sua: Partial<DacSanDauVao["quyCach"][number]> = {}) => ({
  ten: `Gói ${slug}`,
  slug,
  khoiLuongTinh: "250g",
  giaBan: 60_000,
  giaGoc: null,
  canNangGram: 280,
  tonKho: 5,
  trangThai: "dang_ban" as const,
  ...sua,
});

const dacSan: DacSanDauVao = {
  ten: "Mè xửng",
  slug: "me-xung",
  diaDanhId: 1,
  danhMucId: 1,
  cauChuyen: "",
  trangThai: "an",
  thuTu: 0,
  nhan: {
    tenHangHoa: "",
    thanhPhan: "",
    xuatXu: "",
    donViChiuTrachNhiem: "",
    diaChiDonVi: "",
    hanSuDung: "",
    huongDanSuDung: "",
    huongDanBaoQuan: "",
    canhBao: null,
    thongTinDinhDuong: null,
    soTuCongBo: null,
  },
  anh: [],
  quyCach: [qc("goi-250")],
  seoTitle: null,
  seoDesc: null,
};

const hopQua: HopQuaDauVao = {
  ten: "Hộp Tết",
  slug: "hop-tet",
  moTa: "",
  phanTramGiam: 10,
  canNangVoGram: 200,
  trangThai: "an",
  noiBat: false,
  anh: [],
  thanhPhan: [
    { quyCachId: 1, soLuong: 2 },
    { quyCachId: 2, soLuong: 1 },
  ],
  seoTitle: null,
  seoDesc: null,
};

describe("dacSanSchema", () => {
  it("bản nháp (Ẩn) lưu được dù nhãn còn trống", () => {
    expect(dacSanSchema.safeParse(dacSan).success).toBe(true);
  });

  it("slug sai định dạng bị từ chối", () => {
    expect(dacSanSchema.safeParse({ ...dacSan, slug: "Mè-xửng" }).success).toBe(false);
  });

  it("Quy cách: slug không trùng nhau trong một Đặc sản", () => {
    const kq = dacSanSchema.safeParse({ ...dacSan, quyCach: [qc("goi-250"), qc("goi-250", { ten: "Khác" })] });
    expect(kq.success).toBe(false);
    expect(JSON.stringify(kq.error?.issues)).toMatch(/trùng/);
  });

  it("Quy cách: tiền, cân nặng, tồn kho là số nguyên; giá gốc phải lớn hơn giá bán", () => {
    expect(dacSanSchema.safeParse({ ...dacSan, quyCach: [qc("a", { giaBan: 1.5 })] }).success).toBe(false);
    expect(dacSanSchema.safeParse({ ...dacSan, quyCach: [qc("a", { tonKho: -1 })] }).success).toBe(false);
    expect(dacSanSchema.safeParse({ ...dacSan, quyCach: [qc("a", { canNangGram: 0 })] }).success).toBe(false);
    expect(dacSanSchema.safeParse({ ...dacSan, quyCach: [qc("a", { giaGoc: 60_000 })] }).success).toBe(false);
    expect(dacSanSchema.safeParse({ ...dacSan, quyCach: [qc("a", { giaGoc: 70_000 })] }).success).toBe(true);
  });

  it("URL ảnh chỉ nhận đường dẫn nội bộ hoặc https", () => {
    expect(dacSanSchema.safeParse({ ...dacSan, anh: [{ url: "javascript:alert(1)", alt: "x" }] }).success).toBe(false);
    expect(dacSanSchema.safeParse({ ...dacSan, anh: [{ url: "/uploads/a.webp", alt: "x" }] }).success).toBe(true);
    expect(dacSanSchema.safeParse({ ...dacSan, anh: [{ url: "https://x.public.blob.vercel-storage.com/a.webp", alt: "x" }] }).success).toBe(true);
  });
});

describe("hopQuaSchema: thành phần", () => {
  it("hợp lệ", () => {
    expect(hopQuaSchema.safeParse(hopQua).success).toBe(true);
  });

  it("số lượng mỗi thành phần ≥ 1 và là số nguyên", () => {
    expect(hopQuaSchema.safeParse({ ...hopQua, thanhPhan: [{ quyCachId: 1, soLuong: 0 }] }).success).toBe(false);
    expect(hopQuaSchema.safeParse({ ...hopQua, thanhPhan: [{ quyCachId: 1, soLuong: 1.5 }] }).success).toBe(false);
  });

  it("không có Quy cách trùng", () => {
    const kq = hopQuaSchema.safeParse({ ...hopQua, thanhPhan: [{ quyCachId: 1, soLuong: 1 }, { quyCachId: 1, soLuong: 2 }] });
    expect(kq.success).toBe(false);
    expect(JSON.stringify(kq.error?.issues)).toMatch(/trùng/);
  });

  it("cần ít nhất 1 thành phần; phần trăm giảm 0–100", () => {
    expect(hopQuaSchema.safeParse({ ...hopQua, thanhPhan: [] }).success).toBe(false);
    expect(hopQuaSchema.safeParse({ ...hopQua, phanTramGiam: 101 }).success).toBe(false);
  });
});

describe("danhMucSchema", () => {
  it("cắt khoảng trắng tên, bắt buộc có tên", () => {
    expect(danhMucSchema.parse({ ten: "  Trà ", slug: "tra", seoTitle: null, seoDesc: null }).ten).toBe("Trà");
    expect(danhMucSchema.safeParse({ ten: "  ", slug: "tra", seoTitle: null, seoDesc: null }).success).toBe(false);
  });
});
