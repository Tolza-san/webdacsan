import { and, asc, eq, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import type { Db } from "@/db";
import { slugCu } from "@/db/schema";
import type { Huong } from "./dau-vao";

/** Một transaction của Db (dùng chung kiểu với Db cho các hàm ghi). */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type LoaiSlug = (typeof slugCu.$inferInsert)["loai"];

/**
 * Slug đổi thì lưu slug cũ để chuyển hướng 301 (mục 3.1). Slug mới mà từng là slug cũ (của chính
 * đối tượng này hay của đối tượng khác cùng loại) thì bỏ bản ghi đó: slug hiện hành luôn thắng.
 */
export async function ghiSlugCu(tx: Db | Tx, loai: LoaiSlug, doiTuongId: number, slugTruoc: string, slugMoi: string) {
  if (slugTruoc === slugMoi) return;
  await tx.delete(slugCu).where(and(eq(slugCu.loai, loai), eq(slugCu.slugCu, slugMoi)));
  await tx
    .insert(slugCu)
    .values({ loai, slugCu: slugTruoc, doiTuongId })
    .onConflictDoUpdate({ target: [slugCu.loai, slugCu.slugCu], set: { doiTuongId } });
}

export async function xoaSlugCu(tx: Db | Tx, loai: LoaiSlug, doiTuongId: number) {
  await tx.delete(slugCu).where(and(eq(slugCu.loai, loai), eq(slugCu.doiTuongId, doiTuongId)));
}

/** Slug đã có ở bản ghi khác (khác `boQuaId`) trong bảng chưa. */
export async function slugDaDung(
  db: Db | Tx,
  bang: SQLiteTable & { id: SQLiteColumn; slug: SQLiteColumn },
  slug: string,
  boQuaId: number | null,
): Promise<boolean> {
  const dieuKien: SQL = boQuaId === null ? eq(bang.slug, slug) : and(eq(bang.slug, slug), sql`${bang.id} <> ${boQuaId}`)!;
  const r = await db.select({ id: bang.id }).from(bang).where(dieuKien).limit(1);
  return r.length > 0;
}

/**
 * Đổi chỗ một bản ghi với bản ghi liền trên/dưới theo `thuTu` (thay cho kéo thả), rồi đánh số lại
 * 0..n-1 cho gọn. Ở đầu/cuối danh sách thì không đổi gì.
 */
export async function doiThuTu(
  db: Db,
  bang: SQLiteTable & { id: SQLiteColumn; thuTu: SQLiteColumn },
  id: number,
  huong: Huong,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const ds = (await tx.select({ id: bang.id }).from(bang).orderBy(asc(bang.thuTu), asc(bang.id))) as { id: number }[];
    const i = ds.findIndex((x) => x.id === id);
    const j = huong === "len" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ds.length) return false;
    [ds[i], ds[j]] = [ds[j], ds[i]];
    for (const [thuTu, x] of ds.entries()) {
      await tx.update(bang).set({ thuTu } as never).where(eq(bang.id, x.id));
    }
    return true;
  });
}

/** thuTu cho bản ghi mới: đứng cuối danh sách. */
export async function thuTuCuoi(db: Db | Tx, bang: SQLiteTable & { thuTu: SQLiteColumn }): Promise<number> {
  const [r] = (await db.select({ max: sql<number | null>`max(${bang.thuTu})` }).from(bang)) as { max: number | null }[];
  return (r?.max ?? -1) + 1;
}
