import { and, asc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { donHang, maGiamGia } from "@/db/schema";
import { dinhDangTien } from "@/lib/dinh-dang";
import { chuanHoaMa, type LoaiMaGiamGia } from "@/lib/tien/ma-giam-gia";

/**
 * Quản trị Mã giảm giá (mục 3.2, 4.3, 12). Nhận giá trị ô nhập (chuỗi) hoặc số, kiểm tra bằng Zod.
 * Mã đã được dùng (daDung > 0 hoặc còn đơn, kể cả đơn đã huỷ, mang bản sao mã) thì không đổi được
 * mã / loại / giá trị và không xoá được, chỉ Tắt. `daDung` không bao giờ ghi từ form.
 */

export const MA_DAI_TOI_THIEU = 3;
export const MA_DAI_TOI_DA = 20;

// --- Trường -------------------------------------------------------------------

const rong = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");

/** Số nguyên từ ô nhập. `nghin`: bỏ dấu chấm/phẩy/khoảng trắng phân cách nghìn (ô tiền). */
const soNguyen = (o: { min: number; max?: number; boiSo?: number; nghin?: boolean; thongBaoMin?: string }) =>
  z
    .union([z.number(), z.string()])
    .transform((v, ctx) => {
      const s = typeof v === "number" ? String(v) : o.nghin ? v.replace(/[.,\s]/g, "") : v.trim();
      if (!/^-?\d+$/.test(s)) {
        ctx.addIssue({ code: "custom", message: s === "" ? "Không được để trống." : "Cần nhập số nguyên." });
        return z.NEVER;
      }
      return Number(s);
    })
    .pipe(
      z
        .number()
        .int()
        .min(o.min, o.thongBaoMin ?? `Phải lớn hơn hoặc bằng ${o.min.toLocaleString("vi-VN")}.`)
        .max(o.max ?? 1_000_000_000, `Tối đa ${(o.max ?? 1_000_000_000).toLocaleString("vi-VN")}.`)
        .refine((n) => !o.boiSo || n % o.boiSo === 0, { message: `Phải là bội số của ${(o.boiSo ?? 1).toLocaleString("vi-VN")}.` }),
    );

/** Ô tuỳ chọn: rỗng thành null. */
const tuyChon = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (rong(v) ? null : v), z.union([z.null(), s]));

/** Ô phải để trống với loại này (mức trần của so_tien / mien_ship). */
const phaiTrong = (thongBao: string) =>
  z.unknown().superRefine((v, ctx) => {
    if (!rong(v)) ctx.addIssue({ code: "custom", message: thongBao });
  }).transform(() => null);

const tien = (min: number, thongBaoMin?: string) => soNguyen({ min, boiSo: 1_000, nghin: true, max: 100_000_000, thongBaoMin });

const maSchema = z.string().transform((s, ctx) => {
  const t = s.trim();
  if (t === "") {
    ctx.addIssue({ code: "custom", message: "Không được để trống." });
    return z.NEVER;
  }
  const ma = chuanHoaMa(t);
  if (!ma) {
    ctx.addIssue({ code: "custom", message: "Chỉ gồm chữ cái không dấu và chữ số, không dấu cách." });
    return z.NEVER;
  }
  if (ma.length < MA_DAI_TOI_THIEU || ma.length > MA_DAI_TOI_DA) {
    ctx.addIssue({ code: "custom", message: `Dài từ ${MA_DAI_TOI_THIEU} đến ${MA_DAI_TOI_DA} ký tự.` });
    return z.NEVER;
  }
  return ma;
});

const GIO_VN_REGEX = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const LECH_VN_MS = 7 * 60 * 60 * 1000; // UTC+7, không có giờ mùa hè

/** Giá trị ô datetime-local ("YYYY-MM-DDTHH:mm"), hiểu là giờ Việt Nam, thành thời điểm UTC. */
export function tuGioVn(s: string): Date | null {
  const m = GIO_VN_REGEX.exec(s.trim());
  if (!m) return null;
  const [nam, thang, ngay, gio, phut] = m.slice(1, 6).map(Number);
  const giay = Number(m[6] ?? 0);
  const utc = Date.UTC(nam, thang - 1, ngay, gio, phut, giay);
  const d = new Date(utc);
  // Date.UTC tự cộng dồn ngày tràn (30/02 → 02/03): so lại để chặn ngày không có thật.
  if (d.getUTCFullYear() !== nam || d.getUTCMonth() !== thang - 1 || d.getUTCDate() !== ngay || gio > 23 || phut > 59) return null;
  return new Date(utc - LECH_VN_MS);
}

/** Thời điểm UTC thành giá trị ô datetime-local theo giờ Việt Nam; null thành "". */
export function sangGioVnO(d: Date | null): string {
  return d ? new Date(d.getTime() + LECH_VN_MS).toISOString().slice(0, 16) : "";
}

const gioVn = z.preprocess(
  (v) => (rong(v) ? null : v),
  z.union([
    z.null(),
    z
      .union([z.string(), z.date()])
      .transform((v, ctx) => {
        const d = v instanceof Date ? v : tuGioVn(v);
        if (!d || Number.isNaN(d.getTime())) {
          ctx.addIssue({ code: "custom", message: "Ngày giờ không hợp lệ." });
          return z.NEVER;
        }
        return d;
      }),
  ]),
);

const chung = {
  ma: maSchema,
  donToiThieu: tuyChon(tien(0, "Không được âm.")),
  batDau: gioVn,
  ketThuc: gioVn,
  tongLuotToiDa: tuyChon(soNguyen({ min: 1, max: 1_000_000 })),
  moiSdtMotLan: z.boolean(),
  trangThai: z.enum(["bat", "tat"]),
};

export const schemaMaGiamGia = z
  .discriminatedUnion("loai", [
    z.object({
      ...chung,
      loai: z.literal("phan_tram"),
      giaTri: soNguyen({ min: 1, max: 100, thongBaoMin: "Từ 1 đến 100." }),
      mucTran: tuyChon(tien(1_000, "Phải lớn hơn 0.")),
    }),
    z.object({
      ...chung,
      loai: z.literal("so_tien"),
      giaTri: tien(1_000, "Phải lớn hơn 0."),
      mucTran: phaiTrong("Chỉ mã giảm theo % mới có mức trần."),
    }),
    z.object({
      ...chung,
      loai: z.literal("mien_ship"),
      giaTri: z
        .unknown()
        .superRefine((v, ctx) => {
          if (!rong(v) && Number(v) !== 0) ctx.addIssue({ code: "custom", message: "Mã miễn ship không có giá trị." });
        })
        .transform(() => 0),
      mucTran: phaiTrong("Chỉ mã giảm theo % mới có mức trần."),
    }),
  ])
  .superRefine((v, ctx) => {
    if (v.batDau && v.ketThuc && v.ketThuc <= v.batDau) {
      ctx.addIssue({ code: "custom", path: ["ketThuc"], message: "Phải sau thời điểm bắt đầu." });
    }
  });

/** Giá trị form gửi lên (ô nhập là chuỗi). */
export type NhapMaGiamGia = {
  ma: string;
  loai: LoaiMaGiamGia;
  giaTri: string | number;
  mucTran: string | number | null;
  donToiThieu: string | number | null;
  /** "YYYY-MM-DDTHH:mm" theo giờ Việt Nam, hoặc "". */
  batDau: string;
  ketThuc: string;
  tongLuotToiDa: string | number | null;
  moiSdtMotLan: boolean;
  trangThai: "bat" | "tat";
};

/** Lỗi theo tên trường; "_" là lỗi chung. */
export type LoiTruong = Partial<Record<keyof NhapMaGiamGia | "_", string>>;
export type KetQuaLuuMa = { ok: true; id: number } | { ok: false; loi: LoiTruong };
export type KetQuaThaoTacMa = { ok: true } | { ok: false; loi: string };

function gomLoi(error: z.ZodError): LoiTruong {
  const loi: Record<string, string> = {};
  for (const issue of error.issues) loi[String(issue.path[0] ?? "_")] ??= issue.message;
  return loi;
}

// --- Đọc ----------------------------------------------------------------------

/** Có đơn nào (kể cả đơn đã huỷ) mang bản sao mã này không. */
const coDonMangMa = sql<number>`exists(select 1 from ${donHang} where json_extract(${donHang.maGiamGia}, '$.ma') = ${maGiamGia.ma})`;

const cotDoc = {
  id: maGiamGia.id,
  ma: maGiamGia.ma,
  loai: maGiamGia.loai,
  giaTri: maGiamGia.giaTri,
  mucTran: maGiamGia.mucTran,
  donToiThieu: maGiamGia.donToiThieu,
  batDau: maGiamGia.batDau,
  ketThuc: maGiamGia.ketThuc,
  tongLuotToiDa: maGiamGia.tongLuotToiDa,
  moiSdtMotLan: maGiamGia.moiSdtMotLan,
  trangThai: maGiamGia.trangThai,
  daDung: maGiamGia.daDung,
  capNhatLuc: maGiamGia.capNhatLuc,
  coDon: coDonMangMa,
};

type DongDoc = Awaited<ReturnType<typeof docMa>>[number];
export type MaGiamGiaQuanTri = Omit<DongDoc, "coDon"> & { daDuocDung: boolean };

function docMa(db: Db) {
  return db.select(cotDoc).from(maGiamGia);
}

const sangQuanTri = ({ coDon, ...m }: DongDoc): MaGiamGiaQuanTri => ({ ...m, daDuocDung: m.daDung > 0 || Boolean(coDon) });

export async function danhSachMaGiamGia(db: Db): Promise<MaGiamGiaQuanTri[]> {
  return (await docMa(db).orderBy(asc(maGiamGia.ma))).map(sangQuanTri);
}

export async function layMaGiamGia(db: Db, id: number): Promise<MaGiamGiaQuanTri | undefined> {
  const [m] = await docMa(db).where(eq(maGiamGia.id, id));
  return m && sangQuanTri(m);
}

// --- Ghi ----------------------------------------------------------------------

const DA_DUNG = "Mã đã được dùng trong đơn hàng nên không đổi được (chỉ sửa được thời gian, giới hạn, đơn tối thiểu, trạng thái).";

export async function luuMaGiamGia(db: Db, id: number | null, input: unknown): Promise<KetQuaLuuMa> {
  const kq = schemaMaGiamGia.safeParse(input);
  if (!kq.success) return { ok: false, loi: gomLoi(kq.error) };
  const dv = kq.data;

  const trung = await db
    .select({ id: maGiamGia.id })
    .from(maGiamGia)
    .where(id === null ? eq(maGiamGia.ma, dv.ma) : and(eq(maGiamGia.ma, dv.ma), ne(maGiamGia.id, id)))
    .limit(1);
  if (trung.length > 0) return { ok: false, loi: { ma: `Mã "${dv.ma}" đã có.` } };

  if (id === null) {
    try {
      const [r] = await db.insert(maGiamGia).values(dv).returning({ id: maGiamGia.id });
      return { ok: true, id: r.id };
    } catch (e) {
      if (laLoiTrung(e)) return { ok: false, loi: { ma: `Mã "${dv.ma}" đã có.` } };
      throw e;
    }
  }

  const truoc = await layMaGiamGia(db, id);
  if (!truoc) return { ok: false, loi: { _: "Không tìm thấy Mã giảm giá." } };

  const loi: LoiTruong = {};
  if (dv.tongLuotToiDa !== null && dv.tongLuotToiDa < truoc.daDung) {
    loi.tongLuotToiDa = `Không được nhỏ hơn số lượt đã dùng (${truoc.daDung}).`;
  }
  if (truoc.daDuocDung) {
    if (dv.ma !== truoc.ma) loi.ma = DA_DUNG;
    if (dv.loai !== truoc.loai) loi.loai = DA_DUNG;
    else if (dv.giaTri !== truoc.giaTri) loi.giaTri = DA_DUNG;
  }
  if (Object.keys(loi).length > 0) return { ok: false, loi };

  try {
    await db.update(maGiamGia).set({ ...dv, capNhatLuc: new Date() }).where(eq(maGiamGia.id, id));
  } catch (e) {
    if (laLoiTrung(e)) return { ok: false, loi: { ma: `Mã "${dv.ma}" đã có.` } };
    throw e;
  }
  return { ok: true, id };
}

/** Chỉ xoá được mã chưa từng có đơn nào dùng; đã dùng thì chỉ Tắt. */
export async function xoaMaGiamGia(db: Db, id: number): Promise<KetQuaThaoTacMa> {
  const m = await layMaGiamGia(db, id);
  if (!m) return { ok: false, loi: "Không tìm thấy Mã giảm giá." };
  if (m.daDuocDung) return { ok: false, loi: "Mã đã được dùng trong đơn hàng nên không xoá được. Hãy Tắt mã." };
  await db.delete(maGiamGia).where(eq(maGiamGia.id, id));
  return { ok: true };
}

export async function doiTrangThaiMa(db: Db, id: number, trangThai: "bat" | "tat"): Promise<KetQuaThaoTacMa> {
  const r = await db
    .update(maGiamGia)
    .set({ trangThai, capNhatLuc: new Date() })
    .where(eq(maGiamGia.id, id))
    .returning({ id: maGiamGia.id });
  return r.length > 0 ? { ok: true } : { ok: false, loi: "Không tìm thấy Mã giảm giá." };
}

function laLoiTrung(e: unknown): boolean {
  return (String((e as { cause?: unknown })?.cause ?? "") + String(e)).includes("UNIQUE");
}

// --- Hiển thị -----------------------------------------------------------------

/** "10% (tối đa 50.000đ)" / "30.000đ" / "Miễn ship". */
export function moTaGiaTri(m: { loai: LoaiMaGiamGia; giaTri: number; mucTran: number | null }): string {
  switch (m.loai) {
    case "phan_tram":
      return m.mucTran === null ? `${m.giaTri}%` : `${m.giaTri}% (tối đa ${dinhDangTien(m.mucTran)})`;
    case "so_tien":
      return dinhDangTien(m.giaTri);
    case "mien_ship":
      return "Miễn ship";
  }
}
