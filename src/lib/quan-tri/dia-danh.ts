import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { dacSan, diaDanh } from "@/db/schema";
import { doiThuTu, ghiSlugCu, slugDaDung, thuTuCuoi, xoaSlugCu } from "./chung";
import type { DiaDanhDauVao, Huong, KetQuaGhi, KetQuaXoa } from "./dau-vao";

/** Ghi Địa danh (mục 3.1, 12). Còn Đặc sản (kể cả Ẩn) thì không xoá được; slug đổi thì lưu slug cũ. */

export async function luuDiaDanh(db: Db, id: number | null, dv: DiaDanhDauVao): Promise<KetQuaGhi> {
  if (await slugDaDung(db, diaDanh, dv.slug, id)) return { ok: false, loi: `Slug "${dv.slug}" đã có Địa danh khác dùng.` };
  if (id === null) {
    const thuTu = await thuTuCuoi(db, diaDanh);
    const [r] = await db.insert(diaDanh).values({ ...dv, thuTu }).returning({ id: diaDanh.id });
    return { ok: true, id: r.id };
  }
  const [truoc] = await db.select({ slug: diaDanh.slug }).from(diaDanh).where(eq(diaDanh.id, id));
  if (!truoc) return { ok: false, loi: "Không tìm thấy Địa danh." };
  await db.transaction(async (tx) => {
    await tx.update(diaDanh).set(dv).where(eq(diaDanh.id, id));
    await ghiSlugCu(tx, "dia_danh", id, truoc.slug, dv.slug);
  });
  return { ok: true, id };
}

export async function xoaDiaDanh(db: Db, id: number): Promise<KetQuaXoa> {
  const con = await db.select({ id: dacSan.id }).from(dacSan).where(eq(dacSan.diaDanhId, id)).limit(1);
  if (con.length > 0) return { ok: false, loi: "Địa danh còn Đặc sản (kể cả Đặc sản đang Ẩn) nên không xoá được." };
  await db.transaction(async (tx) => {
    await xoaSlugCu(tx, "dia_danh", id);
    await tx.delete(diaDanh).where(eq(diaDanh.id, id));
  });
  return { ok: true };
}

export const doiThuTuDiaDanh = (db: Db, id: number, huong: Huong) => doiThuTu(db, diaDanh, id, huong);
