import { createHash, randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, lt, max, or, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { hoiThoai, tinNhan, user, type NguoiGuiTin } from "@/db/schema";
import { dinhDangCho, LUAT, thuLuot } from "@/lib/gioi-han/tan-suat";
import { chuanHoaSdt } from "@/lib/sdt";

/**
 * Hội thoại giữa Khách hàng và Cửa hàng (ticket 20). Không phụ thuộc Next.js để test bằng SQLite
 * trong bộ nhớ; route handler `/api/hoi-thoai` và server action của admin bọc các hàm này.
 *
 * Khách nhận diện bằng mã ngẫu nhiên trong cookie (DB chỉ giữ bản băm). Khách đã đăng nhập thì
 * Hội thoại gắn vào tài khoản; Hội thoại đã gắn tài khoản chỉ hiện khi đăng nhập đúng tài khoản đó
 * (máy dùng chung: đăng xuất rồi thì người sau không đọc được).
 */

export const COOKIE_HOI_THOAI = "hoi-thoai";
export const TOI_DA_KY_TU = 1_000;
/** Số tin tối đa trả về mỗi lần đọc (hội thoại dài hơn thì đọc tiếp bằng `sauId`). */
const TOI_DA_TIN_MOI_LAN = 200;
/** Báo Telegram khi khách nhắn sau ít nhất ngần này phút Hội thoại im lặng (hoặc tin đầu tiên). */
export const PHUT_IM_LANG_DE_BAO = 10;
/** Hội thoại tự xoá sau 12 tháng kể từ tin cuối. */
export const NGAY_GIU_HOI_THOAI = 365;

export const taoMa = () => randomBytes(24).toString("base64url");
export const bamMa = (ma: string) => createHash("sha256").update(ma).digest("hex");

const noiDungSchema = z
  .string({ error: "Tin nhắn không hợp lệ." })
  .trim()
  .min(1, "Tin nhắn trống.")
  .max(TOI_DA_KY_TU, `Tin nhắn tối đa ${TOI_DA_KY_TU.toLocaleString("vi-VN")} ký tự.`);

export type TinXem = { id: number; tu: NguoiGuiTin; noiDung: string; luc: string };
type HangHoiThoai = typeof hoiThoai.$inferSelect;
export type NguCanhKhach = { bayGio: Date; ip: string | null; gioiHan: boolean; userId: string | null };

const xem = (t: typeof tinNhan.$inferSelect): TinXem => ({ id: t.id, tu: t.tu, noiDung: t.noiDung, luc: t.luc.toISOString() });

/** Hội thoại của người đang xem: theo tài khoản trước, rồi theo cookie (nếu chưa gắn tài khoản khác). */
export async function timHoiThoai(db: Db, ma: string | null, userId: string | null): Promise<HangHoiThoai | null> {
  if (userId) {
    const [theoTk] = await db.select().from(hoiThoai).where(eq(hoiThoai.userId, userId)).orderBy(desc(hoiThoai.tinCuoiLuc)).limit(1);
    if (theoTk) return theoTk;
  }
  if (!ma) return null;
  const [theoMa] = await db.select().from(hoiThoai).where(eq(hoiThoai.maBam, bamMa(ma)));
  if (theoMa && (theoMa.userId === null || theoMa.userId === userId)) return theoMa;
  return null;
}

export type KetQuaDoc = { tin: TinXem[]; daXemDen: number; lienHe: string | null };

/** Tin có id lớn hơn `sauId` (hỏi định kỳ chỉ lấy tin mới), kèm mốc "Đã xem" và liên hệ đã để lại. */
export async function docTin(db: Db, ma: string | null, userId: string | null, sauId = 0): Promise<KetQuaDoc> {
  const ht = await timHoiThoai(db, ma, userId);
  if (!ht) return { tin: [], daXemDen: 0, lienHe: null };
  const tin = await db
    .select()
    .from(tinNhan)
    .where(and(eq(tinNhan.hoiThoaiId, ht.id), gt(tinNhan.id, sauId)))
    .orderBy(asc(tinNhan.id))
    .limit(TOI_DA_TIN_MOI_LAN);
  return { tin: tin.map(xem), daXemDen: ht.adminDaXemDen, lienHe: ht.lienHe };
}

/** `maMoi`: nơi gọi phải đặt lại cookie bằng mã này (lần đầu nhắn, hoặc cookie cũ thuộc tài khoản khác). */
/** `canBao`: tin đầu sau một quãng im lặng, nơi gọi gửi thông báo Telegram cho Hội thoại `hoiThoaiId`. */
export type KetQuaGui = { ok: true; tin: TinXem; hoiThoaiId: number; canBao: boolean; maMoi?: string } | { ok: false; loi: string };

export async function guiTinKhach(db: Db, vao: { ma: string | null; noiDung: unknown }, ngu: NguCanhKhach): Promise<KetQuaGui> {
  const nd = noiDungSchema.safeParse(vao.noiDung);
  if (!nd.success) return { ok: false, loi: nd.error.issues[0].message };

  const ht = await timHoiThoai(db, vao.ma, ngu.userId);
  let ma = vao.ma;
  // Cookie đang trỏ tới Hội thoại của tài khoản khác: cấp mã mới, không đụng vào hội thoại đó.
  if (!ht && ma && (await db.select({ id: hoiThoai.id }).from(hoiThoai).where(eq(hoiThoai.maBam, bamMa(ma)))).length > 0) ma = null;
  const maMoi = ma ? undefined : taoMa();
  ma ??= maMoi!;

  if (ngu.gioiHan) {
    const kq = await thuLuot(
      db,
      [
        { khoa: `tin-khach:${bamMa(ma)}`, luat: LUAT.tinKhach },
        ...(!ht && ngu.ip ? [{ khoa: `hoi-thoai-moi-ip:${ngu.ip}`, luat: LUAT.hoiThoaiMoiIp }] : []),
      ],
      ngu.bayGio,
    );
    if (!kq.ok) return { ok: false, loi: `Bạn đã nhắn nhiều tin trong thời gian ngắn. Vui lòng thử lại sau ${dinhDangCho(kq.thuLaiSauGiay)}.` };
  }

  const tin = await db.transaction(async (tx) => {
    let id = ht?.id;
    if (id === undefined) {
      [{ id }] = await tx
        .insert(hoiThoai)
        .values({ maBam: bamMa(ma), userId: ngu.userId, tinCuoiLuc: ngu.bayGio })
        .returning({ id: hoiThoai.id });
    } else {
      await tx
        .update(hoiThoai)
        .set({ tinCuoiLuc: ngu.bayGio, ...(ngu.userId && !ht!.userId ? { userId: ngu.userId } : {}) })
        .where(eq(hoiThoai.id, id));
    }
    const [moi] = await tx.insert(tinNhan).values({ hoiThoaiId: id, tu: "khach", noiDung: nd.data, luc: ngu.bayGio }).returning();
    return moi;
  });
  const canBao = !ht || ngu.bayGio.getTime() - ht.tinCuoiLuc.getTime() >= PHUT_IM_LANG_DE_BAO * 60_000;
  return { ok: true, tin: xem(tin), hoiThoaiId: tin.hoiThoaiId, canBao, ...(maMoi ? { maMoi } : {}) };
}

const lienHeSchema = z
  .string()
  .trim()
  .max(200, "Tối đa 200 ký tự.")
  .transform((s, ctx) => {
    if (s === "") return null;
    const sdt = chuanHoaSdt(s);
    if (sdt) return sdt;
    if (z.email().safeParse(s).success) return s.toLowerCase();
    ctx.addIssue({ code: "custom", message: "Nhập số điện thoại di động hoặc email hợp lệ." });
    return z.NEVER;
  });

export type KetQuaLienHe = { ok: true; lienHe: string | null } | { ok: false; loi: string };

/** Liên hệ khách để lại (SĐT hoặc email; rỗng là xoá). Cần đã có Hội thoại (đã nhắn ít nhất một tin). */
export async function luuLienHe(db: Db, vao: { ma: string | null; lienHe: unknown }, userId: string | null): Promise<KetQuaLienHe> {
  const kq = lienHeSchema.safeParse(vao.lienHe);
  if (!kq.success) return { ok: false, loi: kq.error.issues[0].message };
  const ht = await timHoiThoai(db, vao.ma, userId);
  if (!ht) return { ok: false, loi: "Hãy gửi một tin nhắn trước." };
  await db.update(hoiThoai).set({ lienHe: kq.data }).where(eq(hoiThoai.id, ht.id));
  return { ok: true, lienHe: kq.data };
}

// --- Admin ------------------------------------------------------------------------

export type DongHoiThoai = {
  id: number;
  lienHe: string | null;
  email: string | null;
  tinCuoiLuc: Date;
  tinCuoi: { tu: NguoiGuiTin; noiDung: string } | null;
  chuaXem: number;
};

/** Hội thoại có tin khách chưa xem lên đầu, rồi theo tin cuối mới nhất. [P2] phân trang khi quá 100. */
export async function danhSachHoiThoai(db: Db): Promise<DongHoiThoai[]> {
  const chuaXem = sql<number>`(SELECT count(*) FROM ${tinNhan} WHERE ${tinNhan.hoiThoaiId} = ${hoiThoai.id} AND ${tinNhan.tu} = 'khach' AND ${tinNhan.id} > ${hoiThoai.adminDaXemDen})`;
  const hang = await db
    .select({
      id: hoiThoai.id,
      lienHe: hoiThoai.lienHe,
      email: user.email,
      tinCuoiLuc: hoiThoai.tinCuoiLuc,
      chuaXem,
      tuCuoi: sql<NguoiGuiTin | null>`(SELECT ${tinNhan.tu} FROM ${tinNhan} WHERE ${tinNhan.hoiThoaiId} = ${hoiThoai.id} ORDER BY ${tinNhan.id} DESC LIMIT 1)`,
      noiDungCuoi: sql<string | null>`(SELECT ${tinNhan.noiDung} FROM ${tinNhan} WHERE ${tinNhan.hoiThoaiId} = ${hoiThoai.id} ORDER BY ${tinNhan.id} DESC LIMIT 1)`,
    })
    .from(hoiThoai)
    .leftJoin(user, eq(user.id, hoiThoai.userId))
    .orderBy(sql`${chuaXem} > 0 DESC`, desc(hoiThoai.tinCuoiLuc), desc(hoiThoai.id))
    .limit(100);
  return hang.map(({ tuCuoi, noiDungCuoi, ...h }) => ({
    ...h,
    chuaXem: Number(h.chuaXem),
    tinCuoi: tuCuoi && noiDungCuoi !== null ? { tu: tuCuoi, noiDung: noiDungCuoi } : null,
  }));
}

/** Tên hiển thị của khách trong một Hội thoại: email tài khoản, liên hệ để lại, hoặc số thứ tự. */
export function tenKhach(h: { id: number; email: string | null; lienHe: string | null }): string {
  return h.email ?? h.lienHe ?? `Khách #${h.id}`;
}

export async function soHoiThoaiChuaXem(db: Db): Promise<number> {
  const [{ n }] = await db
    .select({ n: sql<number>`count(DISTINCT ${tinNhan.hoiThoaiId})` })
    .from(tinNhan)
    .innerJoin(hoiThoai, eq(hoiThoai.id, tinNhan.hoiThoaiId))
    .where(and(eq(tinNhan.tu, "khach"), gt(tinNhan.id, hoiThoai.adminDaXemDen)));
  return Number(n);
}

export type ChiTietHoiThoai = { id: number; lienHe: string | null; email: string | null; taoLuc: Date; tin: TinXem[] };

export async function chiTietHoiThoai(db: Db, id: number): Promise<ChiTietHoiThoai | null> {
  const [ht] = await db
    .select({ id: hoiThoai.id, lienHe: hoiThoai.lienHe, email: user.email, taoLuc: hoiThoai.taoLuc })
    .from(hoiThoai)
    .leftJoin(user, eq(user.id, hoiThoai.userId))
    .where(eq(hoiThoai.id, id));
  if (!ht) return null;
  const tin = await db.select().from(tinNhan).where(eq(tinNhan.hoiThoaiId, id)).orderBy(asc(tinNhan.id));
  return { ...ht, tin: tin.map(xem) };
}

/** Admin đã xem tới tin `denId` của khách (mốc chỉ tăng, không vượt tin khách mới nhất). */
export async function danhDauDaXem(db: Db, id: number, denId: number): Promise<void> {
  const [{ cuoi }] = await db
    .select({ cuoi: max(tinNhan.id) })
    .from(tinNhan)
    .where(and(eq(tinNhan.hoiThoaiId, id), eq(tinNhan.tu, "khach")));
  const moc = Math.min(denId, cuoi ?? 0);
  await db
    .update(hoiThoai)
    .set({ adminDaXemDen: sql`max(${hoiThoai.adminDaXemDen}, ${moc})` })
    .where(eq(hoiThoai.id, id));
}

export type KetQuaTraLoi = { ok: true; tin: TinXem } | { ok: false; loi: string };

/** Cửa hàng trả lời. Trả lời nghĩa là đã xem mọi tin khách tới lúc đó. */
export async function traLoi(db: Db, id: number, noiDung: unknown, bayGio: Date): Promise<KetQuaTraLoi> {
  const nd = noiDungSchema.safeParse(noiDung);
  if (!nd.success) return { ok: false, loi: nd.error.issues[0].message };
  const [ht] = await db.select({ id: hoiThoai.id }).from(hoiThoai).where(eq(hoiThoai.id, id));
  if (!ht) return { ok: false, loi: "Không tìm thấy Hội thoại." };
  const tin = await db.transaction(async (tx) => {
    const [moi] = await tx.insert(tinNhan).values({ hoiThoaiId: id, tu: "cua_hang", noiDung: nd.data, luc: bayGio }).returning();
    const [{ cuoi }] = await tx
      .select({ cuoi: max(tinNhan.id) })
      .from(tinNhan)
      .where(and(eq(tinNhan.hoiThoaiId, id), eq(tinNhan.tu, "khach")));
    await tx
      .update(hoiThoai)
      .set({ tinCuoiLuc: bayGio, adminDaXemDen: sql`max(${hoiThoai.adminDaXemDen}, ${cuoi ?? 0})` })
      .where(eq(hoiThoai.id, id));
    return moi;
  });
  return { ok: true, tin: xem(tin) };
}

// --- Lưu trữ, xoá dữ liệu ---------------------------------------------------------------

type DbHoacTx = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

async function xoaCacHoiThoai(tx: DbHoacTx, ids: number[]): Promise<number> {
  if (ids.length === 0) return 0;
  await tx.delete(tinNhan).where(inArray(tinNhan.hoiThoaiId, ids));
  await tx.delete(hoiThoai).where(inArray(hoiThoai.id, ids));
  return ids.length;
}

/** Tác vụ hằng ngày: xoá Hội thoại có tin cuối đã quá 12 tháng. */
export async function xoaHoiThoaiCu(db: Db, bayGio: Date): Promise<number> {
  const han = new Date(bayGio.getTime() - NGAY_GIU_HOI_THOAI * 86_400_000);
  const cu = await db.select({ id: hoiThoai.id }).from(hoiThoai).where(lt(hoiThoai.tinCuoiLuc, han));
  return db.transaction((tx) => xoaCacHoiThoai(tx, cu.map((h) => h.id)));
}

/**
 * Yêu cầu xoá dữ liệu: xoá Hội thoại gắn tài khoản, hoặc có liên hệ để lại trùng email/SĐT của khách.
 * Nội dung tin không được lọc (không biết khách đã viết gì trong đó).
 */
export async function xoaHoiThoaiCuaKhach(
  tx: DbHoacTx,
  khach: { userId?: string | null; email?: string | null; sdt?: string[] },
): Promise<number> {
  const sdt = [...new Set((khach.sdt ?? []).map(chuanHoaSdt).filter((s): s is string => s !== null))];
  const dk = [
    ...(khach.userId ? [eq(hoiThoai.userId, khach.userId)] : []),
    ...(khach.email ? [eq(hoiThoai.lienHe, khach.email.trim().toLowerCase())] : []),
    ...(sdt.length ? [inArray(hoiThoai.lienHe, sdt)] : []),
  ];
  if (dk.length === 0) return 0;
  const ht = await tx.select({ id: hoiThoai.id }).from(hoiThoai).where(or(...dk));
  return xoaCacHoiThoai(tx, ht.map((h) => h.id));
}
