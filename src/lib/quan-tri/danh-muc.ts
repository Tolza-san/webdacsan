import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { dacSan, danhMuc } from "@/db/schema";
import { doiThuTu, ghiSlugCu, slugDaDung, thuTuCuoi, xoaSlugCu } from "./chung";
import type { DanhMucDauVao, Huong, KetQuaGhi, KetQuaXoa } from "./dau-vao";

/** Ghi Danh mục (mục 3.1, 12). Còn Đặc sản (kể cả Ẩn) thì không xoá được; slug đổi thì lưu slug cũ. */

export async function luuDanhMuc(db: Db, id: number | null, dv: DanhMucDauVao): Promise<KetQuaGhi> {
  if (await slugDaDung(db, danhMuc, dv.slug, id)) return { ok: false, loi: `Slug "${dv.slug}" đã có Danh mục khác dùng.` };
  if (id === null) {
    const thuTu = await thuTuCuoi(db, danhMuc);
    const [r] = await db.insert(danhMuc).values({ ...dv, thuTu }).returning({ id: danhMuc.id });
    return { ok: true, id: r.id };
  }
  const [truoc] = await db.select({ slug: danhMuc.slug }).from(danhMuc).where(eq(danhMuc.id, id));
  if (!truoc) return { ok: false, loi: "Không tìm thấy Danh mục." };
  await db.transaction(async (tx) => {
    await tx.update(danhMuc).set(dv).where(eq(danhMuc.id, id));
    await ghiSlugCu(tx, "danh_muc", id, truoc.slug, dv.slug);
  });
  return { ok: true, id };
}

export async function xoaDanhMuc(db: Db, id: number): Promise<KetQuaXoa> {
  const con = await db.select({ id: dacSan.id }).from(dacSan).where(eq(dacSan.danhMucId, id)).limit(1);
  if (con.length > 0) return { ok: false, loi: "Danh mục còn Đặc sản (kể cả Đặc sản đang Ẩn) nên không xoá được." };
  await db.transaction(async (tx) => {
    await xoaSlugCu(tx, "danh_muc", id);
    await tx.delete(danhMuc).where(eq(danhMuc.id, id));
  });
  return { ok: true };
}

export const doiThuTuDanhMuc = (db: Db, id: number, huong: Huong) => doiThuTu(db, danhMuc, id, huong);
