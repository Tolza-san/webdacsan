import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { dacSan, nhatKyTonKho, quyCach, type LyDoTonKho } from "@/db/schema";

/**
 * Tồn kho và Nhật ký tồn kho (mục 3.3). Mọi thay đổi tồn kho đi qua `doiTonKho` để luôn có
 * dòng nhật ký: số cũ → số mới, lý do, người làm.
 */

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type DbHoacTx = Db | Tx;

export type GhiNhatKy = { lyDo: LyDoTonKho; nguoiLam: string; bayGio: Date; donId?: number | null; ghiChu?: string | null };

/**
 * Cộng (delta > 0) hoặc trừ (delta < 0) tồn kho có điều kiện: trừ không bao giờ xuống dưới 0
 * (hai đơn cùng lúc không bán vượt). Không đủ hàng thì trả null và không ghi gì.
 */
export async function doiTonKho(tx: DbHoacTx, quyCachId: number, delta: number, ghi: GhiNhatKy): Promise<{ soCu: number; soMoi: number } | null> {
  if (delta === 0) return null;
  const [r] = await tx
    .update(quyCach)
    .set({ tonKho: sql`${quyCach.tonKho} + ${delta}` })
    .where(delta < 0 ? and(eq(quyCach.id, quyCachId), gte(quyCach.tonKho, -delta)) : eq(quyCach.id, quyCachId))
    .returning({ soMoi: quyCach.tonKho });
  if (!r) return null;
  const soCu = r.soMoi - delta;
  await tx.insert(nhatKyTonKho).values({
    quyCachId,
    thoiDiem: ghi.bayGio,
    nguoiLam: ghi.nguoiLam,
    soCu,
    soMoi: r.soMoi,
    lyDo: ghi.lyDo,
    donId: ghi.donId ?? null,
    ghiChu: ghi.ghiChu ?? null,
  });
  return { soCu, soMoi: r.soMoi };
}

// --- Điều chỉnh của admin -------------------------------------------------------

export const TEN_LY_DO: Record<LyDoTonKho, string> = {
  nhap_hang: "Nhập hàng",
  kiem_ke: "Kiểm kê",
  hong: "Hỏng / mất",
  don_hang: "Đơn hàng",
  huy_don: "Huỷ đơn",
};

/**
 * Nhập hàng: cộng thêm. Hỏng/mất: trừ đi. Kiểm kê: đặt đúng số đếm được.
 * `don_hang`/`huy_don` chỉ do hệ thống ghi.
 */
export const dieuChinhSchema = z.object({
  quyCachId: z.number().int().positive(),
  lyDo: z.enum(["nhap_hang", "kiem_ke", "hong"]),
  soLuong: z.number({ error: "Cần nhập số." }).int("Cần là số nguyên.").min(0, "Không được âm.").max(100_000, "Số quá lớn."),
  ghiChu: z.string().trim().max(200, "Tối đa 200 ký tự.").optional(),
});
export type DieuChinhDauVao = z.input<typeof dieuChinhSchema>;

export async function dieuChinhTonKho(
  db: Db,
  dauVao: unknown,
  nguoiLam: string,
  bayGio: Date,
): Promise<{ ok: true; soCu: number; soMoi: number } | { ok: false; loi: string }> {
  const kt = dieuChinhSchema.safeParse(dauVao);
  if (!kt.success) return { ok: false, loi: kt.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const { quyCachId, lyDo, soLuong } = kt.data;
  const ghiChu = kt.data.ghiChu || null;
  if (lyDo !== "kiem_ke" && soLuong === 0) return { ok: false, loi: "Số lượng phải lớn hơn 0." };

  const [q] = await db.select({ tonKho: quyCach.tonKho }).from(quyCach).where(eq(quyCach.id, quyCachId));
  if (!q) return { ok: false, loi: "Không tìm thấy quy cách." };

  const delta = lyDo === "nhap_hang" ? soLuong : lyDo === "hong" ? -soLuong : soLuong - q.tonKho;
  if (delta === 0) return { ok: false, loi: "Số kiểm kê bằng tồn kho hiện tại, không cần điều chỉnh." };
  // Kiểm kê tính delta từ số vừa đọc: nếu có đơn đặt chen vào giữa, kết quả vẫn đúng tương đối
  // (trừ của đơn không bị ghi đè) nhưng có thể lệch so với số đếm; nhật ký ghi rõ số cũ → mới.
  const kq = await db.transaction((tx) => doiTonKho(tx, quyCachId, delta, { lyDo, nguoiLam, bayGio, ghiChu }));
  if (!kq) return { ok: false, loi: `Không đủ tồn kho để trừ ${soLuong} (còn ${q.tonKho}).` };
  return { ok: true, ...kq };
}

// --- Đọc --------------------------------------------------------------------------

export type DongTonKho = { quyCachId: number; dacSan: string; quyCach: string; tonKho: number; dangBan: boolean };

export async function danhSachTonKho(db: Db): Promise<DongTonKho[]> {
  const ds = await db
    .select({
      quyCachId: quyCach.id,
      dacSan: dacSan.ten,
      quyCach: quyCach.ten,
      tonKho: quyCach.tonKho,
      dsTrangThai: dacSan.trangThai,
      qcTrangThai: quyCach.trangThai,
    })
    .from(quyCach)
    .innerJoin(dacSan, eq(dacSan.id, quyCach.dacSanId))
    .orderBy(asc(dacSan.ten), asc(quyCach.thuTu));
  return ds.map(({ dsTrangThai, qcTrangThai, ...r }) => ({ ...r, dangBan: dsTrangThai === "dang_ban" && qcTrangThai === "dang_ban" }));
}

export type DongNhatKy = typeof nhatKyTonKho.$inferSelect & { dacSan: string; quyCach: string };

export async function lichSuTonKho(db: Db, boLoc: { quyCachId?: number; gioiHan?: number } = {}): Promise<DongNhatKy[]> {
  const ds = await db
    .select({ nk: nhatKyTonKho, dacSan: dacSan.ten, quyCach: quyCach.ten })
    .from(nhatKyTonKho)
    .innerJoin(quyCach, eq(quyCach.id, nhatKyTonKho.quyCachId))
    .innerJoin(dacSan, eq(dacSan.id, quyCach.dacSanId))
    .where(boLoc.quyCachId ? eq(nhatKyTonKho.quyCachId, boLoc.quyCachId) : undefined)
    .orderBy(desc(nhatKyTonKho.thoiDiem), desc(nhatKyTonKho.id))
    .limit(Math.min(boLoc.gioiHan ?? 100, 500));
  return ds.map((r) => ({ ...r.nk, dacSan: r.dacSan, quyCach: r.quyCach }));
}
