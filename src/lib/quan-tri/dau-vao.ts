import { z } from "zod";
import { MIEN } from "@/lib/dia-gioi";
import { SLUG_DAI_TOI_DA, SLUG_REGEX } from "@/lib/slug";

/**
 * Đầu vào của các form quản trị Danh mục hàng, kiểm tra bằng Zod ở server action (và dùng làm kiểu
 * cho form). Tiền là số nguyên VND, cân nặng là gram nguyên, tồn kho là số nguyên ≥ 0 (mục 2).
 */

const chu = (max: number) => z.string().trim().max(max, `Tối đa ${max} ký tự`);
const chuBatBuoc = (max: number, ten: string) => chu(max).min(1, `Thiếu ${ten}`);
/** Chuỗi tùy chọn: rỗng thành null. */
const chuTuyChon = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), chu(max).nullable());
const soNguyen = (min: number, ten: string) =>
  z.number({ error: `${ten} phải là số` }).int(`${ten} phải là số nguyên`).min(min, `${ten} tối thiểu ${min}`).max(1_000_000_000);
const id = z.number().int().positive();

export const slugSchema = z
  .string()
  .trim()
  .max(SLUG_DAI_TOI_DA, `Slug tối đa ${SLUG_DAI_TOI_DA} ký tự`)
  .regex(SLUG_REGEX, "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang");

export const trangThaiBanSchema = z.enum(["dang_ban", "an"]);

/** Ảnh: đường dẫn nội bộ (`/uploads/...`, ảnh mẫu) hoặc URL https (Vercel Blob). */
export const urlAnhSchema = z
  .string()
  .trim()
  .max(500)
  .regex(/^(\/(?!\/)|https:\/\/)\S+$/, "URL ảnh không hợp lệ");

export const anhSchema = z.object({ url: urlAnhSchema, alt: chuBatBuoc(200, "mô tả ảnh (alt)") });

const seo = { seoTitle: chuTuyChon(120), seoDesc: chuTuyChon(300) };

export const quyCachSchema = z
  .object({
    /** Có id: Quy cách đã lưu; không có: dòng mới. */
    id: id.optional(),
    ten: chuBatBuoc(80, "tên Quy cách"),
    slug: slugSchema,
    khoiLuongTinh: chuBatBuoc(40, "khối lượng tịnh"),
    giaBan: soNguyen(1, "Giá bán"),
    giaGoc: soNguyen(1, "Giá gốc").nullable(),
    canNangGram: soNguyen(1, "Cân nặng"),
    tonKho: soNguyen(0, "Tồn kho"),
    trangThai: trangThaiBanSchema,
  })
  .refine((q) => q.giaGoc === null || q.giaGoc > q.giaBan, {
    message: "Giá gốc phải lớn hơn giá bán",
    path: ["giaGoc"],
  });

export const nhanSchema = z.object({
  tenHangHoa: chu(200),
  thanhPhan: chu(2000),
  xuatXu: chu(200),
  donViChiuTrachNhiem: chu(200),
  diaChiDonVi: chu(300),
  hanSuDung: chu(200),
  huongDanSuDung: chu(2000),
  huongDanBaoQuan: chu(1000),
  canhBao: chuTuyChon(1000),
  thongTinDinhDuong: chuTuyChon(2000),
  soTuCongBo: chuTuyChon(100),
});

export const dacSanSchema = z
  .object({
    ten: chuBatBuoc(120, "tên Đặc sản"),
    slug: slugSchema,
    diaDanhId: id,
    danhMucId: id,
    cauChuyen: chu(10_000),
    trangThai: trangThaiBanSchema,
    thuTu: soNguyen(0, "Thứ tự"),
    nhan: nhanSchema,
    anh: z.array(anhSchema).max(12, "Tối đa 12 ảnh"),
    quyCach: z.array(quyCachSchema).max(20, "Tối đa 20 Quy cách"),
    ...seo,
  })
  .superRefine((ds, ctx) => {
    const daGap = new Set<string>();
    ds.quyCach.forEach((q, i) => {
      if (daGap.has(q.slug)) {
        ctx.addIssue({ code: "custom", path: ["quyCach", i, "slug"], message: `Slug Quy cách "${q.slug}" bị trùng` });
      }
      daGap.add(q.slug);
    });
  });

export const thanhPhanSchema = z.object({ quyCachId: id, soLuong: soNguyen(1, "Số lượng").max(99, "Số lượng tối đa 99") });

export const hopQuaSchema = z.object({
  ten: chuBatBuoc(120, "tên Hộp quà"),
  slug: slugSchema,
  moTa: chu(5000),
  phanTramGiam: soNguyen(0, "Phần trăm giảm").max(100, "Phần trăm giảm tối đa 100"),
  canNangVoGram: soNguyen(0, "Cân nặng vỏ hộp"),
  trangThai: trangThaiBanSchema,
  noiBat: z.boolean(),
  anh: z.array(anhSchema).max(12, "Tối đa 12 ảnh"),
  thanhPhan: z
    .array(thanhPhanSchema)
    .min(1, "Cần ít nhất 1 thành phần")
    .max(30)
    .refine((tp) => new Set(tp.map((t) => t.quyCachId)).size === tp.length, "Có Quy cách bị trùng trong thành phần"),
  ...seo,
});

export const danhMucSchema = z.object({ ten: chuBatBuoc(80, "tên Danh mục"), slug: slugSchema, ...seo });

export const diaDanhSchema = z.object({
  ten: chuBatBuoc(80, "tên Địa danh"),
  slug: slugSchema,
  mien: z.enum(MIEN),
  moTaNgan: chuBatBuoc(300, "mô tả ngắn"),
  gioiThieu: chu(10_000),
  anhBia: z.string().trim().min(1, "Thiếu ảnh bìa").pipe(urlAnhSchema),
  ...seo,
});

export const huongSchema = z.enum(["len", "xuong"]);

export type QuyCachDauVao = z.infer<typeof quyCachSchema>;
export type DacSanDauVao = z.infer<typeof dacSanSchema>;
export type HopQuaDauVao = z.infer<typeof hopQuaSchema>;
export type DanhMucDauVao = z.infer<typeof danhMucSchema>;
export type DiaDanhDauVao = z.infer<typeof diaDanhSchema>;
export type Huong = z.infer<typeof huongSchema>;

/** Kết quả của mọi thao tác ghi; `thieu` là danh sách trường còn thiếu khi chặn Đang bán. */
export type KetQuaGhi = { ok: true; id: number } | { ok: false; loi: string; thieu?: string[] };
export type KetQuaXoa = { ok: true } | { ok: false; loi: string };

/** Gom lỗi Zod thành một câu ngắn cho admin. */
export function loiZod(e: z.ZodError): string {
  return e.issues
    .slice(0, 5)
    .map((i) => i.message)
    .join("; ");
}
